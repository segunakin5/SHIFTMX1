import { useState, useMemo } from 'react';
import { useAppContext } from '../src/contexts/AppContext';
import { detectPhi } from '../src/utils/phi';
import type { BBCategory, BBPriority, BulletinPost, Modality } from '../types';

const ALL_CATEGORIES: { value: BBCategory; label: string; icon: string; staffAllowed: boolean }[] = [
  { value: 'HOSPITAL',     label: 'Hospital (security, infra, transport)', icon: 'fa-hospital',       staffAllowed: false },
  { value: 'SAFETY',       label: 'Safety (patient/staff)',                icon: 'fa-shield-halved',  staffAllowed: false },
  { value: 'SOFTWARE',     label: 'Software / IT (Epic, PACS, RIS)',       icon: 'fa-microchip',      staffAllowed: false },
  { value: 'EQUIPMENT',    label: 'Equipment (scanners, rooms)',           icon: 'fa-x-ray',          staffAllowed: false },
  { value: 'ANNOUNCEMENT', label: 'Announcement',                          icon: 'fa-bullhorn',       staffAllowed: false },
  { value: 'MEETING',      label: 'Meeting',                               icon: 'fa-users',          staffAllowed: false },
  { value: 'OPS',          label: 'Ops / Coverage',                        icon: 'fa-calendar-check', staffAllowed: false },
  { value: 'EDUCATION',    label: 'Education / Training',                  icon: 'fa-graduation-cap', staffAllowed: false },
  { value: 'KUDOS',        label: 'Kudos',                                 icon: 'fa-hands-clapping', staffAllowed: true  },
  { value: 'SOCIAL',       label: 'Social',                                icon: 'fa-cake-candles',   staffAllowed: true  },
];

const ALL_MODALITIES: Modality[] = ['XRAY','CT','MRI','ULTRASOUND','NUC_MED','CATH_LAB','IR','MAMMOGRAPHY','DEXA','FLUORO','GENERAL','TRANSPORTER'];

