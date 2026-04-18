import { useState, useMemo, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../contexts/AppContext';
import ComposeBulletinModal from '../../components/ComposeBulletinModal';
import type { BulletinPost, BBCategory, BBBoardStatus, BBPriority, BulletinReaction } from '../../types';

/* ── Category visual language (all classes fully-qualified for Tailwind JIT) ── */
const CATEGORY_META: Record<BBCategory, { label: string; icon: string; badge: string; tickerBg: string; ring: string }> = {
  HOSPITAL:     { label: 'HOSPITAL',     icon: 'fa-hospital',         badge: 'bg-red-100 text-red-700',         tickerBg: 'bg-red-600',         ring: 'ring-red-500/40' },
  SAFETY:       { label: 'SAFETY',       icon: 'fa-shield-halved',    badge: 'bg-red-100 text-red-700',         tickerBg: 'bg-red-700',         ring: 'ring-red-600/40' },
  SOFTWARE:     { label: 'SOFTWARE/IT',  icon: 'fa-microchip',        badge: 'bg-cyan-100 text-cyan-700',       tickerBg: 'bg-cyan-700',        ring: 'ring-cyan-500/40' },
  EQUIPMENT:    { label: 'EQUIPMENT',    icon: 'fa-x-ray',            badge: 'bg-amber-100 text-amber-700',     tickerBg: 'bg-amber-600',       ring: 'ring-amber-500/40' },
  ANNOUNCEMENT: { label: 'ANNOUNCE',     icon: 'fa-bullhorn',         badge: 'bg-indigo-100 text-indigo-700',   tickerBg: 'bg-indigo-600',      ring: 'ring-indigo-500/40' },
  MEETING:      { label: 'MEETING',      icon: 'fa-users',            badge: 'bg-purple-100 text-purple-700',   tickerBg: 'bg-purple-600',      ring: 'ring-purple-500/40' },
  OPS:          { label: 'OPS',          icon: 'fa-calendar-check',   badge: 'bg-blue-100 text-blue-700',       tickerBg: 'bg-blue-600',        ring: 'ring-blue-500/40' },
  EDUCATION:    { label: 'EDUCATION',    icon: 'fa-graduation-cap',   badge: 'bg-violet-100 text-violet-700',   tickerBg: 'bg-violet-600',      ring: 'ring-violet-500/40' },
  KUDOS:        { label: 'KUDOS',        icon: 'fa-hands-clapping',   badge: 'bg-emerald-100 text-emerald-700', tickerBg: 'bg-emerald-600',     ring: 'ring-emerald-500/40' },
  SOCIAL:       { label: 'SOCIAL',       icon: 'fa-cake-candles',     badge: 'bg-rose-100 text-rose-700',       tickerBg: 'bg-rose-500',        ring: 'ring-rose-500/40' },
};

const BOARD_STATUS_META: Record<BBBoardStatus, { label: string; cls: string; pulse?: boolean }> = {
  URGENT:    { label: 'URGENT',    cls: 'bg-red-600 text-white',     pulse: true },
  ACTIVE:    { label: 'ACTIVE',    cls: 'bg-amber-400 text-slate-900' },
  SCHEDULED: { label: 'SCHEDULED', cls: 'bg-slate-300 text-slate-800' },
  UPDATED:   { label: 'UPDATED',   cls: 'bg-cyan-400 text-slate-900' },
  CLEARED:   { label: 'CLEARED',   cls: 'bg-emerald-500 text-white' },
};

const PRIORITY_DOT: Record<BBPriority, string> = {
  CRITICAL: 'bg-red-500 animate-pulse shadow-[0_0_8px_rgba(239,68,68,0.8)]',
  HIGH:     'bg-amber-500',
  NORMAL:   'bg-slate-400',
  LOW:      'bg-slate-300',
};

const FILTER_ORDER: ('ALL' | BBCategory)[] = ['ALL', 'HOSPITAL', 'SAFETY', 'SOFTWARE', 'EQUIPMENT', 'MEETING', 'ANNOUNCEMENT', 'OPS', 'EDUCATION', 'KUDOS', 'SOCIAL'];

/* ── Helpers ── */
function relTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  const diffMin = Math.round((d.getTime() - Date.now()) / 60000);
  const abs = Math.abs(diffMin);
  if (abs < 1) return 'now';
  if (abs < 60) return diffMin < 0 ? `${abs}m ago` : `in ${abs}m`;
  const hrs = Math.round(abs / 60);
  if (hrs < 24) return diffMin < 0 ? `${hrs}h ago` : `in ${hrs}h`;
  const days = Math.round(hrs / 24);
  return diffMin < 0 ? `${days}d ago` : `in ${days}d`;
}

