
import React, { useState } from 'react';
import { Shift, Employee } from '../types';

interface ShiftAssignModalProps {
  shift: Shift | null;
  employees: Employee[];
  onAssign: (empId: string) => void;
  onCancel: () => void;
}

const ShiftAssignModal: React.FC<ShiftAssignModalProps> = ({ shift, employees, onAssign, onCancel }) => {
  const [searchTerm, setSearchTerm] = useState('');

  if (!shift) return null;

  const filteredEmployees = employees.filter(e => 
    e.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.role.toLowerCase().includes(searchTerm.toLowerCase()) ||
    e.group.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        <div className="p-8 pb-4 flex justify-between items-start">
          <div>
            <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Assign Personnel</h3>
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">
              Select an employee for {shift.date} • {shift.displayTime || shift.status}
            </p>
          </div>
          <button onClick={onCancel} className="w-10 h-10 flex items-center justify-center rounded-full bg-slate-50 text-slate-400 hover:bg-slate-100 transition-all">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="px-8 py-2">
          <div className="relative mb-4">
            <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-300"></i>
            <input 
              type="text" 
              placeholder="Filter by name, group, or role..." 
              className="w-full pl-11 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              autoFocus
            />
          </div>

          <div className="max-h-[350px] overflow-y-auto custom-scrollbar pr-2 space-y-2">
            <button 
              onClick={() => onAssign('unassigned')}
              className="w-full flex items-center justify-between p-3 rounded-2xl border border-dashed border-slate-200 text-slate-400 hover:border-rose-300 hover:text-rose-500 hover:bg-rose-50 transition-all group"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center group-hover:bg-rose-100">
                  <i className="fa-solid fa-user-slash"></i>
                </div>
                <span className="text-xs font-black uppercase tracking-widest">Unassign / Open Slot</span>
              </div>
            </button>

            {filteredEmployees.map(emp => (
              <button 
                key={emp.id}
                onClick={() => onAssign(emp.id)}
                className={`w-full flex items-center justify-between p-3 rounded-2xl border transition-all hover:border-indigo-300 hover:bg-indigo-50 group ${
                  shift.employeeId === emp.id ? 'bg-indigo-50 border-indigo-200' : 'bg-white border-slate-100'
                }`}
              >
                <div className="flex items-center gap-3">
                  <img src={emp.avatar} className="w-10 h-10 rounded-xl border-2 border-slate-100" alt="" />
                  <div className="text-left">
                    <p className="text-xs font-black text-slate-800 uppercase tracking-tight leading-none mb-1">{emp.name}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{emp.group} • {emp.role}</p>
                  </div>
                </div>
                {shift.employeeId === emp.id && (
                  <span className="px-3 py-1 bg-indigo-600 text-white rounded-lg text-[8px] font-black uppercase tracking-widest">Currently Assigned</span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex gap-4">
          <button 
            onClick={onCancel}
            className="flex-1 py-4 bg-white border border-slate-200 text-slate-600 rounded-2xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-100 transition-all"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default ShiftAssignModal;
