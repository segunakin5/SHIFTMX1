import { useState, useMemo } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useBreakSchedules, useCreateBreakSchedule } from '../hooks/useQueries';

export default function LunchBreaksPage() {
  const { currentUser, isSupervisor, employees, getEmp } = useAppContext();
  const [showForm, setShowForm] = useState(false);
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);
  const { data: breaks = [] } = useBreakSchedules(dateFilter);
  const createBreak = useCreateBreakSchedule();

  const [form, setForm] = useState({ employeeId: '', date: dateFilter, startTime: '12:00', durationMinutes: 30, breakType: 'LUNCH' as 'LUNCH' | 'BREAK' | 'RELIEF' });

  const todayBreaks = useMemo(() => breaks.filter(b => b.date === dateFilter).sort((a, b) => a.startTime.localeCompare(b.startTime)), [breaks, dateFilter]);

  // Group by time slot
  const timeSlots = useMemo(() => {
    const map = new Map<string, typeof todayBreaks>();
    todayBreaks.forEach(b => {
      const key = b.startTime;
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(b);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [todayBreaks]);

  const handleCreate = () => {
    if (!form.employeeId) return;
    // Compute endTime from startTime + durationMinutes (HH:MM arithmetic).
    const [sh, sm] = form.startTime.split(':').map(Number);
    const total = sh * 60 + sm + form.durationMinutes;
    const eh = String(Math.floor(total / 60) % 24).padStart(2, '0');
    const em = String(total % 60).padStart(2, '0');
    const endTime = `${eh}:${em}`;
    createBreak.mutate({
      employeeId: form.employeeId,
      date: form.date,
      startTime: form.startTime,
      endTime,
      durationMinutes: form.durationMinutes,
      breakType: form.breakType,
      assignedBy: isSupervisor ? currentUser.id : undefined,
    }, {
      onSuccess: () => { setShowForm(false); setForm(f => ({ ...f, employeeId: '' })); },
    });
  };

  const breakColors: Record<string, string> = {
    LUNCH: 'bg-orange-100 text-orange-700 border-l-orange-400',
    BREAK: 'bg-sky-100 text-sky-700 border-l-sky-400',
    RELIEF: 'bg-violet-100 text-violet-700 border-l-violet-400',
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Lunch & Breaks</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Break coverage scheduling & tracking</p>
        </div>
        <div className="flex items-center gap-3">
          <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
          {isSupervisor && (
            <button onClick={() => setShowForm(!showForm)}
              className="px-4 py-2 bg-orange-500 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-orange-600 transition-all">
              <i className="fa-solid fa-plus mr-1"></i> Assign Break
            </button>
          )}
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-3 gap-4">
        {[{ type: 'LUNCH', icon: 'fa-utensils', color: 'bg-orange-50 border-orange-200' },
          { type: 'BREAK', icon: 'fa-mug-hot', color: 'bg-sky-50 border-sky-200' },
          { type: 'RELIEF', icon: 'fa-person-walking-arrow-right', color: 'bg-violet-50 border-violet-200' },
        ].map(({ type, icon, color }) => {
          const count = todayBreaks.filter(b => b.breakType === type).length;
          return (
            <div key={type} className={`p-4 rounded-2xl border ${color} flex items-center gap-3`}>
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${breakColors[type]}`}>
                <i className={`fa-solid ${icon}`}></i>
              </div>
              <div>
                <p className="text-lg font-black text-slate-800">{count}</p>
                <p className="text-[9px] font-bold text-slate-400 uppercase">{type} Today</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create form */}
      {showForm && (
        <div className="p-5 bg-white rounded-2xl border border-orange-200 space-y-4">
          <h4 className="text-[10px] font-black text-orange-600 uppercase tracking-widest">Assign Break</h4>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            <select value={form.employeeId} onChange={e => setForm(f => ({ ...f, employeeId: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
              <option value="">Select Employee</option>
              {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
            </select>
            <select value={form.breakType} onChange={e => setForm(f => ({ ...f, breakType: e.target.value as 'LUNCH' | 'BREAK' | 'RELIEF' }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
              <option value="LUNCH">Lunch</option>
              <option value="BREAK">Break</option>
              <option value="RELIEF">Relief</option>
            </select>
            <input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <input type="number" value={form.durationMinutes} min={10} max={60} onChange={e => setForm(f => ({ ...f, durationMinutes: +e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <div className="flex gap-2">
              <button onClick={handleCreate} disabled={createBreak.isPending || !form.employeeId}
                className="flex-1 px-3 py-2 bg-orange-500 text-white rounded-lg text-[10px] font-black uppercase hover:bg-orange-600 disabled:opacity-50">Assign</button>
              <button onClick={() => setShowForm(false)} className="px-3 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Timeline view */}
      {timeSlots.length === 0 ? (
        <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
          <i className="fa-solid fa-utensils text-4xl text-slate-100 mb-4"></i>
          <p className="text-slate-400 text-sm font-medium">No breaks scheduled for this date.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {timeSlots.map(([time, items]) => (
            <div key={time} className="flex gap-4">
              <div className="w-20 shrink-0 text-right pt-3">
                <p className="text-sm font-black text-slate-800">{time}</p>
              </div>
              <div className="flex-1 space-y-2">
                {items.map(b => {
                  const emp = getEmp(b.employeeId);
                  const assigner = b.assignedBy ? getEmp(b.assignedBy) : undefined;
                  return (
                    <div key={b.id} className={`p-4 bg-white rounded-xl border border-l-4 shadow-sm flex items-center gap-3 ${breakColors[b.breakType]}`}>
                      {emp?.avatar && <img src={emp.avatar} className="w-8 h-8 rounded-lg" alt="" />}
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${breakColors[b.breakType]}`}>{b.breakType}</span>
                          <span className="text-xs font-black text-slate-800">{emp?.name || b.employeeId}</span>
                        </div>
                        <p className="text-[9px] text-slate-400 font-bold mt-0.5">
                          {b.durationMinutes}min
                          {assigner && ` · Assigned by ${assigner.name}`}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