function timeClock(iso?: string): string {
  if (!iso) return '—:—';
  const d = new Date(iso);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
}

function deriveBoardStatus(post: BulletinPost): BBBoardStatus {
  if (post.boardStatus) return post.boardStatus;
  if (post.priority === 'CRITICAL') return 'URGENT';
  if (post.expiresAt && new Date(post.expiresAt).getTime() < Date.now()) return 'CLEARED';
  if (post.effectiveAt && new Date(post.effectiveAt).getTime() > Date.now()) return 'SCHEDULED';
  return 'ACTIVE';
}

export default function BulletinPage() {
  const { currentUser, isSupervisor, bulletinPosts, setComposingBulletin, archiveBulletin, pinBulletin, getEmp } = useAppContext();
  const posts = bulletinPosts;

  const [filter, setFilter] = useState<'ALL' | BBCategory>('ALL');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<BulletinPost | null>(null);
  const [boardMode, setBoardMode] = useState<'BOARD' | 'FEED'>('BOARD');
  const [tick, setTick] = useState(0); // forces re-render every 30s so rel-times refresh

  // Keep the selected post in sync with latest context data (for ack/reaction updates)
  useEffect(() => {
    if (!selected) return;
    const latest = posts.find(p => p.id === selected.id);
    if (latest && latest !== selected) setSelected(latest);
  }, [posts, selected]);

  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30_000);
    return () => clearInterval(id);
  }, []);
  void tick;

  /* ── Derived data ── */
  const published = useMemo(() => posts.filter(p => p.status === 'PUBLISHED'), [posts]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { ALL: published.length };
    FILTER_ORDER.forEach(k => { if (k !== 'ALL') c[k] = 0; });
    published.forEach(p => { c[p.category] = (c[p.category] || 0) + 1; });
    return c;
  }, [published]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return published
      .filter(p => filter === 'ALL' || p.category === filter)
      .filter(p => !q || p.title.toLowerCase().includes(q) || p.body.toLowerCase().includes(q))
      .sort((a, b) => {
        // Pinned first
        const aPin = a.pinUntil && new Date(a.pinUntil).getTime() > Date.now() ? 1 : 0;
        const bPin = b.pinUntil && new Date(b.pinUntil).getTime() > Date.now() ? 1 : 0;
        if (aPin !== bPin) return bPin - aPin;
        // Critical priority next
        const pOrder: Record<BBPriority, number> = { CRITICAL: 3, HIGH: 2, NORMAL: 1, LOW: 0 };
        const pa = pOrder[a.priority]; const pb = pOrder[b.priority];
        if (pa !== pb) return pb - pa;
        // Then most recent publish/effective
        const aT = new Date(a.effectiveAt ?? a.publishedAt ?? a.createdAt).getTime();
        const bT = new Date(b.effectiveAt ?? b.publishedAt ?? b.createdAt).getTime();
        return bT - aT;
      });
  }, [published, filter, query]);

  const urgentCount = published.filter(p => deriveBoardStatus(p) === 'URGENT').length;
  const unackedCount = published.filter(p => p.requiresAck && !(p.acks ?? []).some(a => a.userId === currentUser.id)).length;

  const nowClock = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
  const todayStr = new Date().toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });

  /* ── Render ── */
  return (
    <div className="max-w-7xl mx-auto space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">

      {/* ── Airport-monitor header ── */}
      <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-2xl border border-slate-800">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-400 text-slate-900 rounded-xl flex items-center justify-center text-xl shadow-lg">
              <i className="fa-solid fa-bullhorn"></i>
            </div>
            <div>
              <h3 className="text-2xl font-black uppercase tracking-tighter">Departmental Bulletin Board</h3>
              <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Live · {todayStr} · All times local</p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            {urgentCount > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-red-600/20 border border-red-500/50 rounded-lg animate-pulse">
                <i className="fa-solid fa-triangle-exclamation text-red-400"></i>
                <span className="text-[10px] font-black uppercase tracking-widest text-red-200">{urgentCount} Urgent</span>
              </div>
            )}
            {unackedCount > 0 && (
              <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-500/20 border border-amber-500/50 rounded-lg">
                <i className="fa-solid fa-square-check text-amber-300"></i>
                <span className="text-[10px] font-black uppercase tracking-widest text-amber-200">{unackedCount} Need Ack</span>
              </div>
            )}
            <div className="font-mono text-3xl font-black tracking-widest tabular-nums text-amber-400">{nowClock}</div>
          </div>
        </div>

        {/* Ticker: rotating critical/urgent items */}
        {published.filter(p => deriveBoardStatus(p) === 'URGENT' || p.priority === 'CRITICAL').length > 0 && (
          <div className="mt-4 bg-red-600/90 rounded-lg overflow-hidden flex items-center">
            <div className="bg-red-700 px-3 py-2 text-[10px] font-black uppercase tracking-widest flex items-center gap-2 shrink-0">
              <i className="fa-solid fa-tower-broadcast animate-pulse"></i> Alert
            </div>
            <div className="overflow-hidden flex-1">
              <div className="whitespace-nowrap py-2 px-4 text-xs font-bold animate-[marquee_30s_linear_infinite]" style={{ animation: 'marquee 30s linear infinite' }}>
                {published.filter(p => deriveBoardStatus(p) === 'URGENT' || p.priority === 'CRITICAL')
                  .map(p => `◆ ${p.title} — ${relTime(p.effectiveAt ?? p.publishedAt)}`).join('     ')}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── Controls ── */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 space-y-3">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2">
            <button onClick={() => setBoardMode('BOARD')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${boardMode === 'BOARD' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
              <i className="fa-solid fa-display mr-1.5"></i> Monitor
            </button>
            <button onClick={() => setBoardMode('FEED')} className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all ${boardMode === 'FEED' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'}`}>
              <i className="fa-solid fa-list mr-1.5"></i> Feed
            </button>
          </div>
          <div className="flex items-center gap-3 flex-1 min-w-[240px] max-w-lg">
            <div className="relative flex-1">
              <i className="fa-solid fa-magnifying-glass absolute left-3 top-1/2 -translate-y-1/2 text-slate-300 text-xs"></i>
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search bulletin…"
                className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            {isSupervisor && (
              <button onClick={() => setComposingBulletin(true)} className="px-4 py-2 bg-slate-900 text-white rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-indigo-600 transition-all shadow-lg shadow-slate-900/10 active:scale-95">
                <i className="fa-solid fa-plus mr-1.5"></i> Post
              </button>
            )}
            {!isSupervisor && (
              <button onClick={() => setComposingBulletin(true)} className="px-4 py-2 bg-slate-100 text-slate-700 rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all" title="Staff can post Kudos / Social; other categories queue for approval">
                <i className="fa-solid fa-plus mr-1.5"></i> Propose
              </button>
            )}
          </div>
        </div>

        {/* Category filter pills */}
        <div className="flex flex-wrap gap-2">
          {FILTER_ORDER.map(k => {
            const meta = k === 'ALL' ? { label: 'ALL', icon: 'fa-layer-group', badge: 'bg-slate-900 text-white' } : CATEGORY_META[k];
            const active = filter === k;
            const count = counts[k] ?? 0;
            if (k !== 'ALL' && count === 0) return null;
            return (
              <button key={k} onClick={() => setFilter(k)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest transition-all border ${active ? (k === 'ALL' ? 'bg-slate-900 text-white border-slate-900' : `${meta.badge} border-current shadow-sm`) : 'bg-white text-slate-500 border-slate-200 hover:border-slate-400'}`}>
                <i className={`fa-solid ${meta.icon}`}></i>
                {meta.label}
                <span className={`px-1.5 py-0.5 rounded-full text-[8px] ${active ? 'bg-white/20' : 'bg-slate-100'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Airport-monitor board view ── */}
      {boardMode === 'BOARD' && (
        <div className="bg-slate-900 rounded-2xl shadow-2xl border border-slate-800 overflow-hidden">
          {/* Column headers */}
          <div className="grid grid-cols-[80px_130px_1fr_120px_110px_60px] gap-3 px-4 py-2 bg-slate-800 text-[9px] font-black uppercase tracking-widest text-slate-400 border-b border-slate-700">
            <div>When</div>
            <div>Category</div>
            <div>Bulletin</div>
            <div>Scope</div>
            <div>Status</div>
            <div className="text-right">Ack</div>
          </div>
          {visible.length === 0 ? (
            <div className="p-16 text-center text-slate-500">
              <i className="fa-solid fa-satellite-dish text-4xl text-slate-700 mb-3"></i>
              <p className="text-sm font-bold">No bulletins match your filter.</p>
            </div>
          ) : visible.map(p => {
            const meta = CATEGORY_META[p.category];
            const board = deriveBoardStatus(p);
            const boardMeta = BOARD_STATUS_META[board];
            const isPinned = p.pinUntil && new Date(p.pinUntil).getTime() > Date.now();
            const ackedByMe = (p.acks ?? []).some(a => a.userId === currentUser.id);
            const needsAck = p.requiresAck && !ackedByMe;
            const whenStr = p.effectiveAt ? timeClock(p.effectiveAt) : timeClock(p.publishedAt);
            const relStr = relTime(p.effectiveAt ?? p.publishedAt);
            const scopeText = p.audience?.modalities?.join('/') || p.audience?.locations?.join('/') || 'All Dept';
            return (
              <button
                key={p.id}
                onClick={() => setSelected(p)}
                className={`w-full grid grid-cols-[80px_130px_1fr_120px_110px_60px] gap-3 px-4 py-3 items-center text-left border-b border-slate-800 hover:bg-slate-800/60 transition-colors ${board === 'URGENT' ? 'bg-red-900/30' : ''}`}
              >
                {/* When — big tabular clock */}
                <div>
                  <div className="font-mono text-base font-black text-amber-400 tabular-nums leading-none">{whenStr}</div>
                  <div className="text-[9px] text-slate-500 font-bold mt-0.5 uppercase tracking-wider">{relStr}</div>
                </div>
                {/* Category chip */}
                <div>
                  <span className={`inline-flex items-center gap-1.5 px-2 py-1 ${meta.tickerBg} text-white text-[9px] font-black rounded uppercase tracking-widest`}>
                    <i className={`fa-solid ${meta.icon}`}></i>
                    {meta.label}
                  </span>
                </div>
                {/* Title + pin + priority dot */}
                <div className="min-w-0">
                  <div className="flex items-center gap-2 mb-0.5">
                    <span className={`w-2 h-2 rounded-full ${PRIORITY_DOT[p.priority]}`} title={p.priority}></span>
                    {isPinned && <i className="fa-solid fa-thumbtack text-amber-400 text-[10px]"></i>}
                    {p.linkedEntityType === 'MEETING' && <i className="fa-solid fa-link text-purple-400 text-[10px]"></i>}
                    <span className="font-black text-sm text-white truncate">{p.title}</span>
                  </div>
                  <p className="text-[10px] text-slate-400 font-medium line-clamp-1">{p.body.replace(/\*\*/g, '')}</p>
                </div>
                {/* Scope */}
                <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest truncate">{scopeText}</div>
                {/* Status chip */}
                <div>
                  <span className={`px-2 py-1 text-[9px] font-black rounded uppercase tracking-widest ${boardMeta.cls} ${boardMeta.pulse ? 'animate-pulse' : ''}`}>
                    {boardMeta.label}
                  </span>
                </div>
                {/* Ack indicator */}
                <div className="text-right">
                  {p.requiresAck ? (
                    needsAck
                      ? <i className="fa-solid fa-circle-exclamation text-amber-400" title="Acknowledgement required"></i>
                      : <i className="fa-solid fa-circle-check text-emerald-400" title="Acknowledged"></i>
                  ) : (
                    <span className="text-slate-600 text-[10px]">—</span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ── Feed mode (card-oriented, more body visible) ── */}
      {boardMode === 'FEED' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {visible.map(p => {
            const meta = CATEGORY_META[p.category];
            const board = deriveBoardStatus(p);
            const boardMeta = BOARD_STATUS_META[board];
            const ackedByMe = (p.acks ?? []).some(a => a.userId === currentUser.id);
            const author = p.authorId === 'SYSTEM' ? { name: 'System', role: 'SYSTEM' } : getEmp(p.authorId);
            return (
              <button key={p.id} onClick={() => setSelected(p)}
                className={`text-left bg-white p-5 rounded-2xl border border-slate-200 shadow-sm hover:shadow-lg transition-all group ring-1 ${meta.ring}`}>
                <div className="flex items-center gap-2 flex-wrap mb-2">
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 ${meta.badge} text-[9px] font-black rounded uppercase tracking-widest`}>
                    <i className={`fa-solid ${meta.icon}`}></i> {meta.label}
                  </span>
                  <span className={`px-2 py-0.5 text-[9px] font-black rounded uppercase tracking-widest ${boardMeta.cls} ${boardMeta.pulse ? 'animate-pulse' : ''}`}>{boardMeta.label}</span>
                  <span className={`w-2 h-2 rounded-full ${PRIORITY_DOT[p.priority]}`}></span>
                  <span className="text-[9px] text-slate-400 font-bold uppercase ml-auto">{relTime(p.publishedAt)}</span>
                </div>
                <h4 className="text-base font-black text-slate-900 tracking-tight mb-1">{p.title}</h4>
                <p className="text-xs text-slate-500 font-medium line-clamp-2 mb-3">{p.body.replace(/\*\*/g, '')}</p>
                <div className="flex items-center gap-3 text-[10px] text-slate-400 font-bold">
                  <span><i className="fa-solid fa-user-pen mr-1"></i>{author?.name ?? 'Unknown'}</span>
                  {p.requiresAck && (
                    <span className={ackedByMe ? 'text-emerald-600' : 'text-amber-600'}>
                      <i className={`fa-solid ${ackedByMe ? 'fa-circle-check' : 'fa-circle-exclamation'} mr-1`}></i>
                      {(p.acks ?? []).length} acked
                    </span>
                  )}
                  {(p.commentCount ?? 0) > 0 && <span><i className="fa-regular fa-comment mr-1"></i>{p.commentCount}</span>}
                  {(p.reactions ?? []).length > 0 && <span>{(p.reactions ?? []).length} <i className="fa-solid fa-heart text-rose-400"></i></span>}
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* ── Detail modal ── */}
      {selected && <BulletinDetail post={selected} onClose={() => setSelected(null)} onArchive={archiveBulletin} onPin={pinBulletin} canManage={isSupervisor} />}

      {/* ── Compose modal ── */}
      <ComposeBulletinModal />

      {/* Marquee keyframes — inline for isolation */}
      <style>{`@keyframes marquee { 0% { transform: translateX(100%); } 100% { transform: translateX(-100%); } }`}</style>
    </div>
  );
}

/* ── Detail modal (lightweight) ── */
function BulletinDetail({ post, onClose, onArchive, onPin, canManage }: {
  post: BulletinPost;
  onClose: () => void;
  onArchive: (id: string) => void;
  onPin: (id: string, until: string | null) => void;
  canManage: boolean;
}) {
  const { currentUser, getEmp, ackBulletin, toggleBulletinReaction } = useAppContext();
  const meta = CATEGORY_META[post.category];
  const board = deriveBoardStatus(post);
  const boardMeta = BOARD_STATUS_META[board];
  const author = post.authorId === 'SYSTEM' ? { name: 'System (Auto-generated)', role: 'SYSTEM' } : getEmp(post.authorId);
  const ackedByMe = (post.acks ?? []).some(a => a.userId === currentUser.id);
  const isPinned = post.pinUntil && new Date(post.pinUntil).getTime() > Date.now();
  const myReaction = (post.reactions ?? []).find(r => r.userId === currentUser.id)?.emoji;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-start justify-center p-4 overflow-y-auto" onClick={onClose}>
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl my-8 overflow-hidden animate-in fade-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
        {/* Header strip */}
        <div className={`${meta.tickerBg} text-white px-6 py-4 flex items-center justify-between`}>
          <div className="flex items-center gap-3">
            <i className={`fa-solid ${meta.icon} text-xl`}></i>
            <span className="font-black uppercase tracking-widest text-sm">{meta.label}</span>
            <span className={`px-2 py-0.5 text-[9px] font-black rounded uppercase tracking-widest ${boardMeta.cls} ${boardMeta.pulse ? 'animate-pulse' : ''}`}>{boardMeta.label}</span>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center"><i className="fa-solid fa-xmark"></i></button>
        </div>

        <div className="p-6 space-y-5">
          <div>
            <h3 className="text-xl font-black text-slate-900 tracking-tight mb-1">{post.title}</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">
              <i className="fa-solid fa-user-pen mr-1.5"></i>{author?.name ?? 'Unknown'}
              <span className="opacity-30 mx-2">·</span>
              Posted {relTime(post.publishedAt)}
              {post.effectiveAt && <><span className="opacity-30 mx-2">·</span>Effective {timeClock(post.effectiveAt)} ({relTime(post.effectiveAt)})</>}
              {post.expiresAt && <><span className="opacity-30 mx-2">·</span>Expires {relTime(post.expiresAt)}</>}
            </p>
          </div>

          <div className="prose prose-sm max-w-none text-slate-700 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: post.body.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>') }} />

          {/* Linked meeting deep-link */}
          {post.linkedEntityType === 'MEETING' && post.linkedEntityId && (
            <Link
              to="/meetings"
              className="flex items-center justify-between gap-3 p-3 bg-purple-50 border border-purple-200 rounded-xl hover:bg-purple-100 transition-colors"
              onClick={onClose}
            >
              <span className="flex items-center gap-2">
                <i className="fa-solid fa-users text-purple-600"></i>
                <span className="text-xs font-black text-purple-900 uppercase tracking-widest">Open in Meetings</span>
              </span>
              <i className="fa-solid fa-arrow-right text-purple-600"></i>
            </Link>
          )}
          {post.linkedEntityType === 'EQUIPMENT' && post.linkedEntityId && (
            <Link to="/equipment" className="flex items-center justify-between gap-3 p-3 bg-amber-50 border border-amber-200 rounded-xl hover:bg-amber-100 transition-colors" onClick={onClose}>
              <span className="flex items-center gap-2"><i className="fa-solid fa-x-ray text-amber-600"></i><span className="text-xs font-black text-amber-900 uppercase tracking-widest">Open Equipment Record</span></span>
              <i className="fa-solid fa-arrow-right text-amber-600"></i>
            </Link>
          )}

          {/* Attachments */}
          {(post.attachments ?? []).length > 0 && (
            <div className="space-y-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Attachments</p>
              {(post.attachments ?? []).map((a, i) => (
                <a key={i} href={a.url} className="flex items-center gap-2 p-2 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 text-xs font-bold text-slate-700">
                  <i className="fa-solid fa-file-pdf text-red-500"></i>{a.name}
                </a>
              ))}
            </div>
          )}

          {/* Ack / reactions */}
          <div className="flex items-center gap-3 pt-4 border-t border-slate-100 flex-wrap">
            {post.requiresAck && (
              <button
                onClick={() => ackBulletin(post.id)}
                disabled={ackedByMe}
                className={`px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${ackedByMe ? 'bg-emerald-100 text-emerald-700 cursor-default' : 'bg-slate-900 text-white hover:bg-emerald-600'}`}>
                <i className={`fa-solid ${ackedByMe ? 'fa-circle-check' : 'fa-square-check'} mr-1.5`}></i>
                {ackedByMe ? 'Acknowledged' : 'Acknowledge'}
              </button>
            )}
            <span className="text-[10px] text-slate-400 font-bold">
              {(post.acks ?? []).length} acknowledged
            </span>
            {canManage && (
              <div className="flex items-center gap-2">
                <button onClick={() => onPin(post.id, isPinned ? null : new Date(Date.now() + 7 * 86400000).toISOString())}
                  className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest transition-all ${isPinned ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>
                  <i className="fa-solid fa-thumbtack mr-1"></i>{isPinned ? 'Unpin' : 'Pin'}
                </button>
                <button onClick={() => { onArchive(post.id); onClose(); }}
                  className="px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest bg-slate-100 text-slate-600 hover:bg-red-100 hover:text-red-700 transition-all">
                  <i className="fa-solid fa-box-archive mr-1"></i>Archive
                </button>
              </div>
            )}
            {post.allowReactions && (
              <div className="ml-auto flex items-center gap-1">
                {(['👍','❤️','🙏','👀','🎉'] as const).map(e => (
                  <button key={e} onClick={() => toggleBulletinReaction(post.id, e as BulletinReaction['emoji'])}
                    className={`w-8 h-8 rounded-full hover:bg-slate-100 text-base transition-colors ${myReaction === e ? 'bg-amber-100 ring-2 ring-amber-400' : ''}`}>{e}</button>
                ))}
              </div>
            )}
          </div>

          {(post.reactions ?? []).length > 0 && (
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {Object.entries((post.reactions ?? []).reduce<Record<string, number>>((acc, r) => { acc[r.emoji] = (acc[r.emoji] || 0) + 1; return acc; }, {})).map(([e, n]) => (
                <span key={e} className="px-2 py-1 bg-slate-50 border border-slate-200 rounded-full text-xs font-bold">{e} {n}</span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
