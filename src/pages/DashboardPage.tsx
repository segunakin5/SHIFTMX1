import { useMemo } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { CURRENT_USER_ID, DAYS } from '../../constants';

export default function DashboardPage() {
  const {
    shifts, employees, visibleDates,
    coverageMetrics, departmentStats,
    getStatusIcon, getShiftCellStyles, setAssigningShiftId,
    pendingClaims, handleClaimAction, getEmp,
  } = useAppContext();

  // GAP 12: Compute coverage index from actual data
  const coverageIndex = useMemo(() => {
    const total = departmentStats.totalAssigned + departmentStats.openSlots;
    if (total === 0) return '0%';
    return `${Math.round((departmentStats.totalAssigned / total) * 100)}%`;
  }, [departmentStats]);

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        {[
          { label: 'Active Roster', val: departmentStats.totalAssigned, icon: 'fa-users', color: 'text-indigo-600', bg: 'bg-indigo-50' },
          { label: 'Open Gaps', val: departmentStats.openSlots, icon: 'fa-triangle-exclamation', color: 'text-amber-600', bg: 'bg-amber-50' },
          { label: 'Absences (SL/VAC)', val: departmentStats.slVacCount, icon: 'fa-user-slash', color: 'text-rose-600', bg: 'bg-rose-50' },
          { label: 'Coverage Index', val: coverageIndex, icon: 'fa-chart-pie', color: 'text-emerald-600', bg: 'bg-emerald-50' },
        ].map(stat => (
          <div key={stat.label} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 group hover:shadow-xl hover:-translate-y-1 transition-all">
            <div className={`w-14 h-14 rounded-2xl ${stat.bg} ${stat.color} flex items-center justify-center text-2xl shadow-inner group-hover:scale-110 transition-transform`}>
              <i className={`fa-solid ${stat.icon}`}></i>
            </div>
            <div>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{stat.label}</p>
              <h4 className="text-2xl font-black text-slate-800 tracking-tighter">{stat.val}</h4>
            </div>
          </div>
        ))}
      </div>

      {/* Coverage Visualization & Tools */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Draft Manifest Control */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden flex flex-col">
          <div className="p-6 bg-slate-900 text-white flex justify-between items-center">
            <div>
              <h3 className="text-xl font-black uppercase tracking-tighter">Draft Manifest Control</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Global department assignment grid</p>
            </div>
          </div>

          <div className="flex-1 overflow-x-auto custom-scrollbar">
            <table className="w-full border-collapse">
              <thead className="sticky top-0 z-20 bg-slate-50 border-b border-slate-200">
                <tr className="h-12">
                  <th className="w-40 p-3 text-left border-r border-slate-200 sticky left-0 z-30 bg-slate-50 text-[10px] font-black text-slate-400 uppercase tracking-tighter">Personnel</th>
                  {visibleDates.map(date => (
                    <th key={date.toISOString()} className="p-2 text-center border-r border-slate-200 text-[10px] font-black text-slate-500 uppercase">
                      <div className="opacity-40">{DAYS[date.getDay()]}</div>
                      <div>{date.getDate()}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="text-[10px]">
                {employees.map(emp => (
                  <tr key={emp.id} className="h-12 hover:bg-slate-50 transition-colors border-b border-slate-100">
                    <td className="p-3 border-r border-slate-200 sticky left-0 z-10 bg-white hover:bg-slate-50 flex items-center gap-3">
                      <img src={emp.avatar} className="w-8 h-8 rounded-lg border border-slate-100" alt="" />
                      <div className="truncate">
                        <p className="font-black uppercase truncate">{emp.name}</p>
                        <p className="text-[8px] font-bold text-slate-400 uppercase truncate">{emp.role}</p>
                      </div>
                    </td>
                    {visibleDates.map(date => {
                      const dateStr = date.toISOString().split('T')[0];
                      const shift = shifts.find(s => s.date === dateStr && s.employeeId === emp.id);
                      return (
                        <td key={dateStr} className="p-0 border-r border-slate-50">
                          {shift ? (
                            <div
                              onClick={() => setAssigningShiftId(shift.id)}
                              className={`w-full h-full flex flex-col justify-center items-center text-center leading-none p-1 transition-all cursor-pointer hover:brightness-95 select-none ${getShiftCellStyles(shift, emp.id === CURRENT_USER_ID)}`}
                            >
                              {shift.status ? (
                                <i className={`fa-solid ${getStatusIcon(shift.status)} opacity-60`}></i>
                              ) : (
                                <>
                                  <span className="font-black text-[9px]">{shift.displayTime}</span>
                                  <span className="text-[7px] font-bold opacity-50 uppercase">{shift.type.slice(0, 3)}</span>
                                </>
                              )}
                            </div>
                          ) : (
                            <div
                              onClick={() => alert('Logic to create new shift here')}
                              className="h-full bg-slate-50/50 cursor-crosshair hover:bg-slate-100 transition-colors"
                            ></div>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Coverage Sidebar */}
        <div className="space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex justify-between items-center">
              Coverage Summary
              <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded tracking-tighter">Live Monitor</span>
            </h4>
            <div className="space-y-4">
              {visibleDates.map(date => {
                const dateStr = date.toISOString().split('T')[0];
                const m = coverageMetrics[dateStr];
                const total = m.morning + m.evening + m.night;
                return (
                  <div key={dateStr} className="flex items-center gap-4 group">
                    <div className="w-12 text-center">
                      <p className="text-[8px] font-black text-slate-400 uppercase">{DAYS[date.getDay()]}</p>
                      <p className="text-sm font-black text-slate-800">{date.getDate()}</p>
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex h-2 rounded-full overflow-hidden bg-slate-100 shadow-inner">
                        <div style={{ width: `${(m.morning / total) * 100}%` }} className="bg-amber-400 h-full"></div>
                        <div style={{ width: `${(m.evening / total) * 100}%` }} className="bg-indigo-500 h-full"></div>
                        <div style={{ width: `${(m.night / total) * 100}%` }} className="bg-slate-800 h-full"></div>
                      </div>
                      <div className="flex justify-between text-[7px] font-black uppercase tracking-widest text-slate-400">
                        <span>M: {m.morning}</span>
                        <span>E: {m.evening}</span>
                        <span>N: {m.night}</span>
                      </div>
                    </div>
                  </div>
                );
              }).slice(0, 7)}
            </div>
            <button className="w-full mt-6 py-3 border-2 border-dashed border-slate-200 text-slate-400 rounded-2xl text-[9px] font-black uppercase tracking-widest hover:border-indigo-300 hover:text-indigo-500 transition-all">
              Expand Coverage Logs
            </button>
          </div>

          {/* Gemini Sentry Card */}
          <div className="bg-indigo-900 text-white rounded-3xl p-6 shadow-2xl space-y-4 relative overflow-hidden group">
            <div className="absolute -right-4 -top-4 w-24 h-24 bg-indigo-600 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity"></div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-indigo-950">
                <i className="fa-solid fa-robot"></i>
              </div>
              <div>
                <h4 className="text-xs font-black uppercase tracking-widest">Gemini Sentry</h4>
                <p className="text-[8px] font-bold text-indigo-400 uppercase">Proactive Risk Mitigation</p>
              </div>
            </div>
            <p className="text-[11px] leading-relaxed text-indigo-100 italic">
              "I've identified 3 potential labor violations in the next week. MICHAEL has worked 6 consecutive shifts, and BARELA has fewer than 2 days off in Week 4."
            </p>
            <button className="w-full py-3 bg-white text-indigo-900 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all shadow-xl shadow-black/20">
              Fix Draft Conflicts
            </button>
          </div>
        </div>
      </div>

      {/* Pending Shift Claims */}
      {pendingClaims.length > 0 && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
          <div className="p-6 bg-emerald-900 text-white flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-600 rounded-xl flex items-center justify-center text-xl shadow-lg">
              <i className="fa-solid fa-hand-pointer"></i>
            </div>
            <div>
              <h3 className="text-xl font-black uppercase tracking-tighter">Pending Shift Claims</h3>
              <p className="text-[10px] text-emerald-300 font-bold uppercase tracking-widest">{pendingClaims.length} claim{pendingClaims.length !== 1 ? 's' : ''} awaiting approval</p>
            </div>
          </div>
          <div className="divide-y divide-slate-100">
            {pendingClaims.map(shift => {
              const claimant = shift.claimedBy ? getEmp(shift.claimedBy) : null;
              return (
                <div key={shift.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                  <div className="flex items-center gap-4">
                    {claimant && <img src={claimant.avatar} className="w-10 h-10 rounded-lg border border-slate-100 shadow-sm" alt="" />}
                    <div className="space-y-1">
                      <p className="font-black text-sm text-slate-800 uppercase tracking-tight">{claimant?.name || 'Unknown'}</p>
                      <div className="flex items-center gap-2">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-[8px] font-black rounded uppercase tracking-tighter">{shift.type}</span>
                        <span className="text-[10px] font-bold text-slate-400">{shift.date} — {shift.displayTime || 'TBD'}</span>
                        <span className="text-[10px] font-bold text-slate-400">@ {shift.location}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => handleClaimAction(shift.id, 'DENY')} className="px-4 py-2 rounded-lg bg-white border border-rose-200 text-[10px] font-black uppercase tracking-widest text-rose-600 hover:bg-rose-50">Deny</button>
                    <button onClick={() => handleClaimAction(shift.id, 'APPROVE')} className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700 shadow-lg shadow-emerald-100">Approve</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
