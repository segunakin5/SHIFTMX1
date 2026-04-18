import { useMemo, useState } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useOpenSocialReports, useResolveSocialReport, useModerateFetchPost } from '../hooks/useQueries';
import type { TradeApprovalMode, RTOApprovalMode, PayPeriodType, SocialPost, SocialReport, Employee } from '../../types';
import type { SocialReportResolution } from '../services/api';

export default function SettingsPage() {
  const { swapConfig, setSwapConfig, currentUser, isSupervisor, employees } = useAppContext();

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ─── Trade Policy ─── */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 bg-slate-900 text-white flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-700 rounded-xl flex items-center justify-center text-xl shadow-lg">
            <i className="fa-solid fa-gears"></i>
          </div>
          <div>
            <h3 className="text-xl font-black uppercase tracking-tighter">Department Governance</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Configure shift exchange policies, automation rules, and compliance guardrails</p>
          </div>
        </div>

        <div className="p-8 space-y-8">
          {/* Trade Policies */}
          <div>
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-exchange-alt mr-2 text-indigo-500" />Trade Policies
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Min Lead Time (Hours)</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.minLeadTimeHours}
                  onChange={(e) => setSwapConfig({ ...swapConfig, minLeadTimeHours: parseInt(e.target.value) || 0 })}
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Max Trades per Pay Period</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.maxTradesPerPeriod}
                  onChange={(e) => setSwapConfig({ ...swapConfig, maxTradesPerPeriod: parseInt(e.target.value) || 0 })}
                  placeholder="0 = unlimited"
                />
                <p className="text-[9px] text-slate-400 mt-1">0 = unlimited</p>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Allow Holiday Swaps</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Permit trades on designated holidays</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, allowHolidaySwaps: !swapConfig.allowHolidaySwaps })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.allowHolidaySwaps ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.allowHolidaySwaps ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Cross-Group Swaps</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Allow Staff vs Traveler exchanges</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, allowCrossGroupSwaps: !swapConfig.allowCrossGroupSwaps })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.allowCrossGroupSwaps ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.allowCrossGroupSwaps ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Same-Day Trades</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Allow trades on the day the shift occurs</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, allowSameDayTrades: !swapConfig.allowSameDayTrades })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.allowSameDayTrades ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.allowSameDayTrades ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Non-Tradable Locations</label>
                <input
                  type="text"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.nonTradableLocations.join(', ')}
                  onChange={(e) => setSwapConfig({ ...swapConfig, nonTradableLocations: e.target.value.split(',').map(s => s.trim()).filter(s => s !== '') })}
                  placeholder="On-Call, Trauma, etc."
                />
              </div>
            </div>
          </div>

          {/* ─── Approval Mode ─── */}
          <div className="pt-6 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-robot mr-2 text-violet-500" />Approval Automation
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Trade Approval Mode</label>
                <select
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.tradeApprovalMode}
                  onChange={(e) => setSwapConfig({ ...swapConfig, tradeApprovalMode: e.target.value as TradeApprovalMode })}
                >
                  <option value="manual">Manual — All trades require manager approval</option>
                  <option value="hybrid">Hybrid — Auto-approve SAFE, manual review for warnings</option>
                  <option value="auto">Auto — SAFE auto-approve, BLOCKED auto-deny, warnings auto-approve</option>
                </select>
                <p className="text-[9px] text-slate-400 mt-1">Managers can always override via manual action.</p>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Time-Off Approval</label>
                <select
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.rtoApprovalMode}
                  onChange={(e) => setSwapConfig({ ...swapConfig, rtoApprovalMode: e.target.value as RTOApprovalMode })}
                >
                  <option value="manager_only">Manager only</option>
                  <option value="lead_or_manager">Lead or Manager</option>
                </select>
              </div>
            </div>
          </div>

          {/* ─── Pay Period & Scheduling Guardrails ─── */}
          <div className="pt-6 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-calendar-week mr-2 text-emerald-500" />Pay Period & Guardrails
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Pay Period Type</label>
                <select
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.payPeriodType}
                  onChange={(e) => setSwapConfig({ ...swapConfig, payPeriodType: e.target.value as PayPeriodType })}
                >
                  <option value="weekly">Weekly</option>
                  <option value="biweekly">Biweekly</option>
                  <option value="semimonthly">Semi-monthly (1st–15th / 16th–EOM)</option>
                  <option value="monthly">Monthly</option>
                </select>
                <p className="text-[9px] text-slate-400 mt-1">Trades are restricted to shifts within the same pay period.</p>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Pay Period Anchor Date</label>
                <input
                  type="date"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.payPeriodAnchor}
                  onChange={(e) => setSwapConfig({ ...swapConfig, payPeriodAnchor: e.target.value })}
                />
                <p className="text-[9px] text-slate-400 mt-1">The start date of a reference pay period (used for weekly/biweekly calculation).</p>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Min Rest Hours Between Shifts</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.minRestHours}
                  onChange={(e) => setSwapConfig({ ...swapConfig, minRestHours: parseInt(e.target.value) || 0 })}
                />
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Max Hours per Day</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.maxHoursPerDay}
                  onChange={(e) => setSwapConfig({ ...swapConfig, maxHoursPerDay: parseInt(e.target.value) || 16 })}
                />
              </div>
            </div>
          </div>

          {/* ─── Holiday Signups ─── */}
          <div className="pt-6 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-tree mr-2 text-rose-500" />Holiday Shift Signups
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Enable Holiday Signups</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Let team members sign up for holiday shifts</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, holidaySignupEnabled: !swapConfig.holidaySignupEnabled })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.holidaySignupEnabled ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.holidaySignupEnabled ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Signup Deadline (Hours Before)</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.holidaySignupDeadlineHours}
                  onChange={(e) => setSwapConfig({ ...swapConfig, holidaySignupDeadlineHours: parseInt(e.target.value) || 72 })}
                  disabled={!swapConfig.holidaySignupEnabled}
                />
              </div>
            </div>
          </div>

          {/* ─── Blackout Dates ─── */}
          <div className="pt-6 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-ban mr-2 text-red-500" />Blackout Dates
            </h4>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Trade-Frozen Dates (comma separated, YYYY-MM-DD)</label>
              <input
                type="text"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                value={swapConfig.blackoutDates.join(', ')}
                onChange={(e) => setSwapConfig({ ...swapConfig, blackoutDates: e.target.value.split(',').map(s => s.trim()).filter(s => /^\d{4}-\d{2}-\d{2}$/.test(s)) })}
                placeholder="2026-12-25, 2026-12-31, 2027-01-01"
              />
              <p className="text-[9px] text-slate-400 mt-1">Trades involving shifts on these dates will be blocked.</p>
            </div>
          </div>

          {/* ─── Give-Away & Partial Coverage ─── */}
          <div className="pt-6 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-gift mr-2 text-rose-500" />Give-Aways & Partial Coverage
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Allow Give-Aways</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Employees may forego a shift with a reason</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, allowGiveAways: !swapConfig.allowGiveAways })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.allowGiveAways ? 'bg-rose-500' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.allowGiveAways ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Require Supervisor Approval</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Give-aways queue for approval before pool</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, giveAwayApprovalRequired: !swapConfig.giveAwayApprovalRequired })}
                  disabled={!swapConfig.allowGiveAways}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.giveAwayApprovalRequired ? 'bg-rose-500' : 'bg-slate-300'} ${!swapConfig.allowGiveAways ? 'opacity-40' : ''}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.giveAwayApprovalRequired ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Reason Required</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Enforce non-empty justification</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, requireReasonForGiveAway: !swapConfig.requireReasonForGiveAway })}
                  disabled={!swapConfig.allowGiveAways}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.requireReasonForGiveAway ? 'bg-rose-500' : 'bg-slate-300'} ${!swapConfig.allowGiveAways ? 'opacity-40' : ''}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.requireReasonForGiveAway ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Min Lead Time for Give-Away (Hours)</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none"
                  value={swapConfig.giveAwayMinLeadHours}
                  onChange={(e) => setSwapConfig({ ...swapConfig, giveAwayMinLeadHours: parseInt(e.target.value) || 0 })}
                  disabled={!swapConfig.allowGiveAways}
                />
                <p className="text-[9px] text-slate-400 mt-1">Minimum hours before shift start to give away.</p>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Max Give-Aways per Pay Period</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-rose-500 outline-none"
                  value={swapConfig.maxGiveAwaysPerPeriod}
                  onChange={(e) => setSwapConfig({ ...swapConfig, maxGiveAwaysPerPeriod: parseInt(e.target.value) || 0 })}
                  disabled={!swapConfig.allowGiveAways}
                />
                <p className="text-[9px] text-slate-400 mt-1">Per employee. 0 = unlimited.</p>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Allow Partial Coverage</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Arrive late / leave early claims</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, allowPartialCoverage: !swapConfig.allowPartialCoverage })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.allowPartialCoverage ? 'bg-amber-500' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.allowPartialCoverage ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Min Partial Shift Length (Hours)</label>
                <input
                  type="number"
                  step="0.5"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                  value={swapConfig.partialShiftMinHours}
                  onChange={(e) => setSwapConfig({ ...swapConfig, partialShiftMinHours: parseFloat(e.target.value) || 0 })}
                  disabled={!swapConfig.allowPartialCoverage}
                />
                <p className="text-[9px] text-slate-400 mt-1">Reject claims shorter than this duration.</p>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Late Arrival Grace (Minutes)</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-amber-500 outline-none"
                  value={swapConfig.lateArrivalGraceMinutes}
                  onChange={(e) => setSwapConfig({ ...swapConfig, lateArrivalGraceMinutes: parseInt(e.target.value) || 0 })}
                />
                <p className="text-[9px] text-slate-400 mt-1">Tardiness tolerated before callout is auto-logged.</p>
              </div>
            </div>
          </div>

          {/* ─── On-Call & Callouts ─── */}
          <div className="pt-6 border-t border-slate-100">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">
              <i className="fa-solid fa-tower-broadcast mr-2 text-blue-500" />On-Call & Callouts
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">On-Call Self-Activation</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">On-call staff may activate themselves</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, onCallAutoActivateAllowed: !swapConfig.onCallAutoActivateAllowed })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.onCallAutoActivateAllowed ? 'bg-blue-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.onCallAutoActivateAllowed ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Callouts Require Coverage</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">Auto-open shift to pool when logged</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, calloutRequiresCoverage: !swapConfig.calloutRequiresCoverage })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.calloutRequiresCoverage ? 'bg-blue-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.calloutRequiresCoverage ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>
            </div>
          </div>

          {/* ─── Policy Enforcement Warning ─── */}
          <div className="pt-6 border-t border-slate-100">
            <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 flex gap-5">
              <div className="w-12 h-12 bg-amber-500 text-white rounded-xl flex items-center justify-center text-xl shrink-0 shadow-lg shadow-amber-200">
                <i className="fa-solid fa-triangle-exclamation"></i>
              </div>
              <div>
                <h5 className="text-xs font-black text-amber-800 uppercase tracking-widest mb-1">Policy Enforcement Active</h5>
                <p className="text-[10px] text-amber-700 font-bold leading-relaxed opacity-80">
                  Changes take effect immediately. The governance engine enforces pay-period boundaries, rest-hour minimums, blackout dates, and approval automation on all future trade requests. Existing pending requests will not be retroactively re-evaluated. Managers can always override any automated decision.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ─── Report Queue (Social Lounge moderation — supervisors only) ─── */}
      {isSupervisor && (
        <SocialReportQueue
          currentUserId={currentUser.id}
          employees={employees}
        />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Social Lounge report queue — supervisors only.
//
// Security model (defense-in-depth):
//   • The list query hits `social_reports` and RLS filters to reporter-self OR
//     manager/lead. So a non-supervisor reaching this component (shouldn't)
//     still gets only their own reports, not others'.
//   • "View Post" calls the SECURITY DEFINER `social_moderate_fetch_post` RPC,
//     which only returns a row when (a) caller is manager/lead AND (b) an OPEN
//     report exists. Resolving the report revokes that peek access — the
//     manager can no longer fetch the post once the queue is cleared.
//   • We do NOT store the fetched post body in React Query cache (useMutation,
//     not useQuery) so it disappears from memory as soon as the component
//     unmounts or the reviewer clears the selection.
// ─────────────────────────────────────────────────────────────────────────────

interface SocialReportQueueProps {
  currentUserId: string;
  employees: Employee[];
}

function SocialReportQueue({ currentUserId, employees }: SocialReportQueueProps) {
  const { data: reports = [], isLoading } = useOpenSocialReports(true);
  const resolveMut = useResolveSocialReport();

  const employeeMap = useMemo(() => {
    const m = new Map<string, Employee>();
    employees.forEach(e => m.set(e.id, e));
    return m;
  }, [employees]);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      <div className="p-6 bg-slate-900 text-white flex items-center gap-4">
        <div className="w-12 h-12 bg-rose-600 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-rose-900/40">
          <i className="fa-solid fa-flag"></i>
        </div>
        <div className="flex-1">
          <h3 className="text-xl font-black uppercase tracking-tighter">Social Lounge Report Queue</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
            Review and resolve reported posts · {reports.length} open
          </p>
        </div>
        {reports.length > 0 && (
          <span className="px-3 py-1.5 bg-rose-500/20 text-rose-200 rounded-full text-[10px] font-black uppercase tracking-widest border border-rose-500/40">
            {reports.length} pending
          </span>
        )}
      </div>

      <div className="p-6 space-y-4">
        {isLoading && (
          <div className="text-center py-8 text-xs font-bold text-slate-400 uppercase tracking-widest">
            <i className="fa-solid fa-spinner fa-spin mr-2" />Loading reports…
          </div>
        )}

        {!isLoading && reports.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            <i className="fa-solid fa-shield-check text-4xl mb-3 text-emerald-300" />
            <p className="text-xs font-black uppercase tracking-widest">All Clear</p>
            <p className="text-[10px] font-bold opacity-70 mt-1">No open reports right now.</p>
          </div>
        )}

        {!isLoading && reports.map(report => (
          <ReportRow
            key={report.id}
            report={report}
            reporter={employeeMap.get(report.reporterId)}
            busy={resolveMut.isPending}
            onResolve={(status) => resolveMut.mutate({ reportId: report.id, status, resolvedBy: currentUserId })}
          />
        ))}
      </div>
    </div>
  );
}

