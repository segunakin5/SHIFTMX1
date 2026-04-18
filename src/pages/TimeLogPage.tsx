/**
 * Time Log Page
 *
 * Coordinates lunches/breaks and captures edge-case time events that
 * would otherwise live on paper: missed lunches, missed punches, and
 * post-hoc time corrections. Does NOT replace UKG/Kronos — exports a
 * CSV for timekeepers to reconcile.
 *
 * Three sections:
 *   1. Coordination — scheduled breaks for a given date (timeline)
 *   2. Out Now       — who is currently on lunch/break
 *   3. Exceptions    — pending/acknowledged time log entries, + log form
 */
import { useState, useMemo } from 'react';
import { useAppContext } from '../contexts/AppContext';
import {
  useBreakSchedules, useCreateBreakSchedule,
  useTimeLog, useCreateTimeLogEntry, useAcknowledgeTimeLogEntry, useMarkTimeLogExported,
} from '../hooks/useQueries';
import type { TimeLogEntry, TimeLogKind, TimeLogStatus } from '../../types';

type TabId = 'coordination' | 'outnow' | 'exceptions';

const KIND_META: Record<TimeLogKind, { label: string; icon: string; color: string }> = {
  MISSED_LUNCH:     { label: 'Missed Lunch',      icon: 'fa-utensils',          color: 'bg-orange-100 text-orange-700 border-l-orange-400' },
  MISSED_BREAK:     { label: 'Missed Break',      icon: 'fa-mug-hot',           color: 'bg-sky-100 text-sky-700 border-l-sky-400' },
  MISSED_PUNCH_IN:  { label: 'Missed Punch-In',   icon: 'fa-arrow-right-to-bracket', color: 'bg-emerald-100 text-emerald-700 border-l-emerald-400' },
  MISSED_PUNCH_OUT: { label: 'Missed Punch-Out',  icon: 'fa-arrow-right-from-bracket', color: 'bg-rose-100 text-rose-700 border-l-rose-400' },
  TIME_CORRECTION:  { label: 'Time Correction',   icon: 'fa-clock-rotate-left', color: 'bg-violet-100 text-violet-700 border-l-violet-400' },
};

const STATUS_BADGE: Record<TimeLogStatus, string> = {
  PENDING:      'bg-amber-100 text-amber-700',
  ACKNOWLEDGED: 'bg-emerald-100 text-emerald-700',
  EXPORTED:     'bg-slate-200 text-slate-600',
};

const COMMON_REASONS = [
  'Patient care',
  'Covering callout',
  'Emergency / STAT',
  'Forgot to clock',
  'Clock malfunction',
  'Back-to-back cases',
  'Other',
];

const BREAK_COLORS: Record<string, string> = {
  LUNCH:  'bg-orange-100 text-orange-700 border-l-orange-400',
  BREAK:  'bg-sky-100 text-sky-700 border-l-sky-400',
  RELIEF: 'bg-violet-100 text-violet-700 border-l-violet-400',
};

