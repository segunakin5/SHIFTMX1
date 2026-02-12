import { useState } from 'react';
import { useAppContext } from '../contexts/AppContext';
import type { TimeOffType } from '../../types';

export default function RTOPage() {
  const { rtoForm, setRtoForm, handleSubmitRTO, isSupervisor, timeOffRequests, getEmp, handleRTOAction } = useAppContext();
  const [denyingRtoId, setDenyingRtoId] = useState<string | null>(null);
  const [denyReason, setDenyReason] = useState('');

  const pendingRequests = timeOffRequests.filter(r => r.status === 'PENDING');

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Manager RTO Review Section */}
      {isSupervisor && pendingRequests.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="p-6 bg-indigo-900 text-white flex items-center gap-4">
            <div className="w-12 h-12 bg-indigo-600 rounded-xl flex items-center justify-center text-xl shadow-lg">
              <i className="fa-solid fa-clipboard-check"></i>
            </div>
            <div>
              <h3 className="text-xl font-black uppercase tracking-tighter">Pending Approvals</h3>
              <p className="text-[10px] text-indigo-300 font-bold uppercase tracking-widest">{pendingRequests.length} request{pendingRequests.length !== 1 ? 's' : ''} awaiting review</p>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingRequests.map(rto => {
              const emp = getEmp(rto.employeeId);
              return (
                <div key={rto.id} className="p-6 hover:bg-slate-50 transition-colors">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      {emp && <img src={emp.avatar} className="w-10 h-10 rounded-lg border border-slate-100 shadow-sm" alt="" />}
                      <div className="space-y-1">
                        <p className="font-black text-sm text-slate-800 uppercase tracking-tight">{emp?.name || 'Unknown'}</p>
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 bg-rose-100 text-rose-600 text-[8px] font-black rounded uppercase tracking-tighter">{rto.type}</span>
                          <span className="text-[10px] font-bold text-slate-400">{rto.startDate} — {rto.endDate}</span>
                        </div>
                        {rto.reason && <p className="text-[11px] text-slate-500 font-medium italic mt-1">"{rto.reason}"</p>}
                      </div>
                    </div>
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-600 text-[8px] font-black rounded uppercase tracking-tighter shrink-0">Pending</span>
                  </div>
                  <div className="mt-4">
                    {denyingRtoId === rto.id ? (
                      <div className="space-y-2">
                        <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Deny Reason (Required)</label>
                        <textarea
                          value={denyReason}
                          onChange={e => setDenyReason(e.target.value)}
                          placeholder="Explain why this request is being denied..."
                          className="w-full h-16 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none resize-none"
                        />
                        <div className="flex gap-2">
                          <button onClick={() => { setDenyingRtoId(null); setDenyReason(''); }} className="flex-1 py-2 rounded-lg bg-white border border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-50">Cancel</button>
                          <button
                            disabled={!denyReason.trim()}
                            onClick={() => { handleRTOAction(rto.id, 'DENY', denyReason.trim()); setDenyingRtoId(null); setDenyReason(''); }}
                            className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-white ${denyReason.trim() ? 'bg-rose-600 hover:bg-rose-700' : 'bg-slate-300 cursor-not-allowed'}`}
                          >Confirm Deny</button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <button onClick={() => setDenyingRtoId(rto.id)} className="flex-1 py-2 rounded-lg bg-white border border-rose-200 text-[10px] font-black uppercase tracking-widest text-rose-600 hover:bg-rose-50">Deny</button>
                        <button onClick={() => handleRTOAction(rto.id, 'APPROVE')} className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 shadow-lg shadow-emerald-100">Approve</button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* RTO Submission Form */}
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