// Single-row card. Keeps "View Post" state local so each reviewer decides
// per report whether to surface the content.
interface ReportRowProps {
  report: SocialReport;
  reporter?: Employee;
  busy: boolean;
  onResolve: (status: SocialReportResolution) => void;
}

function ReportRow({ report, reporter, busy, onResolve }: ReportRowProps) {
  const fetchPost = useModerateFetchPost();
  const [revealed, setRevealed] = useState<SocialPost | null | 'loading' | 'missing'>(null);

  async function handleReveal() {
    setRevealed('loading');
    try {
      const post = await fetchPost.mutateAsync(report.postId);
      setRevealed(post ?? 'missing');
    } catch {
      setRevealed('missing');
    }
  }

  const when = new Date(report.createdAt);
  const whenStr = when.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });

  return (
    <div className="bg-slate-50 border border-slate-200 rounded-2xl p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2 py-0.5 bg-rose-100 text-rose-700 rounded-md text-[9px] font-black uppercase tracking-widest">Open</span>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">
              Reported by <span className="text-slate-700">{reporter?.name || report.reporterId}</span> · {whenStr}
            </span>
          </div>
          <p className="text-sm font-bold text-slate-800 leading-relaxed break-words">
            {report.reason}
          </p>
          <p className="text-[10px] font-mono text-slate-400 mt-2">Post ID: {report.postId}</p>
        </div>

        <div className="shrink-0 flex flex-col gap-2">
          {revealed === null && (
            <button
              onClick={handleReveal}
              className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-800 transition-colors"
            >
              <i className="fa-solid fa-eye mr-1.5" />View Post
            </button>
          )}
          {revealed === 'loading' && (
            <span className="px-3 py-1.5 bg-slate-200 text-slate-600 rounded-lg text-[10px] font-black uppercase tracking-widest">
              <i className="fa-solid fa-spinner fa-spin mr-1.5" />Loading
            </span>
          )}
        </div>
      </div>

      {/* Revealed post content */}
      {revealed && revealed !== 'loading' && (
        <div className="mt-4 p-4 bg-white border-2 border-dashed border-slate-300 rounded-xl">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[9px] font-black text-rose-600 uppercase tracking-widest">
              <i className="fa-solid fa-triangle-exclamation mr-1.5" />Moderation View
            </span>
            <button
              onClick={() => setRevealed(null)}
              className="text-[10px] font-bold text-slate-400 hover:text-slate-700 uppercase tracking-widest"
            >
              <i className="fa-solid fa-xmark mr-1" />Hide
            </button>
          </div>
          {revealed === 'missing' ? (
            <p className="text-xs font-bold text-slate-500 italic">
              Post no longer accessible (may have been deleted or report already resolved).
            </p>
          ) : (
            <>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">
                {revealed.kind} · author {revealed.authorId} · {new Date(revealed.createdAt).toLocaleString()}
              </p>
              <p className="text-sm font-medium text-slate-800 whitespace-pre-wrap break-words">
                {revealed.body || <span className="italic text-slate-400">(no text body)</span>}
              </p>
              {revealed.deletedAt && (
                <p className="mt-2 text-[10px] font-black text-amber-600 uppercase tracking-widest">
                  <i className="fa-solid fa-eye-slash mr-1" />Soft-deleted at {new Date(revealed.deletedAt).toLocaleString()}
                </p>
              )}
            </>
          )}
        </div>
      )}

      {/* Resolution actions */}
      <div className="mt-4 pt-4 border-t border-slate-200 flex flex-wrap gap-2">
        <button
          disabled={busy}
          onClick={() => onResolve('REVIEWED')}
          className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 disabled:opacity-50 transition-colors"
        >
          <i className="fa-solid fa-check mr-1.5" />Mark Reviewed
        </button>
        <button
          disabled={busy}
          onClick={() => onResolve('ACTIONED')}
          className="px-3 py-1.5 bg-rose-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-rose-500 disabled:opacity-50 transition-colors"
        >
          <i className="fa-solid fa-gavel mr-1.5" />Action Taken
        </button>
        <button
          disabled={busy}
          onClick={() => onResolve('DISMISSED')}
          className="px-3 py-1.5 bg-slate-100 text-slate-500 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 disabled:opacity-50 transition-colors"
        >
          <i className="fa-solid fa-xmark mr-1.5" />Dismiss
        </button>
      </div>
    </div>
  );
}
