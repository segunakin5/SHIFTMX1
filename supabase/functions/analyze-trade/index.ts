/* ─────────────────────────────────────────────────────────────────────────────
 * Edge Function: analyze-trade
 *
 * Full governance engine for shift trade analysis:
 *   • Rule-based policy enforcement (pay-period, rest hours, blackout dates,
 *     max trades, same-day, holiday, cross-group, lead time, locations)
 *   • AI-augmented analysis via Google Gemini (Pro+ only)
 *   • Returns verdict + auto-disposition recommendation
 *
 * POST /functions/v1/analyze-trade
 * Body: { initiatorId, targetEmployeeId, initiatorShiftId, targetShiftId }
 * Returns: {
 *   status: 'SAFE' | 'WARNING' | 'BLOCKED',
 *   reasoning: string,
 *   autoDisposition: 'AUTO_APPROVED' | 'AUTO_DENIED' | 'MANUAL_REVIEW',
 *   violations: string[]
 * }
 * ───────────────────────────────────────────────────────────────────────────── */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, json, errorResponse } from '../_shared/cors.ts';
import { getAdminClient, getUser } from '../_shared/supabase.ts';

/* ── Pay-period boundary computation (mirrors the DB function) ── */

function getPayPeriodBounds(
  date: Date,
  periodType: string,
  anchorStr: string
): { start: Date; end: Date } {
  const anchor = new Date(anchorStr + 'T00:00:00');

  if (periodType === 'weekly') {
    const diffDays = Math.floor((date.getTime() - anchor.getTime()) / 86400000);
    const elapsed = Math.floor(diffDays / 7);
    const start = new Date(anchor.getTime() + elapsed * 7 * 86400000);
    const end = new Date(start.getTime() + 6 * 86400000);
    return { start, end };
  }

  if (periodType === 'biweekly') {
    const diffDays = Math.floor((date.getTime() - anchor.getTime()) / 86400000);
    const elapsed = Math.floor(diffDays / 14);
    const start = new Date(anchor.getTime() + elapsed * 14 * 86400000);
    const end = new Date(start.getTime() + 13 * 86400000);
    return { start, end };
  }

  if (periodType === 'semimonthly') {
    const day = date.getDate();
    const y = date.getFullYear();
    const m = date.getMonth();
    if (day <= 15) {
      return { start: new Date(y, m, 1), end: new Date(y, m, 15) };
    }
    const lastDay = new Date(y, m + 1, 0).getDate();
    return { start: new Date(y, m, 16), end: new Date(y, m, lastDay) };
  }

  // monthly
  const y = date.getFullYear();
  const m = date.getMonth();
  const lastDay = new Date(y, m + 1, 0).getDate();
  return { start: new Date(y, m, 1), end: new Date(y, m, lastDay) };
}

function isoDate(d: Date): string {
  return d.toISOString().split('T')[0];
}

