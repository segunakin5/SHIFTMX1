import { useState } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { CURRENT_USER_ID } from '../../constants';
import { TradeStatus } from '../../types';

export default function TradesPage() {
  const { trades, shifts, isSupervisor, handleTradeAction, getEmp } = useAppContext();
  const [denyingTradeId, setDenyingTradeId] = useState<string | null>(null);
  const [denyReason, setDenyReason] = useState('');

  return (
    <div className="space-y-4 max-w-3xl mx-auto pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {trades.length === 0 ? (
        <div className="text-center py-20 bg-white rounded-2xl border border-slate-200 shadow-sm">
          <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-300">
            <i className="fa-solid fa-shuffle text-2xl"></i>
          </div>
          <h3 className="text-lg font-bold text-slate-800 tracking-tight">Trade Manifest Empty</h3>
          <p className="text-slate-400 text-sm mt-1 max-w-xs mx-auto font-medium">
            No active shift exchanges detected. Right-click any shift on the manifest to initiate a proposal.
          </p>
        </div>
      ) : (
        trades.sort((a, b) => b.timestamp - a.timestamp).map(t => {
          const initiator = getEmp(t.initiatorId)!;
          const target = getEmp(t.targetEmployeeId)!;
          const iShift = shifts.find(s => s.id === t.initiatorShiftId)!;
          const tShift = shifts.find(s => s.id === t.targetShiftId)!;
          const isTarget = t.targetEmployeeId === CURRENT_USER_ID;
          return (
            <div key={t.id} className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <div className="p-4 bg-slate-50/50 border-b border-slate-100 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="font-black text-[10px] text-slate-400 uppercase tracking-widest">PROP: {t.id.slice(-6)}</span>
                  <div className={`px-2 py-0.5 rounded text-[8px] font-black uppercase tracking-tighter ${
                    t.status === TradeStatus.PROPOSED ? 'bg-amber-100 text-amber-600' :
                    t.status.includes('REJECTED') ? 'bg-rose-100 text-rose-600' :
                    'bg-emerald-100 text-emerald-600'
                  }`}>{t.status.replace(/_/g, ' ')}</div>
                </div>
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">{new Date(t.timestamp).toLocaleDateString()}</span>
              </div>

              <div className="p-6 grid grid-cols-3 gap-4 items-center">
                <div className="text-center space-y-2">
                  <img src={initiator.avatar} className="w-12 h-12 rounded-full mx-auto border-2 border-slate-100 shadow-sm" alt="" />
                  <p className="font-black text-[10px] uppercase tracking-tighter text-slate-700">{initiator.name}</p>
                  <div className="p-2 bg-slate-50 rounded-lg border border-slate-100 text-[9px]">
                    <p className="font-bold text-slate-500">{iShift.date}</p>
                    <p className="text-slate-400">{iShift.displayTime}</p>
                  </div>
                </div>
                <div className="text-center">
                  <div className="w-10 h-10 bg-indigo-50 text-indigo-400 rounded-full flex items-center justify-center mx-auto mb-1 border border-indigo-100 shadow-sm">
                    <i className="fa-solid fa-right-left text-sm"></i>
                  </div>
                  <span className="text-[8px] font-black text-indigo-300 uppercase tracking-widest">Exchange</span>
                </div>
                <div className="text-center space-y-2">
                  <img src={target.avatar} className="w-12 h-12 rounded-full mx-auto border-2 border-indigo-100 shadow-sm" alt="" />
                  <p className="font-black text-[10px] uppercase tracking-tighter text-indigo-600">{target.name}</p>
                  <div className="p-2 bg-indigo-50 rounded-lg border border-indigo-100 text-[9px]">
                    <p className="font-bold text-indigo-700">{tShift.date}</p>
                    <p className="text-indigo-600">{tShift.displayTime}</p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-white border-t border-slate-100 flex gap-2">
                {isTarget && t.status === TradeStatus.PROPOSED && (
                  <>
                    <button onClick={() => handleTradeAction(t.id, 'REJECT')} className="flex-1 py-2 rounded-lg bg-white border border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-50">Decline</button>
                    <button onClick={() => handleTradeAction(t.id, 'ACCEPT')} className="flex-1 py-2 rounded-lg bg-indigo-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-100">Accept Swap</button>
                  </>
                )}
                {isSupervisor && t.status === TradeStatus.ACCEPTED_BY_B && (
                  denyingTradeId === t.id ? (
                    <div className="w-full space-y-2">
                      <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Deny Reason (Required)</label>
                      <textarea
                        value={denyReason}
                        onChange={e => setDenyReason(e.target.value)}
                        placeholder="Explain why this trade is being denied..."
                        className="w-full h-16 p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none resize-none"
                      />
                      <div className="flex gap-2">
                        <button onClick={() => { setDenyingTradeId(null); setDenyReason(''); }} className="flex-1 py-2 rounded-lg bg-white border border-slate-200 text-[10px] font-black uppercase tracking-widest text-slate-500 hover:bg-slate-50">Cancel</button>
                        <button
                          disabled={!denyReason.trim()}
                          onClick={() => { handleTradeAction(t.id, 'DENY', denyReason.trim()); setDenyingTradeId(null); setDenyReason(''); }}
                          className={`flex-1 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-white shadow-lg ${denyReason.trim() ? 'bg-rose-600 hover:bg-rose-700 shadow-rose-100' : 'bg-slate-300 cursor-not-allowed shadow-none'}`}
                        >Confirm Deny</button>
                      </div>
                    </div>
                  ) : (
                    <div className="w-full flex gap-2">
                      <button onClick={() => setDenyingTradeId(t.id)} className="flex-1 py-2 rounded-lg bg-white border border-rose-200 text-[10px] font-black uppercase tracking-widest text-rose-600 hover:bg-rose-50">Deny Trade</button>
                      <button onClick={() => handleTradeAction(t.id, 'APPROVE')} className="flex-1 py-2 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 shadow-lg shadow-emerald-100">Approve & Synch</button>
                    </div>
                  )
                )}
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
