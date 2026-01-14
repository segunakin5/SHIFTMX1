
import React from 'react';
import { Shift } from '../types';

interface PickConfirmModalProps {
  shift: Shift | null;
  onConfirm: () => void;
  onCancel: () => void;
}

const PickConfirmModal: React.FC<PickConfirmModalProps> = ({ shift, onConfirm, onCancel }) => {
  if (!shift) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-md rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-8 pb-4 text-center">
          <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-emerald-100 shadow-inner">
            <i className="fa-solid fa-calendar-plus text-2xl"></i>
          </div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Confirm Pickup</h3>
          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Review shift details before claiming</p>
        </div>

        <div className="p-8 pt-4">
          <div className="bg-slate-50 rounded-2xl border border-slate-100 p-6 space-y-4">
            <div className="flex justify-between items-start border-b border-slate-200 pb-4">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Scheduled Date</p>
                <p className="text-lg font-black text-slate-800 tracking-tight">
                  {new Date(shift.date).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                </p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Shift Code</p>
                <p className="text-sm font-bold text-indigo-600">{shift.code || 'Standard'}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Time Slot</p>
                <p className="text-sm font-bold text-slate-700">{shift.displayTime}</p>
                <p className="text-[10px] text-slate-500 font-medium">{shift.type} Block</p>
              </div>
              <div>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Location</p>
                <p className="text-sm font-bold text-slate-700">{shift.location}</p>
              </div>
            </div>

            <div className="pt-2">
              <div className="bg-amber-50 rounded-xl p-3 border border-amber-100 flex gap-3 items-start">
                <i className="fa-solid fa-circle-info text-amber-500 mt-0.5"></i>
                <p className="text-[10px] text-amber-700 font-bold leading-tight">
                  By confirming, this shift will be added to your personal roster. You are responsible for this slot once finalized.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button 
            onClick={onCancel}
            className="flex-1 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 transition-all active:scale-95"
          >
            Go Back
          </button>
          <button 
            onClick={onConfirm}
            className="flex-1 py-4 bg-slate-900 text-white rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-600 shadow-xl shadow-slate-900/10 transition-all active:scale-95"
          >
            Confirm & Claim
          </button>
        </div>
      </div>
    </div>
  );
};

export default PickConfirmModal;
