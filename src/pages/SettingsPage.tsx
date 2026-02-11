import { useAppContext } from '../contexts/AppContext';

export default function SettingsPage() {
  const { swapConfig, setSwapConfig } = useAppContext();

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 bg-slate-900 text-white flex items-center gap-4">
          <div className="w-12 h-12 bg-slate-700 rounded-xl flex items-center justify-center text-xl shadow-lg">
            <i className="fa-solid fa-gears"></i>
          </div>
          <div>
            <h3 className="text-xl font-black uppercase tracking-tighter">Department Governance</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Configure shift exchange policies and compliance rules</p>
          </div>
        </div>

        <div className="p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Min Lead Time (Hours)</label>
                <input
                  type="number"
                  className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={swapConfig.minLeadTimeHours}
                  onChange={(e) => setSwapConfig({ ...swapConfig, minLeadTimeHours: parseInt(e.target.value) || 0 })}
                />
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
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <p className="text-xs font-black text-slate-800 uppercase">Lead Approval Required</p>
                  <p className="text-[9px] text-slate-400 font-bold uppercase">All swaps must be vetted by a Lead/Manager</p>
                </div>
                <button
                  onClick={() => setSwapConfig({ ...swapConfig, requireLeadApproval: !swapConfig.requireLeadApproval })}
                  className={`w-12 h-6 rounded-full transition-all relative ${swapConfig.requireLeadApproval ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${swapConfig.requireLeadApproval ? 'left-7' : 'left-1'}`}></div>
                </button>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Non-Tradable Locations (Comma separated)</label>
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

          <div className="pt-6 border-t border-slate-100">
            <div className="bg-amber-50 p-6 rounded-2xl border border-amber-100 flex gap-5">
              <div className="w-12 h-12 bg-amber-500 text-white rounded-xl flex items-center justify-center text-xl shrink-0 shadow-lg shadow-amber-200">
                <i className="fa-solid fa-triangle-exclamation"></i>
              </div>
              <div>
                <h5 className="text-xs font-black text-amber-800 uppercase tracking-widest mb-1">Policy Enforcement Warning</h5>
                <p className="text-[10px] text-amber-700 font-bold leading-relaxed opacity-80">
                  Changes to governance settings will take effect immediately. Gemini Sentry and the Trade Audit engine will use these new parameters for all future requests. Existing pending requests will not be automatically re-audited.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
