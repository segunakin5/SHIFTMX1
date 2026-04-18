import React, { useState, useEffect } from 'react';
import { Shift } from '../types';

interface GiveAwayModalProps {
  shift: Shift | null;
  requireReason: boolean;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
}

const GiveAwayModal: React.FC<GiveAwayModalProps> = ({ shift, requireReason, onConfirm, onCancel }) => {
  const [reason, setReason] = useState('');

  useEffect(() => { if (!shift) setReason(''); }, [shift]);

  if (!shift) return null;

  const canSubmit = !requireReason || reason.trim().length >= 3;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-8 pb-4 text-center">
          <div className="w-16 h-16 bg-rose-50 text-rose-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-rose-100 shadow-inner">
            <i className="fa-solid fa-gift text-2xl"></i>
          </div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Give Away Shift</h3>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Forego this shift to the PickX pool</p>
        </div>

        <div className="px-8 pb-6">
          <div className="bg-slate-50 rounded-2xl border border-slate-100 p-5 space-y-3 mb-5">
            <div className="flex justify-between items-start">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Date</p>
                <p className="text-sm font-black text-slate-800 tracking-tight">
                  {new Date(shift.date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Time</p>
                <p className="text-sm font-bold text-slate-700">{shift.displayTime || shift.type}</p>
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-[10px] font-bold text-slate-500">{shift.code || 'Standard'} · {shift.location}</span>
              {shift.modality && <span className="text-[10px] font-bold text-indigo-600">{shift.modality}</span>}
            </div>
          </div>

          <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">
            Reason {requireReason && <span className="text-rose-500">*</span>}
          </label>
          <textarea
            value={reason}
            onChange={e => setReason(e.target.value)}
            rows={3}
            placeholder={requireReason ? 'Briefly explain why you are giving away this shift (required)' : 'Optional note'}
            className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:ring-2 focus:ring-rose-500 outline-none resize-none"
          />

          <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 flex gap-3 items-start mt-4">
            <i className="fa-solid fa-circle-info text-amber-500 mt-0.5"></i>
            <p className="text-[10px] text-amber-700 font-bold leading-tight">
              This shift will be posted to PickX awaiting supervisor approval. You remain responsible until a pickup is approved.
            </p>
          </div>
        </div>

        <div className="p-6 bg-slate-50 border-t border-slate-100 flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 py-3 bg-white border border-slate-200 text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 transition-all active:scale-95"
          >
            Cancel
          </button>
          <button
            onClick={() => onConfirm(reason.trim())}
            disabled={!canSubmit}
            className="flex-1 py-3 bg-rose-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed shadow-xl shadow-rose-500/20 transition-all active:scale-95"
          >
            <i className="fa-solid fa-gift mr-1"></i> Give Away
          </button>
        </div>
      </div>
    </div>
  );
};

export default GiveAwayModal;