/* ── Main handler ── */

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    // 1. Authenticate
    const user = await getUser(req.headers.get('Authorization'));
    if (!user) return errorResponse('Unauthorized', 401);

    // 2. Parse body
    const { initiatorId, targetEmployeeId, initiatorShiftId, targetShiftId } = await req.json();
    if (!initiatorId || !targetEmployeeId || !initiatorShiftId || !targetShiftId) {
      return errorResponse('Missing required fields');
    }

    const admin = getAdminClient();

    // 3. Resolve org + plan
    const { data: employee } = await admin
      .from('employees')
      .select('org_id')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee?.org_id) return errorResponse('No organization found', 404);

    const { data: org } = await admin
      .from('organizations')
      .select('plan')
      .eq('id', employee.org_id)
      .single();

    const isStarter = org?.plan === 'starter';

    // 4. Fetch trade context + config
    const [
      { data: initiator },
      { data: target },
      { data: initiatorShift },
      { data: targetShift },
      { data: config },
    ] = await Promise.all([
      admin.from('employees').select('*').eq('id', initiatorId).single(),
      admin.from('employees').select('*').eq('id', targetEmployeeId).single(),
      admin.from('shifts').select('*').eq('id', initiatorShiftId).single(),
      admin.from('shifts').select('*').eq('id', targetShiftId).single(),
      admin.from('swap_config').select('*')
        .eq('org_id', employee.org_id)
        .eq('department', initiatorId) // will be refined below
        .maybeSingle(),
    ]);

    if (!initiator || !target || !initiatorShift || !targetShift) {
      return errorResponse('Could not find all trade participants/shifts', 404);
    }

    // Re-fetch config with correct department
    const { data: deptConfig } = await admin
      .from('swap_config')
      .select('*')
      .eq('org_id', employee.org_id)
      .eq('department', initiator.department)
      .maybeSingle();

    const sc = deptConfig || {
      min_lead_time_hours: 24,
      allow_holiday_swaps: false,
      allow_cross_group_swaps: true,
      non_tradable_locations: ['On-Call'],
      trade_approval_mode: 'manual',
      pay_period_type: 'biweekly',
      pay_period_anchor: '2026-01-05',
      allow_same_day_trades: false,
      max_trades_per_period: 0,
      min_rest_hours: 8,
      max_hours_per_day: 16,
      blackout_dates: [],
    };

    // Suppress unused variable
    void config;

    // ─── 5. Full governance rule engine ─────────────────────────────────

    const violations: string[] = [];
    const warnings: string[] = [];

    // 5a. Non-tradable locations → BLOCK
    if ((sc.non_tradable_locations || []).includes(initiatorShift.location) ||
        (sc.non_tradable_locations || []).includes(targetShift.location)) {
      violations.push('One of the shift locations is non-tradable per department policy.');
    }

    // 5b. Holiday swaps → BLOCK
    if (!sc.allow_holiday_swaps &&
        (initiatorShift.status === 'HOLIDAY' || targetShift.status === 'HOLIDAY')) {
      violations.push('Holiday shift trades are not allowed per department policy.');
    }

    // 5c. Cross-group → BLOCK
    if (!sc.allow_cross_group_swaps && initiator.group_name !== target.group_name) {
      violations.push(`Cross-group trades (${initiator.group_name} ↔ ${target.group_name}) are restricted.`);
    }

    // 5d. Same-day trades → BLOCK
    const now = new Date();
    const targetDate = new Date(targetShift.date + 'T00:00:00');
    const initiatorDate = new Date(initiatorShift.date + 'T00:00:00');
    const isToday = (d: Date) => isoDate(d) === isoDate(now);
    if (!sc.allow_same_day_trades && (isToday(targetDate) || isToday(initiatorDate))) {
      violations.push('Same-day trades are not permitted per department policy.');
    }

    // 5e. Lead time → WARNING
    const hoursUntilShift = (targetDate.getTime() - now.getTime()) / (1000 * 60 * 60);
    if (hoursUntilShift < sc.min_lead_time_hours) {
      warnings.push(`Less than ${sc.min_lead_time_hours}h lead time before the target shift.`);
    }

    // 5f. BUSY status → WARNING
    if (targetShift.availability_status === 'BUSY') {
      warnings.push(`${target.name} has marked this shift as BUSY — likely to decline.`);
    }

    // 5g. Blackout dates → BLOCK
    const blackouts: string[] = sc.blackout_dates || [];
    if (blackouts.includes(initiatorShift.date) || blackouts.includes(targetShift.date)) {
      violations.push('One of the shift dates falls on a blackout date — trades are frozen.');
    }

    // 5h. Pay-period enforcement → BLOCK
    const periodType = sc.pay_period_type || 'biweekly';
    const periodAnchor = sc.pay_period_anchor || '2026-01-05';
    const initiatorPeriod = getPayPeriodBounds(initiatorDate, periodType, periodAnchor);
    const targetPeriod = getPayPeriodBounds(targetDate, periodType, periodAnchor);
    if (isoDate(initiatorPeriod.start) !== isoDate(targetPeriod.start)) {
      violations.push(
        `Trades must occur within the same pay period. ` +
        `Shift A is in ${isoDate(initiatorPeriod.start)}–${isoDate(initiatorPeriod.end)}, ` +
        `Shift B is in ${isoDate(targetPeriod.start)}–${isoDate(targetPeriod.end)}.`
      );
    }

    // 5i. Max trades per period → BLOCK
    if (sc.max_trades_per_period > 0) {
      const periodStart = isoDate(initiatorPeriod.start);
      const periodEnd = isoDate(initiatorPeriod.end);
      const { count } = await admin
        .from('trade_requests')
        .select('*', { count: 'exact', head: true })
        .eq('initiator_id', initiatorId)
        .in('status', ['PROPOSED', 'ACCEPTED_BY_B', 'APPROVED_BY_MANAGER', 'AUTO_APPROVED'])
        .gte('created_at', periodStart)
        .lte('created_at', periodEnd + 'T23:59:59');

      if ((count || 0) >= sc.max_trades_per_period) {
        violations.push(
          `${initiator.name} has reached the maximum of ${sc.max_trades_per_period} trades this pay period.`
        );
      }
    }

    // 5j. Min rest hours — compute actual hour gap from end_time/start_time → VIOLATION
    if (sc.min_rest_hours > 0) {
      const dayBefore = isoDate(new Date(targetDate.getTime() - 86400000));
      const dayAfter = isoDate(new Date(targetDate.getTime() + 86400000));

      const { data: adjacentShifts } = await admin
        .from('shifts')
        .select('date, start_time, end_time, display_time, type')
        .eq('employee_id', initiatorId)
        .in('date', [dayBefore, targetShift.date, dayAfter])
        .neq('id', initiatorShift.id); // exclude the shift being traded away

      if (adjacentShifts && adjacentShifts.length > 0) {
        // Parse a time string (HH:MM or displayTime like "3P-11P") into hours since midnight
        const parseHours = (timeStr: string | null): number | null => {
          if (!timeStr) return null;
          if (timeStr.includes(':')) {
            const [h, m] = timeStr.split(':').map(Number);
            return h + m / 60;
          }
          // displayTime component (e.g. "3P", "11A", "7A")
          const isPM = timeStr.toLowerCase().includes('p');
          const clean = timeStr.replace(/[ap]/gi, '').trim();
          let hr = Number(clean);
          if (isNaN(hr)) return null;
          if (isPM && hr < 12) hr += 12;
          if (!isPM && hr === 12) hr = 0;
          return hr;
        };

        // Get start/end hours for a shift from start_time, end_time, or by splitting display_time
        const getShiftHours = (s: Record<string, unknown>): { startH: number; endH: number } | null => {
          let startH = parseHours(s.start_time as string | null);
          let endH = parseHours(s.end_time as string | null);
          if (startH !== null && endH !== null) return { startH, endH };
          // Try display_time (e.g. "3P-11P")
          const dt = s.display_time as string | null;
          if (dt && dt.includes('-')) {
            const parts = dt.split('-');
            startH = parseHours(parts[0]);
            endH = parseHours(parts[1]);
            if (startH !== null && endH !== null) return { startH, endH };
          }
          return null;
        };

        const targetHours = getShiftHours(targetShift);

        if (targetHours) {
          // Check rest gap with each adjacent shift
          for (const adj of adjacentShifts) {
            const adjHours = getShiftHours(adj);
            if (!adjHours) continue;

            let restGap: number;
            if ((adj.date as string) < targetShift.date) {
              // adjacent is day before: gap = target start - adj end (+ 24h for day difference)
              restGap = (targetHours.startH + 24) - (adjHours.endH < adjHours.startH ? adjHours.endH + 24 : adjHours.endH);
            } else if ((adj.date as string) > targetShift.date) {
              // adjacent is day after: gap = adj start - target end (+ 24h for day difference)
              const targetEnd = targetHours.endH < targetHours.startH ? targetHours.endH + 24 : targetHours.endH;
              restGap = (adjHours.startH + 24) - targetEnd;
            } else {
              // same day: compute overlap/gap directly
              const targetEnd = targetHours.endH < targetHours.startH ? targetHours.endH + 24 : targetHours.endH;
              const adjEnd = adjHours.endH < adjHours.startH ? adjHours.endH + 24 : adjHours.endH;
              restGap = Math.max(targetHours.startH - adjEnd, adjHours.startH - targetEnd);
            }

            if (restGap < sc.min_rest_hours) {
              violations.push(
                `Rest violation: only ${Math.round(restGap * 10) / 10}h between shifts — minimum ${sc.min_rest_hours}h required. ` +
                `(${initiator.name}'s adjacent shift on ${adj.date}: ${(adj.display_time as string) || (adj.type as string)})`
              );
            }
          }
        }
      }
    }

    // 5k. Max hours per day — VIOLATION if post-trade total exceeds limit
    if (sc.max_hours_per_day > 0 && targetShift.duration_hours) {
      const { data: sameDayShifts } = await admin
        .from('shifts')
        .select('duration_hours')
        .eq('employee_id', initiatorId)
        .eq('date', targetShift.date)
        .neq('id', initiatorShift.id);

      const existingHours = (sameDayShifts || []).reduce(
        (sum: number, s: Record<string, unknown>) => sum + ((s.duration_hours as number) || 0), 0
      );
      const totalHours = existingHours + (targetShift.duration_hours || 0);
      if (totalHours > sc.max_hours_per_day) {
        violations.push(
          `Max hours violation: ${totalHours}h would be scheduled on ${targetShift.date} — limit is ${sc.max_hours_per_day}h/day.`
        );
      }
    }

    // ─── 6. Determine auto-disposition ──────────────────────────────────

    const approvalMode = sc.trade_approval_mode || 'manual';
    let autoDisposition: 'AUTO_APPROVED' | 'AUTO_DENIED' | 'MANUAL_REVIEW' = 'MANUAL_REVIEW';

    if (violations.length > 0) {
      // Hard violations always block
      if (approvalMode === 'auto') {
        autoDisposition = 'AUTO_DENIED';
      } else {
        autoDisposition = 'MANUAL_REVIEW'; // even in manual, flag it
      }
    } else if (warnings.length === 0) {
      // Fully compliant
      if (approvalMode === 'auto' || approvalMode === 'hybrid') {
        autoDisposition = 'AUTO_APPROVED';
      }
    } else {
      // Has warnings but no violations
      if (approvalMode === 'auto') {
        autoDisposition = 'AUTO_APPROVED'; // auto mode: warnings are advisory
      }
      // hybrid: warnings → manual review (default)
    }

    // ─── 7. Gemini AI analysis (Pro+ only, non-blocking) ───────────────

    const geminiKey = Deno.env.get('GEMINI_API_KEY');
    if (geminiKey && !isStarter) {
      try {
        const ruleContext = [
          ...violations.map(v => `VIOLATION: ${v}`),
          ...warnings.map(w => `WARNING: ${w}`),
        ].join('\n') || 'No rule flags.';

        const prompt = `You are an AI compliance assistant for ShiftMX, a shift exchange platform.
Analyze this proposed shift trade. Factor in the rule-engine results below.

Initiator: ${initiator.name} (${initiator.role}, ${initiator.group_name}, ${initiator.department})
Target: ${target.name} (${target.role}, ${target.group_name}, ${target.department})
Initiator's Shift: ${initiatorShift.date} ${initiatorShift.display_time || ''} at ${initiatorShift.location} (${initiatorShift.type})
Target's Shift: ${targetShift.date} ${targetShift.display_time || ''} at ${targetShift.location} (${targetShift.type})

Rule Engine Results:
${ruleContext}

Current auto-disposition: ${autoDisposition}

Respond with JSON only: { "status": "SAFE" | "WARNING" | "BLOCKED", "reasoning": "<1-2 sentence explanation>" }
Do NOT override hard policy violations — if there are VIOLATION flags, status must be BLOCKED.`;

        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.1, maxOutputTokens: 256 },
            }),
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const text = geminiData?.candidates?.[0]?.content?.parts?.[0]?.text || '';
          const jsonMatch = text.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return json({
              status: parsed.status,
              reasoning: parsed.reasoning,
              autoDisposition,
              violations,
            });
          }
        }
      } catch (aiErr) {
        console.warn('Gemini analysis failed, using rule-based fallback:', aiErr);
      }
    }

    // ─── 8. Rule-based response (fallback / Starter) ────────────────────

    if (violations.length > 0) {
      return json({
        status: 'BLOCKED',
        reasoning: violations.join(' '),
        autoDisposition,
        violations,
      });
    }

    if (warnings.length > 0) {
      return json({
        status: 'WARNING',
        reasoning: warnings.join(' '),
        autoDisposition,
        violations: [],
      });
    }

    return json({
      status: 'SAFE',
      reasoning: `Trade between ${initiator.name} and ${target.name} is fully compliant with all department policies.`,
      autoDisposition,
      violations: [],
    });

  } catch (err) {
    console.error('analyze-trade error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Internal error', 500);
  }
});
