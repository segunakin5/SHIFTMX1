/* ─────────────────────────────────────────────────────────────────────────────
 * Edge Function: send-notification
 *
 * Sends email notifications for shift events (trade proposals, approvals,
 * schedule changes, time-off updates). Uses Resend for transactional email.
 *
 * POST /functions/v1/send-notification
 * Body: { recipientId: string, type: string, title: string, message: string,
 *         tradeId?: string }
 * Returns: { sent: boolean }
 *
 * Can also be called by Supabase database triggers (via pg_net).
 * ───────────────────────────────────────────────────────────────────────────── */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, json, errorResponse } from '../_shared/cors.ts';
import { getAdminClient, getUser } from '../_shared/supabase.ts';

/** Email templates by notification type */
function buildEmailHtml(type: string, title: string, message: string, recipientName: string): string {
  const brandColor = '#4f46e5';
  const typeIcons: Record<string, string> = {
    TRADE_PROPOSAL: '🔄',
    TRADE_UPDATE: '✅',
    MANAGER_ACTION: '📋',
    RTO_UPDATE: '🏖️',
    SHIFT_CLAIM: '🙋',
    SHIFT_REMINDER: '⏰',
  };
  const icon = typeIcons[type] || '📬';

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 520px; margin: 0 auto; padding: 20px;">
      <div style="text-align: center; margin-bottom: 24px;">
        <span style="font-size: 20px; font-weight: 800; color: #0f172a;">
          Shift<span style="color: ${brandColor};">MX</span>
        </span>
      </div>
      <div style="background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
        <p style="font-size: 24px; margin: 0 0 8px 0;">${icon}</p>
        <h2 style="color: #0f172a; margin: 0 0 8px 0; font-size: 18px;">${title}</h2>
        <p style="color: #475569; line-height: 1.6; margin: 0 0 20px 0;">
          Hi ${recipientName},<br><br>${message}
        </p>
        <a href="${Deno.env.get('APP_URL') || 'http://localhost:5173'}/dashboard"
           style="display: inline-block; padding: 10px 20px; background: ${brandColor}; color: #fff; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 14px;">
          View in ShiftMX
        </a>
      </div>
      <p style="color: #94a3b8; font-size: 11px; text-align: center; margin-top: 16px;">
        You're receiving this because of your notification preferences in ShiftMX.
      </p>
    </div>
  `;
}

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    // Auth is optional — this can be called by internal triggers
    const authHeader = req.headers.get('Authorization');
    const serviceKey = req.headers.get('x-service-key');
    const isInternal = serviceKey === Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

    if (!isInternal && authHeader) {
      const user = await getUser(authHeader);
      if (!user) return errorResponse('Unauthorized', 401);
    } else if (!isInternal) {
      return errorResponse('Unauthorized', 401);
    }

    const { recipientId, type, title, message, tradeId } = await req.json();
    if (!recipientId || !type || !title || !message) {
      return errorResponse('Missing required fields: recipientId, type, title, message');
    }

    const admin = getAdminClient();

    // 1. Create in-app notification
    await admin.from('notifications').insert({
      recipient_id: recipientId,
      type,
      title,
      message,
      trade_id: tradeId || null,
      read: false,
      org_id: (await admin.from('employees').select('org_id').eq('id', recipientId).single()).data?.org_id,
    });

    // 2. Send email if configured
    const resendKey = Deno.env.get('RESEND_API_KEY');
    if (resendKey) {
      // Get recipient email + name
      const { data: recipient } = await admin
        .from('employees')
        .select('email, name')
        .eq('id', recipientId)
        .single();

      if (recipient?.email) {
        try {
          await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: 'ShiftMX <notifications@shiftmx.com>',
              to: recipient.email,
              subject: `${title} — ShiftMX`,
              html: buildEmailHtml(type, title, message, recipient.name),
            }),
          });
        } catch (emailErr) {
          console.error('Email send failed (non-fatal):', emailErr);
        }
      }
    }

    return json({ sent: true });

  } catch (err) {
    console.error('send-notification error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Internal error', 500);
  }
});
