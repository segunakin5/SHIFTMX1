import { useState, useMemo } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useMeetings, useCreateMeeting } from '../hooks/useQueries';
import type { MeetingType } from '../../types';

const MEETING_META: Record<MeetingType, { label: string; icon: string; color: string }> = {
  DEPARTMENT: { label: 'Department', icon: 'fa-building', color: 'bg-indigo-100 text-indigo-700' },
  MODALITY: { label: 'Modality', icon: 'fa-microscope', color: 'bg-cyan-100 text-cyan-700' },
  LEADERSHIP: { label: 'Leadership', icon: 'fa-user-tie', color: 'bg-amber-100 text-amber-700' },
  SAFETY: { label: 'Safety', icon: 'fa-shield-halved', color: 'bg-red-100 text-red-700' },
  UNION: { label: 'Union', icon: 'fa-handshake', color: 'bg-purple-100 text-purple-700' },
  QA: { label: 'QA', icon: 'fa-clipboard-check', color: 'bg-teal-100 text-teal-700' },
  EDUCATION: { label: 'Education', icon: 'fa-graduation-cap', color: 'bg-sky-100 text-sky-700' },
  INSERVICE: { label: 'In-Service', icon: 'fa-chalkboard-user', color: 'bg-emerald-100 text-emerald-700' },
  HUDDLE: { label: 'Huddle', icon: 'fa-users', color: 'bg-slate-100 text-slate-700' },
  OTHER: { label: 'Other', icon: 'fa-calendar-check', color: 'bg-slate-100 text-slate-500' },
};

