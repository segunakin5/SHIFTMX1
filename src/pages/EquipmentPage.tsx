import { useState, useMemo } from 'react';
import {
  useEquipment, useServiceRequests, useCreateServiceRequest,
  useStockAlerts, useCreateStockAlert, useAcknowledgeStockAlert, useResolveStockAlert,
  useEquipmentUpdates, useCreateEquipmentUpdate,
  useEquipmentPostPolicy, useUpsertEquipmentPostPolicy,
} from '../hooks/useQueries';
import { useStockAlertsRealtime } from '../hooks/useRealtime';
import { useAppContext } from '../contexts/AppContext';
import type { EquipmentStatus, ServiceRequestPriority, Modality, StockAlertSeverity,
  EquipmentPostMode } from '../../types';
import {
  isStale, findDuplicateAlert, sortStockAlerts,
  SEVERITY_COLORS, SEVERITY_LABELS, STATUS_COLORS as ALERT_STATUS_COLORS,
} from '../services/stockAlertService';

const STATUS_COLORS: Record<EquipmentStatus, string> = {
  OPERATIONAL: 'bg-emerald-100 text-emerald-700',
  DOWN: 'bg-red-100 text-red-700',
  PARTIAL: 'bg-amber-100 text-amber-700',
  MAINTENANCE: 'bg-blue-100 text-blue-700',
  DECOMMISSIONED: 'bg-slate-200 text-slate-500',
};

const PRIORITY_COLORS: Record<ServiceRequestPriority, string> = {
  CRITICAL: 'bg-red-600 text-white',
  HIGH: 'bg-orange-500 text-white',
  MEDIUM: 'bg-amber-400 text-slate-900',
  LOW: 'bg-slate-200 text-slate-600',
};

const STATUS_ICONS: Record<EquipmentStatus, string> = {
  OPERATIONAL: 'fa-circle-check',
  DOWN: 'fa-circle-xmark',
  PARTIAL: 'fa-circle-exclamation',
  MAINTENANCE: 'fa-wrench',
  DECOMMISSIONED: 'fa-ban',
};

const MODALITY_LABELS: Record<Modality, string> = {
  XRAY: 'X-Ray', CT: 'CT', MRI: 'MRI', ULTRASOUND: 'Ultrasound',
  NUC_MED: 'Nuclear Med', CATH_LAB: 'Cath Lab', IR: 'IR',
  MAMMOGRAPHY: 'Mammography', DEXA: 'DEXA', FLUORO: 'Fluoro', GENERAL: 'General',
  TRANSPORTER: 'Transporter',
};

