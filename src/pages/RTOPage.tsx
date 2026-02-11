import { useAppContext } from '../contexts/AppContext';
import type { TimeOffType } from '../../types';

export default function RTOPage() {
  const { rtoForm, setRtoForm, handleSubmitRTO } = useAppContext();

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 bg-slate-900 text-white flex items-center gap-4">
          <div className="w-12 h-12 bg-rose-600 rounded-xl flex items-center justify-center text-xl shadow-lg">
            <i className="fa-solid fa-calendar-day"></i>
          </div>
          <div>
            <h3 className="text-xl font-black uppercase tracking-tighter">Time Off Request (RTO)</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Submit vacation, sick leave, or other absence requests</p>
          </div>
        </div>
        <form onSubmit={handleSubmitRTO} className="p-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Request Type</label>
            <select
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold uppercase focus:ring-2 focus:ring-rose-500 outline-none"
              value={rtoForm.type}
              onChange={e => setRtoForm({ ...rtoForm, type: e.target.value as TimeOffType })}
            >
              <option value="VACATION">Vacation (VAC)</option>
              <option value="PTO">Paid Time Off (PTO)</option>
              <option value="FMLA">FMLA Leave</option>
              <option value="UTO">Unpaid Time Off (UTO)</option>
              <option value="SL">Sick Leave (SL)</option>
              <option value="JURY_DUTY">Jury Duty</option>
              <option value="BEREAVEMENT">Bereavement</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Start Date</label>
              <input
                type="date"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none"
                value={rtoForm.start}
                onChange={e => setRtoForm({ ...rtoForm, start: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">End Date</label>
              <input
                type="date"
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none"
                value={rtoForm.end}
                onChange={e => setRtoForm({ ...rtoForm, end: e.target.value })}
              />
            </div>
          </div>
          <div className="md:col-span-2 space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Reason / Additional Comments</label>
            <textarea
              className="w-full h-24 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none resize-none"
              placeholder="Provide brief context for the request..."
              value={rtoForm.reason}
              onChange={e => setRtoForm({ ...rtoForm, reason: e.target.value })}
            ></textarea>
          </div>
          <div className="md:col-span-2 flex justify-end pt-4">
            <button type="submit" className="px-8 py-3 bg-rose-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-rose-700 shadow-lg shadow-rose-200 transition-all active:scale-95">
              Submit Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
