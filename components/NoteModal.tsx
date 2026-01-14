
import React, { useState, useEffect } from 'react';
import { Shift } from '../types';

interface NoteModalProps {
  shift: Shift | null;
  onSave: (notes: string) => void;
  onCancel: () => void;
}

const NoteModal: React.FC<NoteModalProps> = ({ shift, onSave, onCancel }) => {
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (shift) {
      setNotes(shift.notes || '');
    }
  }, [shift]);

  if (!shift) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl overflow-hidden animate-in zoom-in duration-200">
        <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50">
          <div>
            <h3 className="text-lg font-black text-slate-800 tracking-tight">Shift Notes</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{shift.date} • {shift.type} Shift</p>
          </div>
          <button onClick={onCancel} className="text-slate-400 hover:text-slate-600 transition-colors">
            <i className="fa-solid fa-xmark text-xl"></i>
          </button>
        </div>

        <div className="p-6">
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Instructions or Handover details</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="e.g., Heavy trauma load expected, portable X-ray needs charging..."
            className="w-full h-40 p-4 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white transition-all resize-none font-medium text-slate-700"
          />
          <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-400 font-bold bg-indigo-50/50 p-3 rounded-lg border border-indigo-100/50">
            <i className="fa-solid fa-info-circle text-indigo-400"></i>
            Notes are visible to all personnel assigned to this shift and department managers.
          </div>
        </div>

        <div className="p-6 pt-0 flex gap-3">
          <button 
            onClick={onCancel}
            className="flex-1 py-3 px-4 bg-white border border-slate-200 text-slate-600 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-50 transition-all"
          >
            Discard
          </button>
          <button 
            onClick={() => onSave(notes)}
            className="flex-1 py-3 px-4 bg-indigo-600 text-white rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-indigo-700 shadow-lg shadow-indigo-100 transition-all active:scale-95"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

export default NoteModal;