export default function TimeLogPage() {
  const { currentUser, isSupervisor, employees, getEmp } = useAppContext();
  const [tab, setTab] = useState<TabId>('exceptions');
  const [dateFilter, setDateFilter] = useState(new Date().toISOString().split('T')[0]);

  /* ── Coordination (break schedules) ─────────────────────── */
  const { data: breaks = [] } = useBreakSchedules(dateFilter);
  const createBreak = useCreateBreakSchedule();
  const [showBreakForm, setShowBreakForm] = useState(false);
  const [breakForm, setBreakForm] = useState({
    employeeId: '', date: dateFilter, startTime: '12:00',
    durationMinutes: 30, breakType: 'LUNCH' as 'LUNCH' | 'BREAK' | 'RELIEF',
  });

  const breaksForDate = useMemo(
    () => breaks.filter(b => b.date === dateFilter).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [breaks, dateFilter],
  );

  const breakSlots = useMemo(() => {
    const map = new Map<string, typeof breaksForDate>();
    breaksForDate.forEach(b => {
      if (!map.has(b.startTime)) map.set(b.startTime, []);
      map.get(b.startTime)!.push(b);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [breaksForDate]);

  const handleCreateBreak = () => {
    if (!breakForm.employeeId) return;
    const [sh, sm] = breakForm.startTime.split(':').map(Number);
    const total = sh * 60 + sm + breakForm.durationMinutes;
    const eh = String(Math.floor(total / 60) % 24).padStart(2, '0');
    const em = String(total % 60).padStart(2, '0');
    createBreak.mutate({
      employeeId: breakForm.employeeId,
      date: breakForm.date,
      startTime: breakForm.startTime,
      endTime: `${eh}:${em}`,
      durationMinutes: breakForm.durationMinutes,
      breakType: breakForm.breakType,
      assignedBy: isSupervisor ? currentUser.id : undefined,
    }, {
      onSuccess: () => {
        setShowBreakForm(false);
        setBreakForm(f => ({ ...f, employeeId: '' }));
      },
    });
  };

  /* ── Out Now (live) ─────────────────────────────────────── */
  const nowHHMM = useMemo(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  }, []);
  const todayStr = new Date().toISOString().split('T')[0];
  const outNow = useMemo(
    () => breaks.filter(b => b.date === todayStr && b.startTime <= nowHHMM && nowHHMM < b.endTime),
    [breaks, todayStr, nowHHMM],
  );

  /* ── Exceptions (time log) ──────────────────────────────── */
  const fromDate = useMemo(() => {
    const d = new Date(dateFilter + 'T00:00:00');
    d.setDate(d.getDate() - 13);
    return d.toISOString().split('T')[0];
  }, [dateFilter]);

  const { data: timeLog = [] } = useTimeLog({
    employeeId: isSupervisor ? undefined : currentUser.id,
    fromDate,
    toDate: dateFilter,
  });
  const createEntry = useCreateTimeLogEntry();
  const ackEntry = useAcknowledgeTimeLogEntry();
  const markExported = useMarkTimeLogExported();

  const [showLogForm, setShowLogForm] = useState(false);
  const [logForm, setLogForm] = useState({
    employeeId: currentUser.id,
    date: dateFilter,
    kind: 'MISSED_LUNCH' as TimeLogKind,
    actualTime: '',
    reason: COMMON_REASONS[0],
    notes: '',
  });

  const needsActualTime = (k: TimeLogKind) =>
    k === 'MISSED_PUNCH_IN' || k === 'MISSED_PUNCH_OUT' || k === 'TIME_CORRECTION';

  const handleLog = () => {
    if (needsActualTime(logForm.kind) && !logForm.actualTime) return;
    if (!logForm.reason.trim()) return;
    createEntry.mutate({
      employeeId: logForm.employeeId,
      date: logForm.date,
      kind: logForm.kind,
      actualTime: logForm.actualTime || undefined,
      reason: logForm.reason,
      notes: logForm.notes || undefined,
      createdBy: currentUser.id,
    }, {
      onSuccess: () => {
        setShowLogForm(false);
        setLogForm(f => ({ ...f, actualTime: '', notes: '' }));
      },
    });
  };

  const handleAck = (id: string) => {
    if (!isSupervisor) return;
    ackEntry.mutate({ id, acknowledgedBy: currentUser.id });
  };

  /* ── CSV export for UKG handoff ─────────────────────────── */
  const buildCsv = (entries: TimeLogEntry[]): string => {
    const header = ['Employee ID','Employee Name','Date','Kind','Actual Time','Reason','Notes','Status','Acknowledged By','Acknowledged At','Created At'];
    const rows = entries.map(e => {
      const emp = getEmp(e.employeeId);
      const ackBy = e.acknowledgedBy ? (getEmp(e.acknowledgedBy)?.name ?? e.acknowledgedBy) : '';
      return [
        e.employeeId, emp?.name ?? '', e.date, e.kind,
        e.actualTime ?? '', e.reason, e.notes ?? '', e.status,
        ackBy, e.acknowledgedAt ?? '', e.createdAt,
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
    });
    return [header.join(','), ...rows].join('\n');
  };

  const handleExport = () => {
    const exportable = timeLog.filter(e => e.status === 'ACKNOWLEDGED');
    if (exportable.length === 0) return;
    const csv = buildCsv(exportable);
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `timelog-${fromDate}_to_${dateFilter}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    markExported.mutate(exportable.map(e => e.id));
  };

  /* ── Counts ─────────────────────────────────────────────── */
  const pendingCount     = timeLog.filter(e => e.status === 'PENDING').length;
  const acknowledgedCount= timeLog.filter(e => e.status === 'ACKNOWLEDGED').length;
  const exportedCount    = timeLog.filter(e => e.status === 'EXPORTED').length;

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Time Log</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
            Lunch & break coordination · missed lunches · post-hoc time corrections · supplements UKG
          </p>
        </div>
        <input type="date" value={dateFilter} onChange={e => setDateFilter(e.target.value)}
          className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
      </div>

      {/* Tabs */}
      <div className="flex gap-2">
        {([
          { id: 'exceptions',   label: 'Exceptions',   icon: 'fa-triangle-exclamation', count: pendingCount },
          { id: 'coordination', label: 'Coordination', icon: 'fa-calendar-day',         count: breaksForDate.length },
          { id: 'outnow',       label: 'Out Now',      icon: 'fa-person-walking',       count: outNow.length },
        ] as const).map(t => {
          const active = tab === t.id;
          return (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${active ? 'bg-slate-900 text-white shadow-lg' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
              <i className={`fa-solid ${t.icon}`}></i>
              {t.label}
              <span className={`px-1.5 py-0.5 rounded-full text-[8px] ${active ? 'bg-white/20' : 'bg-slate-200'}`}>{t.count}</span>
            </button>
          );
        })}
      </div>

      {/* ────────── EXCEPTIONS ────────── */}
      {tab === 'exceptions' && (
        <div className="space-y-4">
          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-4">
            {[
              { label: 'Pending Review', count: pendingCount,      color: 'bg-amber-50 border-amber-200',   icon: 'fa-clock' },
              { label: 'Acknowledged',   count: acknowledgedCount, color: 'bg-emerald-50 border-emerald-200', icon: 'fa-check' },
              { label: 'Exported to UKG',count: exportedCount,     color: 'bg-slate-50 border-slate-200',    icon: 'fa-file-export' },
            ].map(c => (
              <div key={c.label} className={`p-4 rounded-2xl border ${c.color} flex items-center gap-3`}>
                <div className="w-10 h-10 rounded-xl bg-white flex items-center justify-center text-slate-600">
                  <i className={`fa-solid ${c.icon}`}></i>
                </div>
                <div>
                  <p className="text-lg font-black text-slate-800">{c.count}</p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">{c.label}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
              Showing {fromDate} → {dateFilter}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setShowLogForm(s => !s)}
                className="px-4 py-2 bg-amber-500 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-amber-600 transition-all">
                <i className="fa-solid fa-plus mr-1"></i> Log Entry
              </button>
              {isSupervisor && (
                <button onClick={handleExport}
                  disabled={acknowledgedCount === 0 || markExported.isPending}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-700 disabled:opacity-40 transition-all">
                  <i className="fa-solid fa-file-export mr-1"></i> Export CSV ({acknowledgedCount})
                </button>
              )}
            </div>
          </div>

          {/* Log form */}
          {showLogForm && (
            <div className="p-5 bg-white rounded-2xl border border-amber-200 space-y-4">
              <h4 className="text-[10px] font-black text-amber-600 uppercase tracking-widest">Log Time Event</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {isSupervisor ? (
                  <select value={logForm.employeeId} onChange={e => setLogForm(f => ({ ...f, employeeId: e.target.value }))}
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
                    {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                  </select>
                ) : (
                  <div className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-slate-50 text-slate-500">
                    {currentUser.name}
                  </div>
                )}
                <input type="date" value={logForm.date} onChange={e => setLogForm(f => ({ ...f, date: e.target.value }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
                <select value={logForm.kind} onChange={e => setLogForm(f => ({ ...f, kind: e.target.value as TimeLogKind }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
                  {(Object.keys(KIND_META) as TimeLogKind[]).map(k => (
                    <option key={k} value={k}>{KIND_META[k].label}</option>
                  ))}
                </select>
                {needsActualTime(logForm.kind) && (
                  <input type="time" value={logForm.actualTime} onChange={e => setLogForm(f => ({ ...f, actualTime: e.target.value }))}
                    placeholder="Actual time"
                    className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
                )}
                <select value={logForm.reason} onChange={e => setLogForm(f => ({ ...f, reason: e.target.value }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold md:col-span-2">
                  {COMMON_REASONS.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
                <textarea value={logForm.notes} onChange={e => setLogForm(f => ({ ...f, notes: e.target.value }))}
                  placeholder="Additional notes (optional)"
                  rows={2}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold md:col-span-3" />
              </div>
              <div className="flex gap-2 justify-end">
                <button onClick={() => setShowLogForm(false)}
                  className="px-3 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
                <button onClick={handleLog}
                  disabled={createEntry.isPending || (needsActualTime(logForm.kind) && !logForm.actualTime)}
                  className="px-4 py-2 bg-amber-500 text-white rounded-lg text-[10px] font-black uppercase hover:bg-amber-600 disabled:opacity-50">
                  Submit
                </button>
              </div>
            </div>
          )}

          {/* Entries list */}
          {timeLog.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-clipboard-check text-4xl text-slate-100 mb-4"></i>
              <p className="text-slate-400 text-sm font-medium">No time log entries in this range.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {timeLog.map(e => {
                const emp = getEmp(e.employeeId);
                const meta = KIND_META[e.kind];
                return (
                  <div key={e.id} className={`p-4 bg-white rounded-xl border border-l-4 shadow-sm flex items-start gap-3 ${meta.color}`}>
                    <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${meta.color}`}>
                      <i className={`fa-solid ${meta.icon}`}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-black text-slate-800">{emp?.name || e.employeeId}</span>
                        <span className="text-[9px] font-bold text-slate-400 uppercase">· {e.date}</span>
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${meta.color}`}>{meta.label}</span>
                        {e.actualTime && (
                          <span className="px-2 py-0.5 rounded text-[8px] font-black uppercase bg-slate-100 text-slate-600">
                            <i className="fa-solid fa-clock mr-1"></i>{e.actualTime}
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-black uppercase ml-auto ${STATUS_BADGE[e.status]}`}>
                          {e.status}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 font-semibold mt-1">{e.reason}</p>
                      {e.notes && <p className="text-[10px] text-slate-400 font-medium mt-0.5 italic">{e.notes}</p>}
                      {e.acknowledgedBy && (
                        <p className="text-[9px] text-emerald-600 font-bold uppercase mt-1">
                          <i className="fa-solid fa-check mr-1"></i>
                          Acknowledged by {getEmp(e.acknowledgedBy)?.name ?? e.acknowledgedBy}
                        </p>
                      )}
                    </div>
                    {isSupervisor && e.status === 'PENDING' && (
                      <button onClick={() => handleAck(e.id)}
                        disabled={ackEntry.isPending}
                        className="px-3 py-1.5 bg-emerald-500 text-white rounded-lg text-[9px] font-black uppercase hover:bg-emerald-600 disabled:opacity-50 shrink-0">
                        Acknowledge
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* ────────── COORDINATION ────────── */}
      {tab === 'coordination' && (
        <div className="space-y-4">
          {isSupervisor && (
            <div className="flex justify-end">
              <button onClick={() => setShowBreakForm(s => !s)}
                className="px-4 py-2 bg-orange-500 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-orange-600 transition-all">
                <i className="fa-solid fa-plus mr-1"></i> Assign Break
              </button>
            </div>
          )}

          <div className="grid grid-cols-3 gap-4">
            {[
              { type: 'LUNCH',  icon: 'fa-utensils',                    color: 'bg-orange-50 border-orange-200' },
              { type: 'BREAK',  icon: 'fa-mug-hot',                     color: 'bg-sky-50 border-sky-200' },
              { type: 'RELIEF', icon: 'fa-person-walking-arrow-right',  color: 'bg-violet-50 border-violet-200' },
            ].map(({ type, icon, color }) => {
              const count = breaksForDate.filter(b => b.breakType === type).length;
              return (
                <div key={type} className={`p-4 rounded-2xl border ${color} flex items-center gap-3`}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${BREAK_COLORS[type]}`}>
                    <i className={`fa-solid ${icon}`}></i>
                  </div>
                  <div>
                    <p className="text-lg font-black text-slate-800">{count}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase">{type} today</p>
                  </div>
                </div>
              );
            })}
          </div>

          {showBreakForm && (
            <div className="p-5 bg-white rounded-2xl border border-orange-200 space-y-4">
              <h4 className="text-[10px] font-black text-orange-600 uppercase tracking-widest">Assign Break</h4>
              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                <select value={breakForm.employeeId} onChange={e => setBreakForm(f => ({ ...f, employeeId: e.target.value }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
                  <option value="">Select Employee</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                </select>
                <select value={breakForm.breakType} onChange={e => setBreakForm(f => ({ ...f, breakType: e.target.value as 'LUNCH' | 'BREAK' | 'RELIEF' }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
                  <option value="LUNCH">Lunch</option>
                  <option value="BREAK">Break</option>
                  <option value="RELIEF">Relief</option>
                </select>
                <input type="time" value={breakForm.startTime} onChange={e => setBreakForm(f => ({ ...f, startTime: e.target.value }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
                <input type="number" value={breakForm.durationMinutes} min={10} max={60}
                  onChange={e => setBreakForm(f => ({ ...f, durationMinutes: +e.target.value }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
                <div className="flex gap-2">
                  <button onClick={handleCreateBreak} disabled={createBreak.isPending || !breakForm.employeeId}
                    className="flex-1 px-3 py-2 bg-orange-500 text-white rounded-lg text-[10px] font-black uppercase hover:bg-orange-600 disabled:opacity-50">Assign</button>
                  <button onClick={() => setShowBreakForm(false)}
                    className="px-3 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
                </div>
              </div>
            </div>
          )}

          {breakSlots.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-utensils text-4xl text-slate-100 mb-4"></i>
              <p className="text-slate-400 text-sm font-medium">No breaks scheduled for this date.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {breakSlots.map(([time, items]) => (
                <div key={time} className="flex gap-4">
                  <div className="w-20 shrink-0 text-right pt-3">
                    <p className="text-sm font-black text-slate-800">{time}</p>
                  </div>
                  <div className="flex-1 space-y-2">
                    {items.map(b => {
                      const emp = getEmp(b.employeeId);
                      const assigner = b.assignedBy ? getEmp(b.assignedBy) : undefined;
                      return (
                        <div key={b.id} className={`p-4 bg-white rounded-xl border border-l-4 shadow-sm flex items-center gap-3 ${BREAK_COLORS[b.breakType]}`}>
                          {emp?.avatar && <img src={emp.avatar} className="w-8 h-8 rounded-lg" alt="" />}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${BREAK_COLORS[b.breakType]}`}>{b.breakType}</span>
                              <span className="text-xs font-black text-slate-800">{emp?.name || b.employeeId}</span>
                            </div>
                            <p className="text-[9px] text-slate-400 font-bold mt-0.5">
                              {b.durationMinutes ?? ''}{b.durationMinutes ? 'min' : `${b.startTime} – ${b.endTime}`}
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
      )}

      {/* ────────── OUT NOW ────────── */}
      {tab === 'outnow' && (
        <div className="space-y-2">
          <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
            As of {nowHHMM} · {outNow.length} staff currently out
          </p>
          {outNow.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-users text-4xl text-slate-100 mb-4"></i>
              <p className="text-slate-400 text-sm font-medium">Everyone is on the floor right now.</p>
            </div>
          ) : (
            outNow.map(b => {
              const emp = getEmp(b.employeeId);
              return (
                <div key={b.id} className={`p-4 bg-white rounded-xl border border-l-4 shadow-sm flex items-center gap-3 ${BREAK_COLORS[b.breakType]}`}>
                  {emp?.avatar && <img src={emp.avatar} className="w-8 h-8 rounded-lg" alt="" />}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${BREAK_COLORS[b.breakType]}`}>{b.breakType}</span>
                      <span className="text-xs font-black text-slate-800">{emp?.name || b.employeeId}</span>
                    </div>
                    <p className="text-[9px] text-slate-400 font-bold mt-0.5">
                      Back at <span className="text-slate-700">{b.endTime}</span>
                    </p>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
