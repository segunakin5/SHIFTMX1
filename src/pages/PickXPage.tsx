import { useState, useMemo } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useCallouts, useCreateCallout, useOnCallAssignments, useUpdateOnCallStatus } from '../hooks/useQueries';
import { MOCK_CALLOUTS, MOCK_ONCALL } from '../../constants';
import type { CalloutType, OnCallStatus, CoverageKind } from '../../types';

const COVERAGE_META: Record<CoverageKind, { label: string; icon: string; badge: string; border: string; partial: string; reasonBg: string; reasonBorder: string; reasonText: string; hoverIcon: string; hoverBg: string }> = {
  FULL:          { label: 'Full Shift',     icon: 'fa-clock',       badge: 'bg-emerald-100 text-emerald-700', border: 'border-l-emerald-500', partial: 'text-emerald-600', reasonBg: 'bg-emerald-50', reasonBorder: 'border-emerald-100', reasonText: 'text-emerald-700', hoverIcon: 'group-hover:text-emerald-500', hoverBg: 'group-hover:bg-emerald-50' },
  GIVEAWAY:      { label: 'Give-Away',      icon: 'fa-gift',        badge: 'bg-rose-100 text-rose-700',       border: 'border-l-rose-500',    partial: 'text-rose-600',    reasonBg: 'bg-rose-50',    reasonBorder: 'border-rose-100',    reasonText: 'text-rose-700',    hoverIcon: 'group-hover:text-rose-500',    hoverBg: 'group-hover:bg-rose-50' },
  PARTIAL_LATE:  { label: 'Partial (Late)', icon: 'fa-hourglass-half', badge: 'bg-amber-100 text-amber-700',  border: 'border-l-amber-500',   partial: 'text-amber-600',   reasonBg: 'bg-amber-50',   reasonBorder: 'border-amber-100',   reasonText: 'text-amber-700',   hoverIcon: 'group-hover:text-amber-500',   hoverBg: 'group-hover:bg-amber-50' },
  PARTIAL_EARLY: { label: 'Leave Early',    icon: 'fa-person-walking-arrow-right', badge: 'bg-violet-100 text-violet-700', border: 'border-l-violet-500', partial: 'text-violet-600', reasonBg: 'bg-violet-50', reasonBorder: 'border-violet-100', reasonText: 'text-violet-700', hoverIcon: 'group-hover:text-violet-500', hoverBg: 'group-hover:bg-violet-50' },
  EMERGENCY:     { label: 'Emergency',      icon: 'fa-triangle-exclamation', badge: 'bg-red-100 text-red-700 animate-pulse', border: 'border-l-red-500', partial: 'text-red-600', reasonBg: 'bg-red-50', reasonBorder: 'border-red-100', reasonText: 'text-red-700', hoverIcon: 'group-hover:text-red-500', hoverBg: 'group-hover:bg-red-50' },
};

const CALLOUT_LABELS: Record<CalloutType, { label: string; icon: string; color: string }> = {
  CALLOUT: { label: 'Callout', icon: 'fa-phone-slash', color: 'bg-red-100 text-red-700' },
  LATE_ARRIVAL: { label: 'Late Arrival', icon: 'fa-clock', color: 'bg-amber-100 text-amber-700' },
  SICK_CALL: { label: 'Sick Call', icon: 'fa-thermometer', color: 'bg-orange-100 text-orange-700' },
  NO_SHOW: { label: 'No Show', icon: 'fa-user-slash', color: 'bg-red-100 text-red-700' },
  LEFT_EARLY: { label: 'Left Early', icon: 'fa-door-open', color: 'bg-purple-100 text-purple-700' },
};

const ONCALL_COLORS: Record<OnCallStatus, string> = {
  STANDBY: 'bg-blue-100 text-blue-700',
  ACTIVATED: 'bg-amber-100 text-amber-700',
  RELEASED: 'bg-slate-200 text-slate-500',
};