export default function EquipmentPage() {
  const { currentUser, isSupervisor, employees, notifyStockAlertRecipients } = useAppContext();
  const { data: equipment = [], isLoading: eqLoading } = useEquipment();
  const { data: serviceRequests = [], isLoading: srLoading } = useServiceRequests();
  const createSR = useCreateServiceRequest();

  const [tab, setTab] = useState<'board' | 'requests' | 'inventory'>('board');

  /* ─── Status Board (equipment updates) ─── */
  const { data: equipmentUpdates = [] } = useEquipmentUpdates(currentUser.department);
  const createUpdate = useCreateEquipmentUpdate();
  const [showPostUpdate, setShowPostUpdate] = useState(false);
  const [updateForm, setUpdateForm] = useState<{ equipmentRef: string; status: EquipmentStatus; note: string }>({
    equipmentRef: '', status: 'OPERATIONAL', note: '',
  });
  const [postError, setPostError] = useState<string | null>(null);

  /* ─── Service Request composer (policy-gated) ─── */
  const { data: postPolicy } = useEquipmentPostPolicy(currentUser.department);
  const upsertPolicy = useUpsertEquipmentPostPolicy();
  const [showPostSR, setShowPostSR] = useState(false);
  const [showPolicyEditor, setShowPolicyEditor] = useState(false);
  const [srComposer, setSrComposer] = useState({
    equipmentRef: '', referenceNumber: '', title: '', description: '',
    priority: 'MEDIUM' as ServiceRequestPriority,
  });
  const [policyForm, setPolicyForm] = useState<{ mode: EquipmentPostMode; allowlist: string }>({
    mode: 'ALL_STAFF', allowlist: '',
  });

  const canPostServiceRequest = useMemo(() => {
    const mode = postPolicy?.servicePostMode ?? 'ALL_STAFF';
    if (mode === 'ALL_STAFF') return true;
    if (mode === 'MANAGER_ONLY') return isSupervisor;
    // ALLOWLIST
    return isSupervisor || (postPolicy?.servicePostAllowlist ?? []).includes(currentUser.id);
  }, [postPolicy, isSupervisor, currentUser.id]);

  /* ─── Stock Alerts (Supabase-backed) ─── */
  const dept = currentUser.department;
  const { data: rawAlerts = [] } = useStockAlerts(dept);
  const alerts = useMemo(() => sortStockAlerts(rawAlerts), [rawAlerts]);
  const createAlert = useCreateStockAlert();
  const ackAlert = useAcknowledgeStockAlert();
  const resAlert = useResolveStockAlert();

  // Realtime: when any dept member posts/acks/resolves, refresh the list live.
  useStockAlertsRealtime(dept);

  const [showPost, setShowPost] = useState(false);
  const [postForm, setPostForm] = useState<{
    itemName: string; severity: StockAlertSeverity; modality: string; location: string; notes: string;
  }>({ itemName: '', severity: 'LOW', modality: '', location: '', notes: '' });
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [resolveNote, setResolveNote] = useState('');
  const [alertFilter, setAlertFilter] = useState<'ACTIVE' | 'ALL' | 'RESOLVED'>('ACTIVE');
  const [postResult, setPostResult] = useState<{ kind: 'posted' | 'duplicate'; message: string } | null>(null);

  const handlePostAlert = async () => {
    const itemName = postForm.itemName.trim();
    if (!itemName) return;

    // Client-side dedup against live query data — avoids the mutation round-trip.
    const dup = findDuplicateAlert(itemName, dept, alerts);
    if (dup) {
      setPostResult({
        kind: 'duplicate',
        message: `A similar open alert for "${dup.itemName}" was posted recently. No duplicate was created.`,
      });
      setPostForm({ itemName: '', severity: 'LOW', modality: '', location: '', notes: '' });
      setShowPost(false);
      setTimeout(() => setPostResult(null), 5000);
      return;
    }

    try {
      const alert = await createAlert.mutateAsync({
        itemName,
        severity: postForm.severity,
        department: dept,
        modality: postForm.modality ? (postForm.modality as Modality) : undefined,
        location: postForm.location || undefined,
        notes: postForm.notes || undefined,
        postedBy: currentUser.id,
      });
      const notifiedCount = notifyStockAlertRecipients(alert);
      setPostResult({
        kind: 'posted',
        message: `Alert posted · ${notifiedCount} ${notifiedCount === 1 ? 'person' : 'people'} notified.`,
      });
    } catch (err) {
      setPostResult({
        kind: 'duplicate',
        message: `Couldn't post alert: ${err instanceof Error ? err.message : 'unknown error'}`,
      });
    }

    setPostForm({ itemName: '', severity: 'LOW', modality: '', location: '', notes: '' });
    setShowPost(false);
    setTimeout(() => setPostResult(null), 5000);
  };

  const handleAcknowledge = (id: string) => {
    ackAlert.mutate({ id, userId: currentUser.id });
  };

  const handleResolve = (id: string) => {
    resAlert.mutate(
      { id, userId: currentUser.id, resolutionNote: resolveNote || undefined },
      {
        onSettled: () => {
          setResolvingId(null);
          setResolveNote('');
        },
      },
    );
  };

  const visibleAlerts = useMemo(() => {
    if (alertFilter === 'ALL') return alerts;
    if (alertFilter === 'RESOLVED') return alerts.filter(a => a.status === 'RESOLVED');
    return alerts.filter(a => a.status !== 'RESOLVED');
  }, [alerts, alertFilter]);

  const activeAlertCount = useMemo(() => alerts.filter(a => a.status !== 'RESOLVED').length, [alerts]);

  const openRequests = useMemo(() => serviceRequests.filter(sr => sr.status !== 'RESOLVED'), [serviceRequests]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { OPERATIONAL: 0, DOWN: 0, PARTIAL: 0, MAINTENANCE: 0 };
    equipment.forEach(e => { if (counts[e.status] !== undefined) counts[e.status]++; });
    return counts;
  }, [equipment]);

  const handlePostEquipmentUpdate = () => {
    const ref = updateForm.equipmentRef.trim();
    if (!ref) return;
    setPostError(null);
    createUpdate.mutate({
      equipmentRef: ref,
      status: updateForm.status,
      note: updateForm.note.trim() || undefined,
      postedBy: currentUser.id,
      department: currentUser.department,
    }, {
      onSuccess: () => {
        setShowPostUpdate(false);
        setUpdateForm({ equipmentRef: '', status: 'OPERATIONAL', note: '' });
      },
      onError: (err) => setPostError(err instanceof Error ? err.message : 'Failed to post update'),
    });
  };

  const handlePostServiceRequest = () => {
    const ref = srComposer.equipmentRef.trim();
    const title = srComposer.title.trim();
    if (!ref || !title || !canPostServiceRequest) return;
    setPostError(null);
    createSR.mutate({
      reportedBy: currentUser.id,
      equipmentRef: ref,
      referenceNumber: srComposer.referenceNumber.trim() || undefined,
      title,
      description: srComposer.description.trim(),
      priority: srComposer.priority,
      status: 'OPEN',
    }, {
      onSuccess: () => {
        setShowPostSR(false);
        setSrComposer({ equipmentRef: '', referenceNumber: '', title: '', description: '', priority: 'MEDIUM' });
      },
      onError: (err) => setPostError(err instanceof Error ? err.message : 'Failed to post request'),
    });
  };

  const openPolicyEditor = () => {
    setPolicyForm({
      mode: postPolicy?.servicePostMode ?? 'ALL_STAFF',
      allowlist: (postPolicy?.servicePostAllowlist ?? []).join(', '),
    });
    setShowPolicyEditor(true);
  };

  const handleSavePolicy = () => {
    const allowlist = policyForm.allowlist.split(',').map(s => s.trim()).filter(Boolean);
    upsertPolicy.mutate({
      department: currentUser.department,
      mode: policyForm.mode,
      allowlist,
      updatedBy: currentUser.id,
    }, { onSuccess: () => setShowPolicyEditor(false) });
  };

  if (eqLoading || srLoading) {
    return <div className="flex items-center justify-center py-20"><i className="fa-solid fa-spinner fa-spin text-2xl text-slate-300"></i></div>;
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Equipment & Service</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Staff heads-up log · service posts · supply alerts</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setTab('board')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${tab === 'board' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
            Status Board
          </button>
          <button onClick={() => setTab('requests')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${tab === 'requests' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
            Service Requests ({openRequests.length})
          </button>
          <button onClick={() => setTab('inventory')} className={`px-4 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${tab === 'inventory' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
            Stock Alerts{activeAlertCount > 0 ? ` (${activeAlertCount})` : ''}
          </button>
        </div>
      </div>

      {/* Status summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {(['OPERATIONAL', 'DOWN', 'PARTIAL', 'MAINTENANCE'] as EquipmentStatus[]).map(s => (
          <div key={s} className={`p-4 rounded-2xl border ${STATUS_COLORS[s]} border-transparent`}>
            <div className="flex items-center gap-2">
              <i className={`fa-solid ${STATUS_ICONS[s]}`}></i>
              <span className="text-[10px] font-black uppercase tracking-widest">{s.replace('_', ' ')}</span>
            </div>
            <p className="text-3xl font-black mt-1">{statusCounts[s] || 0}</p>
          </div>
        ))}
      </div>

      {postError && (
        <div className="p-3 rounded-xl border bg-red-50 border-red-200 text-red-800 flex items-center gap-3 animate-in fade-in slide-in-from-top-2">
          <i className="fa-solid fa-circle-exclamation"></i>
          <p className="text-[11px] font-bold flex-1">{postError}</p>
          <button onClick={() => setPostError(null)} className="text-[11px] font-black opacity-60 hover:opacity-100">✕</button>
        </div>
      )}

      {tab === 'board' && (
        <>
          {/* Banner */}
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-2xl flex gap-3 items-start">
            <i className="fa-solid fa-triangle-exclamation text-amber-600 text-lg mt-0.5"></i>
            <div className="flex-1">
              <p className="text-xs font-black text-amber-800 uppercase tracking-widest">Staff heads-up log</p>
              <p className="text-[10px] text-amber-700 font-bold mt-1 leading-relaxed">
                This is a quick heads-up board for the team — <strong>not</strong> a biomed or vendor ticketing system.
                Post updates so the next shift knows what's up. For real service, use your dept's ticketing workflow.
              </p>
            </div>
            <button
              onClick={() => setShowPostUpdate(v => !v)}
              className="px-4 py-2 bg-amber-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-amber-700 whitespace-nowrap"
            >
              <i className="fa-solid fa-plus mr-1.5"></i> Post Update
            </button>
          </div>

          {/* Composer */}
          {showPostUpdate && (
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">New Equipment Update</h4>
                <button onClick={() => setShowPostUpdate(false)} className="text-slate-400 text-xs font-black">✕</button>
              </div>
              <input
                value={updateForm.equipmentRef}
                onChange={e => setUpdateForm(f => ({ ...f, equipmentRef: e.target.value }))}
                placeholder="Equipment reference (e.g. CT-2, Room 4 portable, MRI-1)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold"
                autoFocus
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <select
                  value={updateForm.status}
                  onChange={e => setUpdateForm(f => ({ ...f, status: e.target.value as EquipmentStatus }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white"
                >
                  <option value="OPERATIONAL">Operational</option>
                  <option value="PARTIAL">Partial — usable with caveats</option>
                  <option value="DOWN">Down</option>
                  <option value="MAINTENANCE">Maintenance / PM</option>
                  <option value="DECOMMISSIONED">Decommissioned</option>
                </select>
              </div>
              <textarea
                value={updateForm.note}
                onChange={e => setUpdateForm(f => ({ ...f, note: e.target.value }))}
                placeholder="Notes — what's going on, what's next, anything the next shift should know."
                rows={3}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowPostUpdate(false)} className="px-4 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
                <button
                  onClick={handlePostEquipmentUpdate}
                  disabled={!updateForm.equipmentRef.trim() || createUpdate.isPending}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-40"
                >
                  Post Update
                </button>
              </div>
            </div>
          )}

          {/* History feed */}
          <div className="space-y-3">
            {equipmentUpdates.length === 0 ? (
              <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
                <i className="fa-solid fa-clipboard-list text-4xl text-slate-100 mb-4 block"></i>
                <p className="text-slate-400 text-sm font-medium">No updates yet. Be the first to post.</p>
              </div>
            ) : equipmentUpdates.map(u => {
              const poster = employees.find(e => e.id === u.postedBy);
              return (
                <div key={u.id} className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex gap-4 items-start">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${STATUS_COLORS[u.status]}`}>
                    <i className={`fa-solid ${STATUS_ICONS[u.status]} text-sm`}></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${STATUS_COLORS[u.status]}`}>
                        {u.status.replace('_', ' ')}
                      </span>
                    </div>
                    <h4 className="text-sm font-black text-slate-800 tracking-tight">{u.equipmentRef}</h4>
                    {u.note && <p className="text-xs text-slate-600 mt-2 whitespace-pre-wrap">{u.note}</p>}
                    <div className="flex items-center gap-3 mt-3 text-[9px] text-slate-400 font-bold flex-wrap">
                      <span><i className="fa-solid fa-user mr-1"></i>{poster?.name || 'Unknown'}</span>
                      <span><i className="fa-solid fa-clock mr-1"></i>{new Date(u.createdAt).toLocaleString()}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'requests' && (
        <>
          {/* Banner + policy + post button */}
          <div className="p-4 bg-indigo-50 border border-indigo-200 rounded-2xl flex gap-3 items-start flex-wrap">
            <i className="fa-solid fa-clipboard-check text-indigo-600 text-lg mt-0.5"></i>
            <div className="flex-1 min-w-[200px]">
              <p className="text-xs font-black text-indigo-800 uppercase tracking-widest">Service Requests</p>
              <p className="text-[10px] text-indigo-700 font-bold mt-1 leading-relaxed">
                Log a service request with the external ticket reference. Posting policy:{' '}
                <span className="font-black">{postPolicy?.servicePostMode ?? 'ALL_STAFF'}</span>.
              </p>
            </div>
            {isSupervisor && (
              <button
                onClick={openPolicyEditor}
                className="px-3 py-2 bg-white text-indigo-700 border border-indigo-300 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-100"
              >
                <i className="fa-solid fa-sliders mr-1.5"></i> Policy
              </button>
            )}
            <button
              onClick={() => setShowPostSR(v => !v)}
              disabled={!canPostServiceRequest}
              title={canPostServiceRequest ? 'Post a new service request' : 'Your department policy restricts who can post requests.'}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-40 whitespace-nowrap"
            >
              <i className="fa-solid fa-plus mr-1.5"></i> Post Request
            </button>
          </div>

          {/* Policy editor */}
          {showPolicyEditor && isSupervisor && (
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">Posting Policy — {currentUser.department}</h4>
                <button onClick={() => setShowPolicyEditor(false)} className="text-slate-400 text-xs font-black">✕</button>
              </div>
              <select
                value={policyForm.mode}
                onChange={e => setPolicyForm(f => ({ ...f, mode: e.target.value as EquipmentPostMode }))}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white"
              >
                <option value="ALL_STAFF">All Staff — anyone in dept can post</option>
                <option value="MANAGER_ONLY">Manager Only</option>
                <option value="ALLOWLIST">Allowlist — managers + selected employees</option>
              </select>
              {policyForm.mode === 'ALLOWLIST' && (
                <textarea
                  value={policyForm.allowlist}
                  onChange={e => setPolicyForm(f => ({ ...f, allowlist: e.target.value }))}
                  placeholder="Employee IDs, comma-separated (e.g. emp-01, emp-05)"
                  rows={2}
                  className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs font-mono"
                />
              )}
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowPolicyEditor(false)} className="px-4 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
                <button
                  onClick={handleSavePolicy}
                  disabled={upsertPolicy.isPending}
                  className="px-5 py-2 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 disabled:opacity-40"
                >
                  Save
                </button>
              </div>
            </div>
          )}

          {/* Composer */}
          {showPostSR && canPostServiceRequest && (
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">New Service Request</h4>
                <button onClick={() => setShowPostSR(false)} className="text-slate-400 text-xs font-black">✕</button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  value={srComposer.equipmentRef}
                  onChange={e => setSrComposer(f => ({ ...f, equipmentRef: e.target.value }))}
                  placeholder="Equipment reference (e.g. CT-2)"
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold"
                  autoFocus
                />
                <input
                  value={srComposer.referenceNumber}
                  onChange={e => setSrComposer(f => ({ ...f, referenceNumber: e.target.value }))}
                  placeholder="External ticket # (biomed / vendor)"
                  className="px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold"
                />
              </div>
              <input
                value={srComposer.title}
                onChange={e => setSrComposer(f => ({ ...f, title: e.target.value }))}
                placeholder="Issue title"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold"
              />
              <textarea
                value={srComposer.description}
                onChange={e => setSrComposer(f => ({ ...f, description: e.target.value }))}
                placeholder="Describe the issue and any steps already taken."
                rows={3}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={srComposer.priority}
                  onChange={e => setSrComposer(f => ({ ...f, priority: e.target.value as ServiceRequestPriority }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white"
                >
                  <option value="LOW">Low</option>
                  <option value="MEDIUM">Medium</option>
                  <option value="HIGH">High</option>
                  <option value="CRITICAL">Critical</option>
                </select>
                <div className="flex-1"></div>
                <button onClick={() => setShowPostSR(false)} className="px-4 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
                <button
                  onClick={handlePostServiceRequest}
                  disabled={!srComposer.equipmentRef.trim() || !srComposer.title.trim() || createSR.isPending}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-40"
                >
                  Post Request
                </button>
              </div>
            </div>
          )}

          {/* Request feed */}
          <div className="space-y-3">
            {serviceRequests.length === 0 ? (
              <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
                <i className="fa-solid fa-clipboard-check text-4xl text-slate-100 mb-4"></i>
                <p className="text-slate-400 text-sm font-medium">No service requests yet.</p>
              </div>
            ) : serviceRequests.map(sr => {
              const eqName = sr.equipmentRef
                || equipment.find(e => e.id === sr.equipmentId)?.name
                || 'Unknown';
              const reporter = employees.find(e => e.id === sr.reportedBy);
              return (
                <div key={sr.id} className={`p-5 bg-white rounded-2xl border shadow-sm flex gap-4 items-start ${sr.status === 'RESOLVED' ? 'opacity-50' : 'border-l-4 border-l-amber-400'}`}>
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${PRIORITY_COLORS[sr.priority]}`}>
                    <i className="fa-solid fa-triangle-exclamation text-sm"></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${PRIORITY_COLORS[sr.priority]}`}>{sr.priority}</span>
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[8px] font-black uppercase">{sr.status.replace('_', ' ')}</span>
                      {sr.referenceNumber && (
                        <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 rounded text-[8px] font-black uppercase">
                          <i className="fa-solid fa-ticket mr-1"></i>Ref #{sr.referenceNumber}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-black text-slate-800 tracking-tight">{sr.title}</h4>
                    <p className="text-[10px] text-slate-500 font-bold mt-1">{eqName}</p>
                    {sr.description && <p className="text-xs text-slate-500 mt-2 whitespace-pre-wrap">{sr.description}</p>}
                    <div className="flex items-center gap-3 mt-3 text-[9px] text-slate-400 font-bold flex-wrap">
                      <span><i className="fa-solid fa-user mr-1"></i>{reporter?.name || 'Unknown'}</span>
                      <span><i className="fa-solid fa-clock mr-1"></i>{new Date(sr.createdAt).toLocaleString()}</span>
                      {sr.biomedTicket && <span><i className="fa-solid fa-ticket mr-1"></i>Biomed #{sr.biomedTicket}</span>}
                      {sr.vendorRef && <span><i className="fa-solid fa-building mr-1"></i>{sr.vendorRef}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {tab === 'inventory' && (
        <>
          {/* Info banner */}
          <div className="p-4 bg-sky-50 border border-sky-200 rounded-2xl flex gap-3 items-start">
            <i className="fa-solid fa-circle-info text-sky-600 text-lg mt-0.5"></i>
            <div className="flex-1">
              <p className="text-xs font-black text-sky-800 uppercase tracking-widest">Supply Heads-up</p>
              <p className="text-[10px] text-sky-700 font-bold mt-1 leading-relaxed">
                Notice a consumable running low? Post a stock alert — the team and leadership get notified.
                This is a heads-up feed, not a full inventory system.
              </p>
            </div>
            <button
              onClick={() => setShowPost(v => !v)}
              className="px-4 py-2 bg-sky-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-sky-700 whitespace-nowrap"
            >
              <i className="fa-solid fa-plus mr-1.5"></i> Post Alert
            </button>
          </div>

          {/* Post result toast */}
          {postResult && (
            <div className={`p-3 rounded-xl border flex items-center gap-3 animate-in fade-in slide-in-from-top-2 ${
              postResult.kind === 'posted'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-amber-50 border-amber-200 text-amber-800'
            }`}>
              <i className={`fa-solid ${postResult.kind === 'posted' ? 'fa-check-circle' : 'fa-circle-info'}`}></i>
              <p className="text-[11px] font-bold flex-1">{postResult.message}</p>
              <button onClick={() => setPostResult(null)} className="text-[11px] font-black opacity-60 hover:opacity-100">✕</button>
            </div>
          )}

          {/* Composer */}
          {showPost && (
            <div className="p-5 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-black text-slate-800 uppercase tracking-widest">New Stock Alert</h4>
                <button onClick={() => setShowPost(false)} className="text-slate-400 text-xs font-black">✕</button>
              </div>
              <input
                value={postForm.itemName}
                onChange={e => setPostForm(f => ({ ...f, itemName: e.target.value }))}
                placeholder="What's running low? (e.g. Isovue 370 100mL)"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm font-bold"
                autoFocus
              />
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <select
                  value={postForm.severity}
                  onChange={e => setPostForm(f => ({ ...f, severity: e.target.value as StockAlertSeverity }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white"
                >
                  <option value="LOW">Running Low</option>
                  <option value="CRITICAL">Critical</option>
                  <option value="OUT">Out of Stock</option>
                </select>
                <select
                  value={postForm.modality}
                  onChange={e => setPostForm(f => ({ ...f, modality: e.target.value }))}
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold bg-white"
                >
                  <option value="">Any modality</option>
                  {(Object.keys(MODALITY_LABELS) as Modality[]).map(m => (
                    <option key={m} value={m}>{MODALITY_LABELS[m]}</option>
                  ))}
                </select>
                <input
                  value={postForm.location}
                  onChange={e => setPostForm(f => ({ ...f, location: e.target.value }))}
                  placeholder="Location (optional)"
                  className="px-3 py-2 border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <textarea
                value={postForm.notes}
                onChange={e => setPostForm(f => ({ ...f, notes: e.target.value }))}
                placeholder="Notes (optional) — e.g. '~4 bottles left, heavy case list tomorrow'"
                rows={2}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs"
              />
              <div className="flex justify-end gap-2">
                <button onClick={() => setShowPost(false)} className="px-4 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
                <button
                  onClick={handlePostAlert}
                  disabled={!postForm.itemName.trim()}
                  className="px-5 py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 disabled:opacity-40"
                >
                  Post Alert
                </button>
              </div>
            </div>
          )}

          {/* Filter chips */}
          <div className="flex gap-2 items-center">
            {(['ACTIVE', 'ALL', 'RESOLVED'] as const).map(f => (
              <button
                key={f}
                onClick={() => setAlertFilter(f)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${
                  alertFilter === f ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                }`}
              >
                {f === 'ACTIVE' ? `Active (${activeAlertCount})` : f === 'ALL' ? 'All' : 'Resolved'}
              </button>
            ))}
          </div>

          {/* Alert feed */}
          <div className="space-y-3">
            {visibleAlerts.length === 0 ? (
              <div className="p-16 text-center bg-white rounded-2xl border border-slate-200">
                <i className="fa-solid fa-box-open text-4xl text-slate-100 mb-4 block"></i>
                <p className="text-slate-400 text-sm font-medium">
                  {alertFilter === 'ACTIVE' ? 'No active stock alerts. Supplies look good.' : 'No alerts to show.'}
                </p>
              </div>
            ) : visibleAlerts.map(a => {
              const poster = employees.find(e => e.id === a.postedBy);
              const ack = a.acknowledgedBy ? employees.find(e => e.id === a.acknowledgedBy) : null;
              const resolver = a.resolvedBy ? employees.find(e => e.id === a.resolvedBy) : null;
              const postedAgo = new Date(a.postedAt).toLocaleString();
              const isResolved = a.status === 'RESOLVED';
              const stale = isStale(a);
              return (
                <div
                  key={a.id}
                  className={`p-5 bg-white rounded-2xl border shadow-sm flex gap-4 items-start ${
                    isResolved
                      ? 'opacity-60'
                      : stale
                        ? 'border-l-4 border-l-red-500 ring-1 ring-red-200'
                        : a.status === 'OPEN'
                          ? 'border-l-4 border-l-rose-400'
                          : 'border-l-4 border-l-blue-400'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${SEVERITY_COLORS[a.severity]}`}>
                    <i className="fa-solid fa-box text-sm"></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${SEVERITY_COLORS[a.severity]}`}>
                        {SEVERITY_LABELS[a.severity]}
                      </span>
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${ALERT_STATUS_COLORS[a.status]}`}>
                        {a.status}
                      </span>
                      {stale && (
                        <span className="px-2 py-0.5 bg-red-600 text-white rounded text-[8px] font-black uppercase animate-pulse">
                          <i className="fa-solid fa-hourglass-half mr-1"></i>Stale
                        </span>
                      )}
                      {a.modality && (
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-500 rounded text-[8px] font-black uppercase">
                          {MODALITY_LABELS[a.modality]}
                        </span>
                      )}
                    </div>
                    <h4 className="text-sm font-black text-slate-800 tracking-tight">{a.itemName}</h4>
                    {a.location && (
                      <p className="text-[10px] text-slate-500 font-bold mt-0.5">
                        <i className="fa-solid fa-location-dot mr-1"></i>{a.location}
                      </p>
                    )}
                    {a.notes && <p className="text-xs text-slate-600 mt-2">{a.notes}</p>}
                    <div className="flex items-center gap-3 mt-3 text-[9px] text-slate-400 font-bold flex-wrap">
                      <span><i className="fa-solid fa-user mr-1"></i>{poster?.name || 'Unknown'}</span>
                      <span><i className="fa-solid fa-clock mr-1"></i>{postedAgo}</span>
                      {ack && (
                        <span><i className="fa-solid fa-eye mr-1"></i>Ack'd by {ack.name}</span>
                      )}
                      {resolver && (
                        <span><i className="fa-solid fa-check mr-1"></i>Resolved by {resolver.name}</span>
                      )}
                    </div>
                    {a.resolutionNote && (
                      <p className="text-[10px] text-emerald-700 font-bold mt-2 pl-2 border-l-2 border-emerald-300">
                        <i className="fa-solid fa-quote-left mr-1"></i>{a.resolutionNote}
                      </p>
                    )}

                    {/* Inline resolve panel */}
                    {resolvingId === a.id && (
                      <div className="mt-3 p-3 bg-slate-50 rounded-lg border border-slate-200 flex flex-wrap gap-2 items-center">
                        <input
                          value={resolveNote}
                          onChange={e => setResolveNote(e.target.value)}
                          placeholder="Resolution note (optional)"
                          className="flex-1 min-w-[160px] px-3 py-2 border border-slate-200 rounded-lg text-xs"
                          autoFocus
                        />
                        <button
                          onClick={() => handleResolve(a.id)}
                          className="px-4 py-2 bg-emerald-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-emerald-700"
                        >
                          Mark Resolved
                        </button>
                        <button
                          onClick={() => { setResolvingId(null); setResolveNote(''); }}
                          className="px-3 py-2 text-slate-400 text-[10px] font-black uppercase"
                        >
                          Cancel
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Action buttons */}
                  {!isResolved && resolvingId !== a.id && (
                    <div className="flex flex-col gap-1.5 shrink-0">
                      {a.status === 'OPEN' && (
                        <button
                          onClick={() => handleAcknowledge(a.id)}
                          className="px-3 py-1.5 bg-blue-100 text-blue-700 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-blue-200 whitespace-nowrap"
                        >
                          <i className="fa-solid fa-eye mr-1"></i> Acknowledge
                        </button>
                      )}
                      <button
                        onClick={() => { setResolvingId(a.id); setResolveNote(''); }}
                        className="px-3 py-1.5 bg-emerald-100 text-emerald-700 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-emerald-200 whitespace-nowrap"
                      >
                        <i className="fa-solid fa-check mr-1"></i> Resolve
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