export default function MeetingsPage() {
  const { currentUser, isSupervisor, getEmp } = useAppContext();
  const { data: meetings = [] } = useMeetings();
  const createMeeting = useCreateMeeting();

  const [showForm, setShowForm] = useState(false);
  const [typeFilter, setTypeFilter] = useState<MeetingType | ''>('');
  const [form, setForm] = useState({
    title: '', type: 'DEPARTMENT' as MeetingType, datetime: '', durationMinutes: 60,
    location: '', agenda: '', isMandatory: false,
  });

  const filtered = useMemo(() => {
    let list = [...meetings];
    if (typeFilter) list = list.filter(m => m.type === typeFilter);
    return list.sort((a, b) => new Date(a.datetime ?? a.scheduledStart).getTime() - new Date(b.datetime ?? b.scheduledStart).getTime());
  }, [meetings, typeFilter]);

  const upcoming = filtered.filter(m => new Date(m.datetime ?? m.scheduledStart) >= new Date());
  const past = filtered.filter(m => new Date(m.datetime ?? m.scheduledStart) < new Date());

  const handleCreate = () => {
    if (!form.title || !form.datetime) return;
    // Derive scheduledStart/End from datetime + durationMinutes for DB alignment.
    const start = new Date(form.datetime);
    const end = new Date(start.getTime() + form.durationMinutes * 60_000);
    createMeeting.mutate({
      title: form.title,
      type: form.type,
      scheduledStart: start.toISOString(),
      scheduledEnd: end.toISOString(),
      datetime: form.datetime,
      durationMinutes: form.durationMinutes,
      location: form.location || undefined,
      agenda: form.agenda || undefined,
      isMandatory: form.isMandatory,
      createdBy: currentUser.id,
    }, {
      onSuccess: () => {
        setShowForm(false);
        setForm({ title: '', type: 'DEPARTMENT', datetime: '', durationMinutes: 60, location: '', agenda: '', isMandatory: false });
      },
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div>
          <h3 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">Meetings</h3>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Department meetings, huddles & in-services</p>
        </div>
        {isSupervisor && (
          <button onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-700 transition-all">
            <i className="fa-solid fa-plus mr-1"></i> Schedule Meeting
          </button>
        )}
      </div>

      {/* Type filter pills */}
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setTypeFilter('')}
          className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${!typeFilter ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>
          All
        </button>
        {(Object.keys(MEETING_META) as MeetingType[]).map(t => (
          <button key={t} onClick={() => setTypeFilter(t)}
            className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${typeFilter === t ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'}`}>
            <i className={`fa-solid ${MEETING_META[t].icon} mr-1`}></i> {MEETING_META[t].label}
          </button>
        ))}
      </div>

      {/* Create form */}
      {showForm && (
        <div className="p-5 bg-white rounded-2xl border border-indigo-200 space-y-4">
          <h4 className="text-[10px] font-black text-indigo-600 uppercase tracking-widest">New Meeting</h4>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              placeholder="Meeting title" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <select value={form.type} onChange={e => setForm(f => ({ ...f, type: e.target.value as MeetingType }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold">
              {(Object.keys(MEETING_META) as MeetingType[]).map(t => (
                <option key={t} value={t}>{MEETING_META[t].label}</option>
              ))}
            </select>
            <input type="datetime-local" value={form.datetime} onChange={e => setForm(f => ({ ...f, datetime: e.target.value }))}
              className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input type="number" value={form.durationMinutes} onChange={e => setForm(f => ({ ...f, durationMinutes: +e.target.value }))}
              placeholder="Duration (min)" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <input value={form.location} onChange={e => setForm(f => ({ ...f, location: e.target.value }))}
              placeholder="Location / Room" className="px-3 py-2 border border-slate-200 rounded-lg text-xs font-bold" />
            <label className="flex items-center gap-2 text-xs font-bold text-slate-600">
              <input type="checkbox" checked={form.isMandatory} onChange={e => setForm(f => ({ ...f, isMandatory: e.target.checked }))}
                className="rounded border-slate-300" /> Mandatory Attendance
            </label>
          </div>
          <textarea value={form.agenda} onChange={e => setForm(f => ({ ...f, agenda: e.target.value }))}
            placeholder="Agenda / Notes" rows={3} className="w-full px-3 py-2 border border-slate-200 rounded-lg text-xs" />
          <div className="flex gap-2">
            <button onClick={handleCreate} disabled={createMeeting.isPending || !form.title || !form.datetime}
              className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-[10px] font-black uppercase hover:bg-indigo-700 disabled:opacity-50">Create</button>
            <button onClick={() => setShowForm(false)} className="px-4 py-2 text-slate-400 text-[10px] font-black uppercase">Cancel</button>
          </div>
        </div>
      )}

      {/* Meetings list */}
      {[{ label: 'Upcoming', items: upcoming, emptyIcon: 'fa-calendar-check', emptyMsg: 'No upcoming meetings.' },
        { label: 'Past', items: past, emptyIcon: 'fa-clock-rotate-left', emptyMsg: 'No past meetings on record.' },
      ].map(section => (
        <div key={section.label} className="space-y-3">
          <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{section.label} ({section.items.length})</h4>
          {section.items.length === 0 ? (
            <div className="p-10 text-center bg-white rounded-2xl border border-slate-200">
              <i className={`fa-solid ${section.emptyIcon} text-3xl text-slate-100 mb-3`}></i>
              <p className="text-slate-400 text-sm">{section.emptyMsg}</p>
            </div>
          ) : section.items.map(m => {
            const meta = MEETING_META[m.type];
            const creator = m.createdBy ? getEmp(m.createdBy) : undefined;
            const dt = new Date(m.datetime ?? m.scheduledStart);
            return (
              <div key={m.id} className="p-5 bg-white rounded-2xl border border-slate-200 shadow-sm flex gap-4 items-start hover:shadow-md transition-all">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${meta.color}`}>
                  <i className={`fa-solid ${meta.icon} text-lg`}></i>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1 flex-wrap">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${meta.color}`}>{meta.label}</span>
                    {m.isMandatory && <span className="px-2 py-0.5 bg-red-100 text-red-600 rounded text-[8px] font-black uppercase">Mandatory</span>}
                    <span className="text-sm font-black text-slate-800">{m.title}</span>
                  </div>
                  <p className="text-[10px] text-slate-500 font-bold">
                    {dt.toLocaleDateString()} at {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {m.durationMinutes}min
                    {m.location && <> · <i className="fa-solid fa-location-dot ml-1 mr-0.5"></i>{m.location}</>}
                  </p>
                  {m.agenda && <p className="text-xs text-slate-500 mt-2 line-clamp-2">{m.agenda}</p>}
                  {creator && <p className="text-[9px] text-slate-400 mt-1">Scheduled by {creator.name}</p>}
                </div>
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}