export default function PickXPage() {
  const { freeShifts, shifts, swapConfig, handleInitiatePickShift, handleInitiateGiveAway, currentUser, isSupervisor, employees, getEmp } = useAppContext();
  const { data: calloutsData = [] } = useCallouts();
  const { data: onCallData = [] } = useOnCallAssignments();
  const createCallout = useCreateCallout();
  const updateOnCall = useUpdateOnCallStatus();

  const isDevBypass = import.meta.env.VITE_DEV_BYPASS_AUTH === 'true';
  const callouts = useMemo(
    () => (calloutsData.length > 0 ? calloutsData : isDevBypass ? MOCK_CALLOUTS : []),
    [calloutsData, isDevBypass],
  );
  const onCallAssignments = useMemo(
    () => (onCallData.length > 0 ? onCallData : isDevBypass ? MOCK_ONCALL : []),
    [onCallData, isDevBypass],
  );

  const [tab, setTab] = useState<'available' | 'giveaway' | 'callouts' | 'oncall'>('available');
  const [coverageFilter, setCoverageFilter] = useState<'ALL' | CoverageKind>('ALL');
  const [showCalloutForm, setShowCalloutForm] = useState(false);
  const [calloutForm, setCalloutForm] = useState({ employeeId: '', type: 'SICK_CALL' as CalloutType, date: new Date().toISOString().split('T')[0], notes: '' });

  const availableShifts = freeShifts.filter(s => !s.claimedBy && (coverageFilter === 'ALL' || (s.coverageKind ?? 'FULL') === coverageFilter));
  const myPendingClaims = freeShifts.filter(s => s.claimedBy === currentUser.id);

  // Include both already-released giveaways (in freeShifts) and still-pending
  // giveaways that remain owned by the requester until a supervisor approves.
  const giveAwayShifts = useMemo(() => {
    const byId = new Map<string, typeof freeShifts[number]>();
    freeShifts.forEach(s => {
      if (!s.claimedBy && (s.coverageKind === 'GIVEAWAY' || !!s.giveAwayBy)) byId.set(s.id, s);
    });
    shifts.forEach(s => {
      if (!s.claimedBy && (s.coverageKind === 'GIVEAWAY' || !!s.giveAwayBy)) byId.set(s.id, s);
    });
    return Array.from(byId.values());
  }, [freeShifts, shifts]);
  const myGiveAways = useMemo(
    () => giveAwayShifts.filter(s => s.giveAwayBy === currentUser.id || s.employeeId === currentUser.id),
    [giveAwayShifts, currentUser.id],
  );
  const otherGiveAways = useMemo(
    () => giveAwayShifts.filter(s => s.giveAwayBy !== currentUser.id && s.employeeId !== currentUser.id),
    [giveAwayShifts, currentUser.id],
  );

  // Shifts the current user could still give away (their own, upcoming, not yet a giveaway / PTO).
  const myGiftableShifts = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return shifts
      .filter(s =>
        s.employeeId === currentUser.id &&
        s.date >= today &&
        !s.status &&
        s.coverageKind !== 'GIVEAWAY' &&
        !s.giveAwayBy,
      )
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [shifts, currentUser.id]);

  const coverageCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: 0, FULL: 0, GIVEAWAY: 0, PARTIAL_LATE: 0, PARTIAL_EARLY: 0, EMERGENCY: 0 };
    freeShifts.filter(s => !s.claimedBy).forEach(s => {
      const k = s.coverageKind ?? 'FULL';
      counts.ALL++;
      counts[k] = (counts[k] || 0) + 1;
    });
    return counts;
  }, [freeShifts]);

  const todayStr = new Date().toISOString().split('T')[0];
  const todayCallouts = useMemo(() => callouts.filter(c => c.date === todayStr), [callouts, todayStr]);
  const activeOnCall = useMemo(() => onCallAssignments.filter(oc => oc.status !== 'RELEASED'), [onCallAssignments]);

  const handleSubmitCallout = () => {
    if (!calloutForm.employeeId) return;
    createCallout.mutate({
      employeeId: calloutForm.employeeId,
      type: calloutForm.type,
      date: calloutForm.date,
      reportedBy: currentUser.id,
      notes: calloutForm.notes || undefined,
    }, {
      onSuccess: () => { setShowCalloutForm(false); setCalloutForm({ employeeId: '', type: 'SICK_CALL', date: todayStr, notes: '' }); },
    });
  };

  const tabs = [
    { id: 'available' as const, label: 'Available Shifts', count: availableShifts.length, icon: 'fa-plus-circle', color: 'bg-emerald-600' },
    { id: 'giveaway' as const, label: 'Give-Away', count: giveAwayShifts.length, icon: 'fa-gift', color: 'bg-rose-600' },
    { id: 'callouts' as const, label: 'Callouts', count: todayCallouts.length, icon: 'fa-phone-slash', color: 'bg-red-600' },
    { id: 'oncall' as const, label: 'On-Call', count: activeOnCall.length, icon: 'fa-tower-broadcast', color: 'bg-blue-600' },
  ];

  const renderShiftCard = (shift: typeof freeShifts[number]) => {
    const kind: CoverageKind = shift.coverageKind ?? 'FULL';
    const meta = COVERAGE_META[kind];
    const isPending = shift.approvalStatus === 'PENDING';
    const originalOwner = shift.giveAwayBy ? getEmp(shift.giveAwayBy) : null;
    const partialWindow = (kind === 'PARTIAL_LATE' || kind === 'PARTIAL_EARLY') && shift.partialStartTime && shift.partialEndTime
      ? `${shift.partialStartTime} – ${shift.partialEndTime}` : null;
    const isMine = shift.giveAwayBy === currentUser.id;
    return (
      <div key={shift.id} className={`bg-white p-6 rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all border-l-4 ${meta.border} group`}>
        <div className="flex justify-between items-start mb-3">
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`px-2 py-0.5 text-[8px] font-black rounded uppercase tracking-tighter flex items-center gap-1 ${meta.badge}`}>
                <i className={`fa-solid ${meta.icon}`}></i> {meta.label}
              </span>
              {isPending && <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[8px] font-black rounded uppercase tracking-tighter">Pending Approval</span>}
              <span className="text-[10px] font-black text-slate-400 uppercase">{shift.location}</span>
            </div>
            <p className="text-lg font-black text-slate-800 tracking-tight">{shift.date}</p>
            <p className="text-sm font-bold text-slate-500">
              {partialWindow ? (
                <><span className="text-slate-300 line-through mr-1">{shift.displayTime}</span><span className={meta.partial}>{partialWindow}</span></>
              ) : shift.displayTime}
              <span className="opacity-30 mx-1">|</span> {shift.code}
            </p>
            {shift.giveAwayReason && (
              <div className={`mt-2 p-2 ${meta.reasonBg} border ${meta.reasonBorder} rounded-lg`}>
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-0.5">
                  {originalOwner ? `${originalOwner.name} · Reason` : 'Reason'}
                </p>
                <p className={`text-xs font-semibold ${meta.reasonText}`}>{shift.giveAwayReason}</p>
              </div>
            )}
          </div>
          <div className={`w-12 h-12 bg-slate-50 rounded-xl flex items-center justify-center text-slate-300 ${meta.hoverIcon} ${meta.hoverBg} transition-colors shrink-0 ml-2`}>
            <i className={`fa-solid ${meta.icon} text-2xl`}></i>
          </div>
        </div>
        <button onClick={() => handleInitiatePickShift(shift.id)} disabled={isPending || isMine}
          className={`w-full py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-slate-900/10 active:scale-95 ${(isPending || isMine) ? 'bg-slate-200 text-slate-400 cursor-not-allowed' : 'bg-slate-900 text-white hover:bg-emerald-600'}`}>
          {isMine ? 'Your Give-Away' : isPending ? 'Awaiting Supervisor' : partialWindow ? `Claim ${partialWindow}` : 'Claim Shift'}
        </button>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">PickX Command</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Available shifts, callouts, emergency coverage & on-call</p>
        </div>
      </div>

      <div className="flex gap-2">
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${tab === t.id ? `${t.color} text-white shadow-lg` : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
            <i className={`fa-solid ${t.icon}`}></i> {t.label}
            <span className={`px-1.5 py-0.5 rounded-full text-[8px] ${tab === t.id ? 'bg-white/20' : 'bg-slate-200'}`}>{t.count}</span>
          </button>
        ))}
      </div>

      {tab === 'available' && (
        <div className="space-y-6">
          {myPendingClaims.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-[10px] font-black text-amber-600 uppercase tracking-widest flex items-center gap-2">
                <i className="fa-solid fa-clock"></i> Your Pending Claims ({myPendingClaims.length})
              </h4>
              {myPendingClaims.map(shift => (
                <div key={shift.id} className="bg-amber-50 p-4 rounded-2xl border border-amber-200 flex items-center justify-between">
                  <div className="space-y-1">
                    <p className="text-sm font-black text-amber-800 tracking-tight">{shift.date}</p>
                    <p className="text-[10px] font-bold text-amber-600">{shift.displayTime} <span className="opacity-30 mx-1">|</span> {shift.code} <span className="opacity-30 mx-1">|</span> {shift.location}</p>
                  </div>
                  <span className="px-3 py-1 bg-amber-200 text-amber-700 text-[8px] font-black rounded-full uppercase tracking-tighter">Awaiting Approval</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {(['ALL','FULL','GIVEAWAY','PARTIAL_LATE','PARTIAL_EARLY','EMERGENCY'] as const).map(k => {
              const meta = k === 'ALL' ? { label: 'All', icon: 'fa-layer-group', badge: 'bg-slate-900 text-white' } : COVERAGE_META[k];
              const active = coverageFilter === k;
              const count = coverageCounts[k] ?? 0;
              if (k !== 'ALL' && count === 0) return null;
              return (
                <button key={k} onClick={() => setCoverageFilter(k)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all border ${active ? (k === 'ALL' ? 'bg-slate-900 text-white border-slate-900' : `${meta.badge} border-current shadow-sm`) : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
                  <i className={`fa-solid ${meta.icon}`}></i>
                  {meta.label}
                  <span className={`px-1.5 py-0.5 rounded-full text-[8px] ${active ? 'bg-white/20' : 'bg-slate-100'}`}>{count}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {availableShifts.length === 0 ? (
              <div className="md:col-span-2 p-20 text-center bg-white rounded-2xl border border-slate-200 shadow-sm">
                <i className="fa-solid fa-ghost text-4xl text-slate-100 mb-4"></i>
                <p className="text-slate-400 text-sm font-medium">No open shifts currently available for pickup.</p>
              </div>
            ) : availableShifts.map(renderShiftCard)}
          </div>
        </div>
      )}

      {tab === 'giveaway' && (
        <div className="space-y-6">
          {/* My Schedule — gift from here */}
          {swapConfig.allowGiveAways && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest flex items-center gap-2">
                  <i className="fa-solid fa-calendar-user"></i> My Schedule — Gift a Shift ({myGiftableShifts.length})
                </h4>
                {swapConfig.giveAwayApprovalRequired && (
                  <span className="text-[9px] font-black text-amber-600 uppercase tracking-widest">
                    <i className="fa-solid fa-shield-halved mr-1"></i> Supervisor approval required
                  </span>
                )}
              </div>
              {myGiftableShifts.length === 0 ? (
                <div className="p-10 text-center bg-white rounded-2xl border border-dashed border-slate-200">
                  <i className="fa-solid fa-calendar-check text-3xl text-slate-100 mb-3"></i>
                  <p className="text-slate-400 text-xs font-medium">No upcoming shifts available to give away.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {myGiftableShifts.slice(0, 12).map(s => (
                    <button
                      key={s.id}
                      onClick={() => handleInitiateGiveAway(s.id)}
                      className="group text-left bg-white p-4 rounded-2xl border border-slate-200 shadow-sm hover:border-rose-300 hover:shadow-lg transition-all active:scale-[.98]"
                    >
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <div className="min-w-0">
                          <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{new Date(s.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</p>
                          <p className="text-sm font-black text-slate-800 tracking-tight truncate">{s.displayTime || s.type}</p>
                          <p className="text-[10px] font-bold text-slate-500 truncate">{s.code || '—'} · {s.location}</p>
                        </div>
                        <div className="w-9 h-9 bg-slate-50 text-slate-300 group-hover:bg-rose-50 group-hover:text-rose-500 rounded-lg flex items-center justify-center transition-colors shrink-0">
                          <i className="fa-solid fa-gift"></i>
                        </div>
                      </div>
                      <span className="inline-flex items-center gap-1 text-[9px] font-black text-rose-600 uppercase tracking-widest group-hover:text-rose-700">
                        Give Away <i className="fa-solid fa-arrow-right text-[8px]"></i>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {myGiveAways.length > 0 && (
            <div className="space-y-3">
              <h4 className="text-[10px] font-black text-rose-600 uppercase tracking-widest flex items-center gap-2">
                <i className="fa-solid fa-gift"></i> Your Give-Aways ({myGiveAways.length})
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myGiveAways.map(renderShiftCard)}
              </div>
            </div>
          )}

          <div className="space-y-3">
            <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest flex items-center gap-2">
              <i className="fa-solid fa-hand-holding-heart"></i> Available Give-Aways ({otherGiveAways.length})
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {otherGiveAways.length === 0 ? (
                <div className="md:col-span-2 p-20 text-center bg-white rounded-2xl border border-slate-200 shadow-sm">
                  <i className="fa-solid fa-gift text-4xl text-slate-100 mb-4"></i>
                  <p className="text-slate-400 text-sm font-medium">No give-away shifts posted. Right-click one of your own shifts on the Schedule to give it away.</p>
                </div>
              ) : otherGiveAways.map(renderShiftCard)}
            </div>
          </div>
        </div>
      )}

      {tab === 'callouts' && (
        <div className="space-y-4">
          {isSupervisor && (
            <div className="flex justify-end">
              <button onClick={() => setShowCalloutForm(!showCalloutForm)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-red-700 transition-all">
                <i className="fa-solid fa-plus mr-1"></i> Log Callout
              </button>
            </div>
          )}

          {showCalloutForm && (
            <div className="p-5 bg-white rounded-2xl border border-red-200 space-y-4">
              <h4 className="text-[10px] font-black text-red-600 uppercase tracking-widest">New Callout</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <select value={calloutForm.employeeId} onChange={e => setCalloutForm(f => ({ ...f, employeeId: e.target.value }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
                  <option value="">Select Employee</option>
                  {employees.map(emp => <option key={emp.id} value={emp.id}>{emp.name}</option>)}
                </select>
                <select value={calloutForm.type} onChange={e => setCalloutForm(f => ({ ...f, type: e.target.value as CalloutType }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
                  {(Object.keys(CALLOUT_LABELS) as CalloutType[]).map(t => (
                    <option key={t} value={t}>{CALLOUT_LABELS[t].label}</option>
                  ))}
                </select>
                <input type="date" value={calloutForm.date} onChange={e => setCalloutForm(f => ({ ...f, date: e.target.value }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
              </div>
              <textarea value={calloutForm.notes} onChange={e => setCalloutForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Notes (optional)" rows={2} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs" />
              <div className="flex gap-2">
                <button onClick={handleSubmitCallout} disabled={createCallout.isPending || !calloutForm.employeeId}
                  className="px-4 py-2 bg-red-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-red-700 disabled:opacity-50">Submit</button>
                <button onClick={() => setShowCalloutForm(false)} className="px-4 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
              </div>
            </div>
          )}

          {callouts.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-circle-check text-4xl text-emerald-100 mb-4"></i>
              <p className="text-slate-400 text-sm font-medium">No callouts recorded.</p>
            </div>
          ) : callouts.slice(0, 30).map(c => {
            const emp = getEmp(c.employeeId);
            const reporter = c.reportedBy ? getEmp(c.reportedBy) : undefined;
            const info = CALLOUT_LABELS[c.type];
            return (
              <div key={c.id} className="p-4 bg-white rounded-2xl border border-slate-200 shadow-sm flex gap-4 items-center">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${info.color}`}>
                  <i className={`fa-solid ${info.icon}`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${info.color}`}>{info.label}</span>
                    <span className="text-[10px] font-black text-slate-800">{emp?.name || c.employeeId}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-bold">{c.date} {reporter ? `· Reported by ${reporter.name}` : ''}</p>
                  {c.notes && <p className="text-xs text-slate-500 mt-1">{c.notes}</p>}
                  {c.coveredBy && <p className="text-[10px] text-emerald-600 font-bold mt-1"><i className="fa-solid fa-user-check mr-1"></i>Covered by {getEmp(c.coveredBy)?.name || c.coveredBy}</p>}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'oncall' && (
        <div className="space-y-4">
          {onCallAssignments.length === 0 ? (
            <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
              <i className="fa-solid fa-tower-broadcast text-4xl text-slate-100 mb-4"></i>
              <p className="text-slate-400 text-sm font-medium">No on-call assignments.</p>
            </div>
          ) : onCallAssignments.map(oc => {
            const emp = getEmp(oc.employeeId);
            return (
              <div key={oc.id} className={`p-5 bg-white rounded-2xl border shadow-sm flex gap-4 items-center ${oc.status === 'ACTIVATED' ? 'border-l-4 border-l-amber-400' : ''}`}>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${ONCALL_COLORS[oc.status]}`}>
                  <i className={`fa-solid ${oc.status === 'ACTIVATED' ? 'fa-phone-volume' : oc.status === 'STANDBY' ? 'fa-tower-broadcast' : 'fa-circle-check'} text-lg`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${ONCALL_COLORS[oc.status]}`}>{oc.status}</span>
                    <span className="text-sm font-black text-slate-800">{emp?.name || oc.employeeId}</span>
                    {oc.modality && <span className="text-[9px] text-slate-400 font-bold">{oc.modality}</span>}
                  </div>
                  <p className="text-[10px] text-slate-500 font-bold">
                    {new Date(oc.startDatetime).toLocaleString()} → {new Date(oc.endDatetime).toLocaleString()}
                  </p>
                  {oc.notes && <p className="text-xs text-slate-500 mt-1">{oc.notes}</p>}
                </div>
                {isSupervisor && oc.status === 'STANDBY' && (
                  <button onClick={() => updateOnCall.mutate({ id: oc.id, status: 'ACTIVATED' })}
                    className="px-3 py-2 bg-amber-500 text-white rounded-lg text-[9px] font-black uppercase hover:bg-amber-600">Activate</button>
                )}
                {isSupervisor && oc.status === 'ACTIVATED' && (
                  <button onClick={() => updateOnCall.mutate({ id: oc.id, status: 'RELEASED' })}
                    className="px-3 py-2 bg-slate-200 text-slate-600 rounded-lg text-[9px] font-black uppercase hover:bg-slate-300">Release</button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