export default function ComposeBulletinModal() {
  const ctx = useAppContext();
  const { currentUser, publishBulletin, setComposingBulletin, isSupervisor, swapConfig, composingBulletin } = ctx;
  const isStaff = !isSupervisor;

  const availableCategories = useMemo(
    () => ALL_CATEGORIES.filter(c => isSupervisor || c.staffAllowed),
    [isSupervisor]
  );

  const [category, setCategory] = useState<BBCategory>(isStaff ? 'KUDOS' : 'ANNOUNCEMENT');
  const [priority, setPriority] = useState<BBPriority>('NORMAL');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [effectiveAt, setEffectiveAt] = useState('');
  const [expiresAt, setExpiresAt] = useState('');
  const [requiresAck, setRequiresAck] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [modalities, setModalities] = useState<Modality[]>([]);

  // Default ack based on config
  const defaultAck = useMemo(() => {
    const cfg = (swapConfig as unknown as { defaultAckCategories?: BBCategory[] }).defaultAckCategories;
    const list: BBCategory[] = cfg ?? ['SAFETY', 'ANNOUNCEMENT', 'HOSPITAL', 'SOFTWARE'];
    return list.includes(category);
  }, [category, swapConfig]);

  if (!composingBulletin) return null;

  const phiHits = detectPhi(`${title}\n${body}`);
  const titleOk = title.trim().length >= 5;
  const bodyOk = body.trim().length >= 10;
  const canSubmit = titleOk && bodyOk;

  const handleSubmit = () => {
    if (!canSubmit) return;
    const draft: Parameters<typeof publishBulletin>[0] = {
      category,
      title: title.trim(),
      body: body.trim(),
      priority,
      requiresAck: requiresAck || defaultAck,
      allowComments: true,
      allowReactions: true,
      effectiveAt: effectiveAt || undefined,
      expiresAt: expiresAt || undefined,
      pinUntil: pinned ? (expiresAt || new Date(Date.now() + 7 * 86400000).toISOString()) : undefined,
      audience: modalities.length ? { modalities } : undefined,
    };
    publishBulletin(draft);
    setComposingBulletin(false);
  };

  const willQueue = isStaff && !(category === 'KUDOS' || category === 'SOCIAL');

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto"
         onClick={() => setComposingBulletin(false)}>
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200"
           onClick={e => e.stopPropagation()}>
        <div className="bg-slate-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <i className="fa-solid fa-pen-to-square text-amber-400"></i>
            <h3 className="font-black uppercase tracking-widest text-sm">Post to Bulletin Board</h3>
          </div>
          <button onClick={() => setComposingBulletin(false)} className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center">
            <i className="fa-solid fa-xmark"></i>
          </button>
        </div>

        <div className="p-6 space-y-5">
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
            <i className="fa-solid fa-user-pen mr-1.5"></i>Posting as {currentUser.name} · {currentUser.role}
          </p>

          {willQueue && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-semibold">
              <i className="fa-solid fa-circle-info mr-1.5"></i>
              Staff posts in this category will queue for supervisor review before going live.
            </div>
          )}

          {/* Category */}
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Category</label>
            <div className="grid grid-cols-2 gap-2">
              {availableCategories.map(c => (
                <button key={c.value} onClick={() => setCategory(c.value)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-lg text-[10px] font-black uppercase tracking-widest text-left transition-all border ${category === c.value ? 'bg-slate-900 text-white border-slate-900' : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-slate-400'}`}>
                  <i className={`fa-solid ${c.icon}`}></i>
                  <span className="flex-1 truncate">{c.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Title</label>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              maxLength={120}
              placeholder="Short headline — appears on the monitor"
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
            />
            <div className="flex justify-between text-[9px] text-slate-400 font-bold mt-1">
              <span className={titleOk ? 'text-emerald-600' : ''}>Min 5 characters</span>
              <span>{title.length} / 120</span>
            </div>
          </div>

          {/* Body */}
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Details</label>
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              maxLength={2000}
              rows={5}
              placeholder="Details — use **bold** for emphasis. No patient info."
              className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-indigo-500 outline-none resize-none"
            />
            <div className="flex justify-between text-[9px] text-slate-400 font-bold mt-1">
              <span className={bodyOk ? 'text-emerald-600' : ''}>Min 10 characters</span>
              <span>{body.length} / 2000</span>
            </div>
            {phiHits.length > 0 && (
              <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-lg text-[10px] font-bold text-red-700">
                <i className="fa-solid fa-shield-halved mr-1"></i>
                PHI warning: contains {phiHits.join(', ')}. Remove patient identifiers before posting.
              </div>
            )}
          </div>

          {/* Priority + ack + pin */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Priority</label>
              <select
                value={priority}
                onChange={e => setPriority(e.target.value as BBPriority)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none">
                <option value="LOW">Low</option>
                <option value="NORMAL">Normal</option>
                <option value="HIGH">High</option>
                {isSupervisor && <option value="CRITICAL">Critical — Urgent</option>}
              </select>
            </div>
            <div className="flex flex-col gap-2 justify-end">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                <input type="checkbox" checked={requiresAck || defaultAck} onChange={e => setRequiresAck(e.target.checked)}
                  className="w-4 h-4 accent-indigo-600" />
                Require acknowledgment {defaultAck && <span className="text-[9px] text-slate-400">(default for {category})</span>}
              </label>
              {isSupervisor && (
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                  <input type="checkbox" checked={pinned} onChange={e => setPinned(e.target.checked)}
                    className="w-4 h-4 accent-amber-500" />
                  Pin to top
                </label>
              )}
            </div>
          </div>

          {/* Schedule */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Effective (optional)</label>
              <input type="datetime-local" value={effectiveAt} onChange={e => setEffectiveAt(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
            <div>
              <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Expires (optional)</label>
              <input type="datetime-local" value={expiresAt} onChange={e => setExpiresAt(e.target.value)}
                className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500 outline-none" />
            </div>
          </div>

          {/* Audience: modalities */}
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block mb-2">Target modalities (optional — leave empty for whole dept)</label>
            <div className="flex flex-wrap gap-1.5">
              {ALL_MODALITIES.map(m => {
                const on = modalities.includes(m);
                return (
                  <button key={m} type="button"
                    onClick={() => setModalities(prev => on ? prev.filter(x => x !== m) : [...prev, m])}
                    className={`px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border transition-all ${on ? 'bg-slate-900 text-white border-slate-900' : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
                    {m}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3 pt-4 border-t border-slate-100">
            <button onClick={() => setComposingBulletin(false)}
              className="px-4 py-2 text-xs font-black uppercase tracking-widest text-slate-500 hover:text-slate-700">
              Cancel
            </button>
            <button onClick={handleSubmit} disabled={!canSubmit}
              className={`ml-auto px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-slate-900/10 active:scale-95 ${canSubmit ? 'bg-slate-900 text-white hover:bg-indigo-600' : 'bg-slate-200 text-slate-400 cursor-not-allowed'}`}>
              <i className="fa-solid fa-paper-plane mr-1.5"></i>
              {willQueue ? 'Submit for Review' : 'Publish Now'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Re-export type guard so caller can build draft shape
export type { BulletinPost };
