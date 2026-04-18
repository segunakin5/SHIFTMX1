import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../contexts/AppContext';
import { DAYS } from '../../constants';
import { TradeStatus } from '../../types';

/* ═══════════════════════════════════════════════════════════
   Role-Adaptive Dashboard
   ─ EMPLOYEE / CI / TRAVELER / PER_DIEM → Personal hub
   ─ LEAD                                → Personal + team
   ─ MANAGER                             → Full department ops
   ═══════════════════════════════════════════════════════════ */

export default function DashboardPage() {
  const {
    shifts, employees, visibleDates, freeShifts,
    currentUser, isManager, isLead, isSupervisor,
    trades, notifications, timeOffRequests,
    coverageMetrics, departmentStats,
    getStatusIcon, getShiftCellStyles, setAssigningShiftId,
    pendingClaims, handleClaimAction, getEmp,
    handleInitiatePickShift,
  } = useAppContext();

  const navigate = useNavigate();

  /* ─── Personal data ─── */
  const today = new Date();
  const todayStr = today.toISOString().split('T')[0];

  const myUpcomingShifts = useMemo(() => {
    return shifts
      .filter(s => s.employeeId === currentUser.id && !s.status && s.date >= todayStr)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 7);
  }, [shifts, todayStr, currentUser.id]);

  const myTodayShift = useMemo(
    () => shifts.find(s => s.employeeId === currentUser.id && s.date === todayStr && !s.status),
    [shifts, todayStr, currentUser.id],
  );

  const myTrades = useMemo(
    () => trades.filter(t => t.initiatorId === currentUser.id || t.targetEmployeeId === currentUser.id),
    [trades, currentUser.id],
  );
  const myPendingTrades = useMemo(
    () => myTrades.filter(t => t.status === TradeStatus.PROPOSED || t.status === TradeStatus.ACCEPTED_BY_B),
    [myTrades],
  );
  const myActionNeeded = useMemo(
    () => trades.filter(t => t.targetEmployeeId === currentUser.id && t.status === TradeStatus.PROPOSED),
    [trades, currentUser.id],
  );

  const myTimeOff = useMemo(
    () => timeOffRequests.filter(r => r.employeeId === currentUser.id),
    [timeOffRequests, currentUser.id],
  );
  const myPendingRTO = useMemo(() => myTimeOff.filter(r => r.status === 'PENDING'), [myTimeOff]);

  const unreadCount = useMemo(
    () => notifications.filter(n => !n.read && n.recipientId === currentUser.id).length,
    [notifications, currentUser.id],
  );

  const totalMyShifts = useMemo(
    () => shifts.filter(s => s.employeeId === currentUser.id && !s.status).length,
    [shifts, currentUser.id],
  );

  const claimableFreeShifts = useMemo(
    () => freeShifts.filter(s => !s.claimedBy && s.date >= todayStr).slice(0, 5),
    [freeShifts, todayStr],
  );

  /* ─── Lead: team data ─── */
  const teamMembers = useMemo(
    () => employees.filter(e => e.group === currentUser.group),
    [employees, currentUser.group],
  );

  /* ─── Supervisor: pending trade approvals ─── */
  const pendingTradeApprovals = useMemo(
    () => trades.filter(t => t.status === TradeStatus.ACCEPTED_BY_B),
    [trades],
  );

  /* ─── Manager: coverage index ─── */
  const coverageIndex = useMemo(() => {
    const total = departmentStats.totalAssigned + departmentStats.openSlots;
    if (total === 0) return '0%';
    return `${Math.round((departmentStats.totalAssigned / total) * 100)}%`;
  }, [departmentStats]);

  /* ─── Greeting ─── */
  const hour = today.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const roleLabel = (() => {
    switch (currentUser.role) {
      case 'MANAGER': return 'Department Manager';
      case 'LEAD': return 'Team Lead';
      case 'CI': return 'Instructor/Mentor';
      case 'TRAVELER': return 'Traveler';
      case 'PER_DIEM': return 'Per Diem';
      default: return 'Team Member';
    }
  })();

  /* ═══════════════════════════════════════════════════════ */

  return (
    <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* ─── Welcome Header ─── */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-8 bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 text-white relative overflow-hidden">
          <div className="absolute -right-12 -top-12 w-48 h-48 bg-white/5 rounded-full blur-2xl" />
          <div className="absolute right-20 bottom-0 w-32 h-32 bg-indigo-400/10 rounded-full blur-xl" />
          <div className="flex items-center gap-5 relative z-10">
            <img src={currentUser.avatar} className="w-16 h-16 rounded-2xl border-2 border-white/30 shadow-xl" alt="" />
            <div>
              <p className="text-[10px] font-bold text-indigo-200 uppercase tracking-widest">{greeting}</p>
              <h2 className="text-2xl font-black tracking-tighter uppercase">{currentUser.name}</h2>
              <div className="flex items-center gap-3 mt-1">
                <span className="px-2.5 py-0.5 bg-white/15 backdrop-blur rounded-full text-[9px] font-black uppercase tracking-widest">{roleLabel}</span>
                <span className="px-2.5 py-0.5 bg-white/15 backdrop-blur rounded-full text-[9px] font-black uppercase tracking-widest">{currentUser.group}</span>
                <span className="px-2.5 py-0.5 bg-white/15 backdrop-blur rounded-full text-[9px] font-black uppercase tracking-widest">{currentUser.department}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ─── Today's Shift Banner ─── */}
        <div className="px-8 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          {myTodayShift ? (
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-indigo-100 rounded-xl flex items-center justify-center">
                <i className="fa-solid fa-calendar-check text-indigo-600 text-lg" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Today&rsquo;s Shift</p>
                <p className="text-sm font-black text-slate-800 uppercase tracking-tight">
                  {myTodayShift.displayTime || myTodayShift.type} &mdash; {myTodayShift.location}
                  {myTodayShift.code && <span className="text-indigo-500 ml-2">({myTodayShift.code})</span>}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 bg-emerald-100 rounded-xl flex items-center justify-center">
                <i className="fa-solid fa-mug-hot text-emerald-600 text-lg" />
              </div>
              <div>
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Today</p>
                <p className="text-sm font-black text-slate-800 uppercase tracking-tight">No shift scheduled &mdash; enjoy your day off</p>
              </div>
            </div>
          )}
          <div className="flex gap-2">
            {unreadCount > 0 && (
              <button onClick={() => navigate('/notifications')} className="px-4 py-2 rounded-xl bg-rose-50 text-rose-600 text-[10px] font-black uppercase tracking-widest border border-rose-200 hover:bg-rose-100 transition-colors">
                <i className="fa-solid fa-bell mr-1.5" />{unreadCount} Alert{unreadCount !== 1 && 's'}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ─── Personal Stats Grid ─── */}
      <div className={`grid gap-6 ${isSupervisor ? 'grid-cols-2 md:grid-cols-4 lg:grid-cols-6' : 'grid-cols-2 md:grid-cols-4'}`}>
        <StatCard label="My Shifts" val={totalMyShifts} icon="fa-calendar-days" color="text-indigo-600" bg="bg-indigo-50" />
        <StatCard label="Pending Trades" val={myPendingTrades.length} icon="fa-right-left" color="text-amber-600" bg="bg-amber-50" />
        <StatCard label="Unread Alerts" val={unreadCount} icon="fa-bolt" color="text-rose-600" bg="bg-rose-50" />
        <StatCard label="Pending RTO" val={myPendingRTO.length} icon="fa-calendar-day" color="text-teal-600" bg="bg-teal-50" />
        {isSupervisor && (
          <>
            <StatCard label="Open Gaps" val={departmentStats.openSlots} icon="fa-triangle-exclamation" color="text-amber-600" bg="bg-amber-50" />
            <StatCard label="Coverage" val={coverageIndex} icon="fa-chart-pie" color="text-emerald-600" bg="bg-emerald-50" />
          </>
        )}
      </div>

      {/* ─── Main Content Grid ─── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

        {/* ─── LEFT COLUMN (2/3) ─── */}
        <div className="lg:col-span-2 space-y-8">

          {/* ── Upcoming Shifts ── */}
          <Section icon="fa-calendar-week" iconBg="bg-indigo-600" title="Upcoming Shifts" sub="Your next 7 scheduled shifts">
            {myUpcomingShifts.length === 0 ? (
              <EmptyState icon="fa-umbrella-beach" message="No upcoming shifts on the horizon" />
            ) : (
              <div className="divide-y divide-slate-100">
                {myUpcomingShifts.map(shift => {
                  const d = new Date(shift.date + 'T00:00:00');
                  return (
                    <div key={shift.id} className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                      <div className="w-12 text-center">
                        <p className="text-[8px] font-black text-slate-400 uppercase">{DAYS[d.getDay()]}</p>
                        <p className="text-lg font-black text-slate-800">{d.getDate()}</p>
                        <p className="text-[8px] font-bold text-slate-400 uppercase">{d.toLocaleString('default', { month: 'short' })}</p>
                      </div>
                      <div className={`flex-1 p-3 rounded-xl border ${getShiftCellStyles(shift, true)}`}>
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="text-xs font-black uppercase">{shift.displayTime || shift.type}</span>
                            <span className="text-[9px] font-bold opacity-60 ml-2 uppercase">{shift.location}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            {shift.code && <span className="px-2 py-0.5 bg-white/40 rounded text-[8px] font-black uppercase">{shift.code}</span>}
                            <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                              shift.type === 'Morning' ? 'bg-amber-100 text-amber-700' :
                              shift.type === 'Day' ? 'bg-sky-100 text-sky-700' :
                              shift.type === 'Evening' ? 'bg-violet-100 text-violet-700' :
                              'bg-slate-700 text-slate-100'
                            }`}>{shift.type}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          {/* ── My Trade Requests (needs my action) ── */}
          {myActionNeeded.length > 0 && (
            <Section icon="fa-right-left" iconBg="bg-amber-600" title="Action Required" sub={`${myActionNeeded.length} trade${myActionNeeded.length !== 1 ? 's' : ''} awaiting your response`}>
              <div className="divide-y divide-slate-100">
                {myActionNeeded.map(trade => {
                  const initiator = getEmp(trade.initiatorId);
                  const myShift = shifts.find(s => s.id === trade.targetShiftId);
                  const theirShift = shifts.find(s => s.id === trade.initiatorShiftId);
                  return (
                    <div key={trade.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3">
                        {initiator && <img src={initiator.avatar} className="w-9 h-9 rounded-lg border border-slate-100" alt="" />}
                        <div>
                          <p className="text-xs font-black text-slate-800 uppercase">{initiator?.name} wants to swap</p>
                          <p className="text-[9px] text-slate-400 font-bold">
                            Their {theirShift?.date} ({theirShift?.displayTime}) &harr; Your {myShift?.date} ({myShift?.displayTime})
                          </p>
                        </div>
                      </div>
                      <button onClick={() => navigate('/trades')} className="px-3 py-1.5 rounded-lg bg-amber-100 text-amber-700 text-[9px] font-black uppercase hover:bg-amber-200 transition-colors">
                        Review
                      </button>
                    </div>
                  );
                })}
              </div>
            </Section>
          )}

          {/* ── Lead: Team Roster ── */}
          {isLead && !isManager && (
            <Section icon="fa-users" iconBg="bg-violet-600" title={`${currentUser.group} Team`} sub={`${teamMembers.length} members in your group`}>
              <div className="divide-y divide-slate-100">
                {teamMembers.map(emp => {
                  const todayShift = shifts.find(s => s.employeeId === emp.id && s.date === todayStr && !s.status);
                  return (
                    <div key={emp.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <img src={emp.avatar} className="w-9 h-9 rounded-lg border border-slate-100" alt="" />
                        <div>
                          <p className="text-xs font-black text-slate-800 uppercase">{emp.name}</p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase">{emp.role} &bull; {emp.status}</p>
                        </div>
                      </div>
                      {todayShift ? (
                        <span className="px-3 py-1 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase rounded-lg">
                          {todayShift.displayTime || todayShift.type}
                        </span>
                      ) : (
                        <span className="px-3 py-1 bg-slate-100 text-slate-400 text-[9px] font-black uppercase rounded-lg">Off</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </Section>
          )}

          {/* ── Manager: Draft Manifest Control ── */}
          {isManager && (
            <Section icon="fa-table-cells-large" iconBg="bg-slate-900" title="Draft Manifest Control" sub="Global department assignment grid">
              <div className="overflow-x-auto custom-scrollbar">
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
                                  className={`w-full h-full flex flex-col justify-center items-center text-center leading-none p-1 transition-all cursor-pointer hover:brightness-95 select-none ${getShiftCellStyles(shift, emp.id === currentUser.id)}`}
                                >
                                  {shift.status ? (
                                    <i className={`fa-solid ${getStatusIcon(shift.status)} opacity-60`} />
                                  ) : (
                                    <>
                                      <span className="font-black text-[9px]">{shift.displayTime}</span>
                                      <span className="text-[7px] font-bold opacity-50 uppercase">{shift.type.slice(0, 3)}</span>
                                    </>
                                  )}
                                </div>
                              ) : (
                                <div className="h-full bg-slate-50/50 cursor-crosshair hover:bg-slate-100 transition-colors" />
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Section>
          )}

          {/* ── Supervisor: Pending Trade Approvals ── */}
          {isSupervisor && pendingTradeApprovals.length > 0 && (
            <Section icon="fa-gavel" iconBg="bg-rose-600" title="Trade Approvals" sub={`${pendingTradeApprovals.length} swap${pendingTradeApprovals.length !== 1 ? 's' : ''} awaiting supervisor sign-off`}>
              <div className="divide-y divide-slate-100">
                {pendingTradeApprovals.map(trade => {
                  const initiator = getEmp(trade.initiatorId);
                  const target = getEmp(trade.targetEmployeeId);
                  const shiftA = shifts.find(s => s.id === trade.initiatorShiftId);
                  const shiftB = shifts.find(s => s.id === trade.targetShiftId);
                  return (
                    <div key={trade.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="flex -space-x-2">
                          {initiator && <img src={initiator.avatar} className="w-8 h-8 rounded-lg border-2 border-white" alt="" />}
                          {target && <img src={target.avatar} className="w-8 h-8 rounded-lg border-2 border-white" alt="" />}
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-800 uppercase">{initiator?.name} &harr; {target?.name}</p>
                          <p className="text-[9px] text-slate-400 font-bold">
                            {shiftA?.date} ({shiftA?.displayTime}) &harr; {shiftB?.date} ({shiftB?.displayTime})
                          </p>
                        </div>
                      </div>
                      <button onClick={() => navigate('/trades')} className="px-3 py-1.5 rounded-lg bg-rose-100 text-rose-700 text-[9px] font-black uppercase hover:bg-rose-200 transition-colors">
                        Review
                      </button>
                    </div>
                  );
                })}
              </div>
            </Section>
          )}

          {/* ── Manager: Pending Shift Claims ── */}
          {isManager && pendingClaims.length > 0 && (
            <Section icon="fa-hand-pointer" iconBg="bg-emerald-700" title="Pending Shift Claims" sub={`${pendingClaims.length} claim${pendingClaims.length !== 1 ? 's' : ''} awaiting approval`}>
              <div className="divide-y divide-slate-100">
                {pendingClaims.map(shift => {
                  const claimant = shift.claimedBy ? getEmp(shift.claimedBy) : null;
                  return (
                    <div key={shift.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-4">
                        {claimant && <img src={claimant.avatar} className="w-10 h-10 rounded-lg border border-slate-100 shadow-sm" alt="" />}
                        <div className="space-y-1">
                          <p className="font-black text-sm text-slate-800 uppercase tracking-tight">{claimant?.name || 'Unknown'}</p>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-0.5 bg-emerald-100 text-emerald-600 text-[8px] font-black rounded uppercase tracking-tighter">{shift.type}</span>
                            <span className="text-[10px] font-bold text-slate-400">{shift.date} &mdash; {shift.displayTime || 'TBD'}</span>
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
            </Section>
          )}
        </div>

        {/* ─── RIGHT COLUMN (1/3) ─── */}
        <div className="space-y-8">

          {/* ── My Time-Off Status ── */}
          <Section icon="fa-calendar-day" iconBg="bg-teal-600" title="Time-Off Requests" sub="Your submitted requests">
            {myTimeOff.length === 0 ? (
              <EmptyState icon="fa-calendar-check" message="No time-off requests submitted" />
            ) : (
              <div className="divide-y divide-slate-100">
                {myTimeOff.slice(0, 5).map(rto => (
                  <div key={rto.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-black text-slate-800 uppercase">{rto.type}</p>
                      <p className="text-[9px] font-bold text-slate-400">{rto.startDate} &mdash; {rto.endDate}</p>
                    </div>
                    <StatusBadge status={rto.status} />
                  </div>
                ))}
              </div>
            )}
          </Section>

          {/* ── Available Free Shifts ── */}
          {claimableFreeShifts.length > 0 && (
            <Section icon="fa-plus-circle" iconBg="bg-emerald-600" title="Available Shifts" sub={`${freeShifts.filter(s => !s.claimedBy).length} open shifts`}>
              <div className="divide-y divide-slate-100">
                {claimableFreeShifts.map(shift => {
                  const d = new Date(shift.date + 'T00:00:00');
                  return (
                    <div key={shift.id} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <div className="w-10 text-center">
                          <p className="text-[8px] font-black text-slate-400 uppercase">{DAYS[d.getDay()]}</p>
                          <p className="text-sm font-black text-slate-800">{d.getDate()}</p>
                        </div>
                        <div>
                          <p className="text-xs font-black text-slate-800 uppercase">{shift.displayTime || shift.type}</p>
                          <p className="text-[9px] font-bold text-slate-400 uppercase">{shift.location}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleInitiatePickShift(shift.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-700 text-[9px] font-black uppercase hover:bg-emerald-200 transition-colors"
                      >
                        Claim
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="p-4 border-t border-slate-100">
                <button onClick={() => navigate('/pickx')} className="w-full py-2.5 border-2 border-dashed border-slate-200 text-slate-400 rounded-xl text-[9px] font-black uppercase tracking-widest hover:border-emerald-300 hover:text-emerald-500 transition-all">
                  View All Open Shifts
                </button>
              </div>
            </Section>
          )}

          {/* ── Supervisor: Coverage Sidebar ── */}
          {isSupervisor && (
            <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6">
              <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 flex justify-between items-center">
                Coverage Summary
                <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded tracking-tighter">Live</span>
              </h4>
              <div className="space-y-4">
                {visibleDates.slice(0, 7).map(date => {
                  const dateStr = date.toISOString().split('T')[0];
                  const m = coverageMetrics[dateStr];
                  if (!m) return null;
                  const total = m.morning + m.evening + m.night;
                  if (total === 0) return null;
                  return (
                    <div key={dateStr} className="flex items-center gap-4 group">
                      <div className="w-12 text-center">
                        <p className="text-[8px] font-black text-slate-400 uppercase">{DAYS[date.getDay()]}</p>
                        <p className="text-sm font-black text-slate-800">{date.getDate()}</p>
                      </div>
                      <div className="flex-1 space-y-1">
                        <div className="flex h-2 rounded-full overflow-hidden bg-slate-100 shadow-inner">
                          <div style={{ width: `${(m.morning / total) * 100}%` }} className="bg-amber-400 h-full" />
                          <div style={{ width: `${(m.evening / total) * 100}%` }} className="bg-indigo-500 h-full" />
                          <div style={{ width: `${(m.night / total) * 100}%` }} className="bg-slate-800 h-full" />
                        </div>
                        <div className="flex justify-between text-[7px] font-black uppercase tracking-widest text-slate-400">
                          <span>M: {m.morning}</span>
                          <span>E: {m.evening}</span>
                          <span>N: {m.night}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ── Manager: Gemini Sentry ── */}
          {isManager && (
            <div className="bg-indigo-900 text-white rounded-3xl p-6 shadow-2xl space-y-4 relative overflow-hidden group">
              <div className="absolute -right-4 -top-4 w-24 h-24 bg-indigo-600 rounded-full blur-3xl opacity-20 group-hover:opacity-40 transition-opacity" />
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-xl shadow-lg shadow-indigo-950">
                  <i className="fa-solid fa-robot" />
                </div>
                <div>
                  <h4 className="text-xs font-black uppercase tracking-widest">Gemini Sentry</h4>
                  <p className="text-[8px] font-bold text-indigo-400 uppercase">Proactive Risk Mitigation</p>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-indigo-100 italic">
                &ldquo;I&rsquo;ve identified 3 potential labor violations in the next week. MICHAEL has worked 6 consecutive shifts, and BARELA has fewer than 2 days off in Week 4.&rdquo;
              </p>
              <button className="w-full py-3 bg-white text-indigo-900 rounded-xl text-[9px] font-black uppercase tracking-widest hover:bg-indigo-50 transition-all shadow-xl shadow-black/20">
                Fix Draft Conflicts
              </button>
            </div>
          )}

          {/* ── Quick Navigation ── */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl p-6 space-y-3">
            <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-4">Quick Actions</h4>
            {[
              { label: 'View Full Schedule', icon: 'fa-table-cells', route: '/schedule', color: 'bg-indigo-100 text-indigo-600' },
              { label: 'Request Time Off', icon: 'fa-calendar-day', route: '/rto', color: 'bg-rose-100 text-rose-600' },
              { label: 'Browse Open Shifts', icon: 'fa-plus-circle', route: '/pickx', color: 'bg-emerald-100 text-emerald-600' },
              { label: 'Exchange Center', icon: 'fa-right-left', route: '/trades', color: 'bg-amber-100 text-amber-600' },
              ...(isSupervisor ? [{ label: 'Governance Settings', icon: 'fa-gears', route: '/settings', color: 'bg-slate-100 text-slate-600' }] : []),
            ].map(q => (
              <button
                key={q.route}
                onClick={() => navigate(q.route)}
                className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors text-left group"
              >
                <div className={`w-8 h-8 ${q.color} rounded-lg flex items-center justify-center text-sm group-hover:scale-110 transition-transform`}>
                  <i className={`fa-solid ${q.icon}`} />
                </div>
                <span className="text-xs font-black text-slate-800 uppercase tracking-tight">{q.label}</span>
                <i className="fa-solid fa-chevron-right text-slate-300 text-[10px] ml-auto" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Manager: Department Stats Footer ── */}
      {isManager && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
          <StatCard label="Active Roster" val={departmentStats.totalAssigned} icon="fa-users" color="text-indigo-600" bg="bg-indigo-50" />
          <StatCard label="Open Gaps" val={departmentStats.openSlots} icon="fa-triangle-exclamation" color="text-amber-600" bg="bg-amber-50" />
          <StatCard label="Absences (SL/VAC)" val={departmentStats.slVacCount} icon="fa-user-slash" color="text-rose-600" bg="bg-rose-50" />
          <StatCard label="Total Personnel" val={departmentStats.totalEmployees} icon="fa-id-badge" color="text-cyan-600" bg="bg-cyan-50" />
        </div>
      )}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════
   Shared Sub-Components
   ═══════════════════════════════════════════════════════════ */

function StatCard({ label, val, icon, color, bg }: { label: string; val: string | number; icon: string; color: string; bg: string }) {
  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex items-center gap-5 group hover:shadow-xl hover:-translate-y-1 transition-all">
      <div className={`w-14 h-14 rounded-2xl ${bg} ${color} flex items-center justify-center text-2xl shadow-inner group-hover:scale-110 transition-transform`}>
        <i className={`fa-solid ${icon}`} />
      </div>
      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
        <h4 className="text-2xl font-black text-slate-800 tracking-tighter">{val}</h4>
      </div>
    </div>
  );
}

function Section({ icon, iconBg, title, sub, children }: { icon: string; iconBg: string; title: string; sub: string; children: React.ReactNode }) {
  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      <div className={`p-5 ${iconBg} text-white flex items-center gap-4`}>
        <div className="w-10 h-10 bg-white/20 backdrop-blur rounded-xl flex items-center justify-center text-lg shadow-lg">
          <i className={`fa-solid ${icon}`} />
        </div>
        <div>
          <h3 className="text-lg font-black uppercase tracking-tighter">{title}</h3>
          <p className="text-[9px] font-bold text-white/70 uppercase tracking-widest">{sub}</p>
        </div>
      </div>
      {children}
    </div>
  );
}

function EmptyState({ icon, message }: { icon: string; message: string }) {
  return (
    <div className="p-10 text-center">
      <i className={`fa-solid ${icon} text-3xl text-slate-200 mb-3`} />
      <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{message}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const style = status === 'APPROVED'
    ? 'bg-emerald-100 text-emerald-700'
    : status === 'DENIED'
      ? 'bg-rose-100 text-rose-700'
      : 'bg-amber-100 text-amber-700';
  return (
    <span className={`px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-tight ${style}`}>
      {status}
    </span>
  );
}
