import { useAppContext } from '../contexts/AppContext';
import type { TradeApprovalMode, RTOApprovalMode, PayPeriodType } from '../../types';

export default function SettingsPage() {
  const { swapConfig, setSwapConfig } = useAppContext();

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
    </div>
  );
}
