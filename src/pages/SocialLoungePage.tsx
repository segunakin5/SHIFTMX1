/**
 * Social Lounge — team-building surface, separate from Bulletin Board.
 *
 * Lobby  = dept-wide feed (threaded, LinkedIn-style)
 * Lounge = modality chat (linear, WhatsApp-style)
 * Crew   = shift-based chat
 * DM     = 1:1 (Phase B+)
 *
 * Phase B: local-state posts + functional composer with PHI hard-block,
 * reaction toggling, and inline replies. Phase C will promote state into
 * AppContext and wire to Supabase.
 */
import { useMemo, useState, useCallback, useRef, useEffect } from 'react';
import { useAppContext } from '../contexts/AppContext';
import { useSocialPosts, useCreateSocialPost, useToggleSocialReaction } from '../hooks/useQueries';
import {
  useSocialRoomRealtime, useSocialMembershipRealtime, useRoomPresence,
  type RoomPresenceState,
} from '../hooks/useRealtime';
import { detectPhi } from '../utils/phi';
import {
  MOCK_SOCIAL_ROOMS,
  MODALITY_DISPLAY,
} from '../../constants';
import type {
  SocialRoom,
  SocialPost,
  SocialReactionEmoji,
  SocialPollPayload,
  SocialKudosPayload,
  SocialAutoPayload,
  SocialGifPayload,
  Modality,
} from '../../types';

type AuthorInfo = { name: string; avatar: string; modality?: Modality };

const REACTIONS: SocialReactionEmoji[] = ['👍', '❤️', '🙏', '👀', '🎉', '🔥', '😂', '💯'];

export default function SocialLoungePage() {
  const { currentUser, employees, visibleSocialRooms } = useAppContext();
  const empById = useMemo(() => {
    const m = new Map<string, AuthorInfo>();
    employees.forEach(e => m.set(e.id, { name: e.name, avatar: e.avatar, modality: e.primaryModality }));
    m.set('SYSTEM', { name: 'ShiftMX', avatar: 'https://api.dicebear.com/7.x/shapes/svg?seed=shiftmx' });
    return m;
  }, [employees]);

  // Prefer context-provisioned rooms; fall back to raw mock set until the
  // Supabase query resolves (keeps the sidebar populated on first paint).
  const rooms = visibleSocialRooms.length > 0 ? visibleSocialRooms : MOCK_SOCIAL_ROOMS;
  const [activeRoomId, setActiveRoomId] = useState<string>(rooms[0]?.id ?? '');
  const activeRoom = rooms.find(r => r.id === activeRoomId);

  // Keep activeRoomId valid if memberships finish provisioning and current pick isn't visible
  useEffect(() => {
    if (rooms.length === 0) return;
    if (!rooms.some(r => r.id === activeRoomId)) setActiveRoomId(rooms[0].id);
  }, [rooms, activeRoomId]);

  const roomsByType = useMemo(() => ({
    lobby: rooms.filter(r => r.type === 'LOBBY'),
    lounges: rooms.filter(r => r.type === 'LOUNGE'),
    crews: rooms.filter(r => r.type === 'CREW'),
  }), [rooms]);

  // Per-room posts via React Query — RLS returns an empty array for non-member rooms.
  const { data: roomPosts = [] } = useSocialPosts(activeRoomId || undefined);
  const createPost = useCreateSocialPost();
  const toggleReactionMut = useToggleSocialReaction();

  // Realtime: stream posts/reactions for the active room + membership changes app-wide.
  useSocialRoomRealtime(activeRoomId || undefined);
  useSocialMembershipRealtime();

  // Presence: track "who's in this room right now". Status is left undefined
  // here — AppContext doesn't expose live shift-state yet, so we just show
  // online members. Wire status once the shift-state selector lands.
  const presence = useRoomPresence({
    roomId: activeRoomId || undefined,
    userId: currentUser.id,
    name: currentUser.name,
    avatar: currentUser.avatar,
  });

  /* ── Handlers ───────────────────────────────────── */
  const sendPost = useCallback((body: string, parentPostId?: string) => {
    if (!activeRoomId || !currentUser.id || !body.trim()) return;
    createPost.mutate({
      roomId: activeRoomId,
      authorId: currentUser.id,
      body: body.trim(),
      parentPostId,
    });
  }, [activeRoomId, currentUser.id, createPost]);

  const toggleReaction = useCallback((postId: string, emoji: SocialReactionEmoji) => {
    if (!currentUser.id || !activeRoomId) return;
    toggleReactionMut.mutate({ postId, userId: currentUser.id, emoji, roomId: activeRoomId });
  }, [currentUser.id, activeRoomId, toggleReactionMut]);

  return (
    <div className="flex h-[calc(100vh-4rem)] bg-slate-50">
      {/* ── Left rail: room list ───────────────────────── */}
      <aside className="w-72 border-r border-slate-200 bg-white flex flex-col">
        <div className="px-4 py-3 border-b border-slate-200">
          <h1 className="text-lg font-bold text-slate-800 flex items-center gap-2">
            <i className="fa-solid fa-mug-hot text-teal-600" />
            Social Lounge
          </h1>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Team-building. Separate from the Bulletin Board.
          </p>
        </div>
        <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
          <RoomSection title="Lobby" icon="fa-couch" rooms={roomsByType.lobby} activeId={activeRoomId} onPick={setActiveRoomId} />
          <RoomSection title="Modality Lounges" icon="fa-user-group" rooms={roomsByType.lounges} activeId={activeRoomId} onPick={setActiveRoomId} />
          <RoomSection title="Shift Crews" icon="fa-moon" rooms={roomsByType.crews} activeId={activeRoomId} onPick={setActiveRoomId} />
        </div>
        <div className="px-4 py-2 border-t border-slate-200 text-[11px] text-slate-500">
          Quiet hours: 20:00 – 06:00 · Retention 90d
        </div>
      </aside>

      {/* ── Right pane: renderer ──────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {activeRoom ? (
          <>
            <RoomHeader room={activeRoom} presence={presence} />
            {activeRoom.type === 'LOBBY'
              ? <LobbyFeed posts={roomPosts} empById={empById} currentUserId={currentUser.id}
                           onToggleReaction={toggleReaction} onReply={sendPost} />
              : <LoungeChat posts={roomPosts} empById={empById} currentUserId={currentUser.id}
                            onToggleReaction={toggleReaction} />
            }
            <Composer roomType={activeRoom.type} onSend={(body) => sendPost(body)} />
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-slate-400">
            Pick a room to get started.
          </div>
        )}
      </main>
    </div>
  );
}

/* ═════════════════════════════════════════════════════
   Room list section
   ═════════════════════════════════════════════════════ */
function RoomSection({
  title, icon, rooms, activeId, onPick,
}: {
  title: string; icon: string; rooms: SocialRoom[];
  activeId: string; onPick: (id: string) => void;
}) {
  if (rooms.length === 0) return null;
  return (
    <div>
      <div className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5 mb-1">
        <i className={`fa-solid ${icon}`} />
        {title}
      </div>
      <ul className="space-y-0.5">
        {rooms.map(r => {
          const active = r.id === activeId;
          const modalityIcon = r.modality ? MODALITY_DISPLAY[r.modality].icon : null;
          return (
            <li key={r.id}>
              <button
                onClick={() => onPick(r.id)}
                className={`w-full text-left px-3 py-2 rounded-md flex items-center gap-2 transition text-sm
                  ${active ? 'bg-teal-50 text-teal-800 font-semibold' : 'text-slate-700 hover:bg-slate-100'}`}
              >
                <i className={`fa-solid ${modalityIcon ?? (r.type === 'LOBBY' ? 'fa-couch' : r.type === 'CREW' ? 'fa-moon' : 'fa-hashtag')} w-4 text-center text-xs ${active ? 'text-teal-600' : 'text-slate-400'}`} />
                <span className="truncate">{r.name}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ═════════════════════════════════════════════════════
   Room header
   ═════════════════════════════════════════════════════ */
function RoomHeader({ room, presence }: { room: SocialRoom; presence: RoomPresenceState[] }) {
  // Collapse to unique users — multi-tab opens create duplicate presence entries.
  const uniqueMembers = useMemo(() => {
    const seen = new Map<string, RoomPresenceState>();
    for (const m of presence) seen.set(m.userId, m);
    return Array.from(seen.values());
  }, [presence]);

  return (
    <div className="px-6 py-3 bg-white border-b border-slate-200 flex items-center justify-between">
      <div>
        <h2 className="text-base font-bold text-slate-800 flex items-center gap-2">
          {room.modality && <i className={`fa-solid ${MODALITY_DISPLAY[room.modality].icon} text-slate-500`} />}
          {room.name}
        </h2>
        {room.description && (
          <p className="text-[11px] text-slate-500 mt-0.5">{room.description}</p>
        )}
      </div>
      <div className="flex items-center gap-3">
        <PresencePill members={uniqueMembers} />
        <div className="flex items-center gap-2 text-slate-400">
          <button className="px-2 py-1 rounded hover:bg-slate-100" title="Search"><i className="fa-solid fa-magnifying-glass text-xs" /></button>
          <button className="px-2 py-1 rounded hover:bg-slate-100" title="Members"><i className="fa-solid fa-users text-xs" /></button>
          <button className="px-2 py-1 rounded hover:bg-slate-100" title="Room settings"><i className="fa-solid fa-sliders text-xs" /></button>
        </div>
      </div>
    </div>
  );
}

function PresencePill({ members }: { members: RoomPresenceState[] }) {
  if (members.length === 0) return null;
  const visible = members.slice(0, 4);
  const extra = members.length - visible.length;
  return (
    <div
      className="flex items-center gap-2 px-2 py-1 rounded-full bg-emerald-50 border border-emerald-200"
      title={`${members.length} online: ${members.map(m => m.name).join(', ')}`}
    >
      <span className="relative flex h-2 w-2">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
      </span>
      <div className="flex -space-x-1.5">
        {visible.map(m => (
          m.avatar
            ? <img key={m.userId} src={m.avatar} alt={m.name} className="w-5 h-5 rounded-full ring-2 ring-emerald-50 object-cover" />
            : <span key={m.userId} className="w-5 h-5 rounded-full ring-2 ring-emerald-50 bg-slate-300 text-[9px] text-slate-600 flex items-center justify-center font-semibold">
                {m.name.slice(0, 1)}
              </span>
        ))}
      </div>
      {extra > 0 && <span className="text-[11px] font-medium text-emerald-700">+{extra}</span>}
    </div>
  );
}

/* ═════════════════════════════════════════════════════
   LOBBY — threaded feed
   ═════════════════════════════════════════════════════ */
function LobbyFeed({
  posts, empById, currentUserId, onToggleReaction, onReply,
}: {
  posts: SocialPost[];
  empById: Map<string, AuthorInfo>;
  currentUserId: string;
  onToggleReaction: (postId: string, emoji: SocialReactionEmoji) => void;
  onReply: (body: string, parentPostId: string) => void;
}) {
  const topLevel = posts.filter(p => !p.parentPostId);
  const repliesByParent = useMemo(() => {
    const m = new Map<string, SocialPost[]>();
    posts.forEach(p => {
      if (!p.parentPostId) return;
      const list = m.get(p.parentPostId) || [];
      list.push(p);
      m.set(p.parentPostId, list);
    });
    return m;
  }, [posts]);

  return (
    <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
      {topLevel.length === 0 && (
        <div className="text-center text-slate-400 text-sm py-12">No posts yet. Be the first to share!</div>
      )}
      {topLevel.map(post => (
        <FeedCard
          key={post.id}
          post={post}
          replies={repliesByParent.get(post.id) || []}
          empById={empById}
          currentUserId={currentUserId}
          onToggleReaction={onToggleReaction}
          onReply={onReply}
        />
      ))}
    </div>
  );
}

function FeedCard({
  post, replies, empById, currentUserId, onToggleReaction, onReply,
}: {
  post: SocialPost;
  replies: SocialPost[];
  empById: Map<string, AuthorInfo>;
  currentUserId: string;
  onToggleReaction: (postId: string, emoji: SocialReactionEmoji) => void;
  onReply: (body: string, parentPostId: string) => void;
}) {
  const author: AuthorInfo = empById.get(post.authorId) ?? { name: 'Unknown', avatar: '' };
  const [showReactionPicker, setShowReactionPicker] = useState(false);
  const [replyOpen, setReplyOpen] = useState(false);
  const [replyText, setReplyText] = useState('');
  const phiHits = detectPhi(replyText);

  const submitReply = () => {
    if (!replyText.trim() || phiHits.length > 0) return;
    onReply(replyText.trim(), post.id);
    setReplyText('');
    setReplyOpen(false);
  };

  return (
    <article className="bg-white rounded-xl border border-slate-200 shadow-sm">
      <header className="px-4 pt-3 pb-2 flex items-center gap-3">
        <Avatar author={author} size={36} />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold text-slate-800 truncate flex items-center gap-1.5">
            <span className="truncate">{author.name}</span>
            {author.modality && <ModalityChip modality={author.modality} />}
          </div>
          <div className="text-[11px] text-slate-400">{formatRelative(post.createdAt)}</div>
        </div>
        {post.kind === 'KUDOS' && <KudosBadge />}
        {post.kind === 'AUTO' && <AutoBadge payload={post.payload as SocialAutoPayload} />}
      </header>

      <div className="px-4 pb-3">
        {post.body && <p className="text-sm text-slate-700 whitespace-pre-wrap">{post.body}</p>}
        {post.kind === 'POLL' && post.payload && (
          <PollBlock payload={post.payload as SocialPollPayload} currentUserId={currentUserId} />
        )}
        {post.kind === 'KUDOS' && post.payload && (
          <KudosBlock payload={post.payload as SocialKudosPayload} />
        )}
        {post.kind === 'GIF' && post.payload && (
          <GifBlock payload={post.payload as SocialGifPayload} />
        )}
      </div>

      {/* Reactions */}
      <ReactionRow
        post={post}
        currentUserId={currentUserId}
        showPicker={showReactionPicker}
        setShowPicker={setShowReactionPicker}
        onToggleReaction={onToggleReaction}
      />

      {/* Replies */}
      {replies.length > 0 && (
        <div className="px-4 pb-3 pt-1 border-t border-slate-100 space-y-2">
          {replies.map(r => {
            const ra: AuthorInfo = empById.get(r.authorId) ?? { name: 'Unknown', avatar: '' };
            return (
              <div key={r.id} className="flex gap-2 items-start">
                <Avatar author={ra} size={28} />
                <div className="flex-1 bg-slate-50 rounded-lg px-3 py-2">
                  <div className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                    <span>{ra.name}</span>
                    {ra.modality && <ModalityChip modality={ra.modality} />}
                    <span className="font-normal text-slate-400">· {formatRelative(r.createdAt)}</span>
                  </div>
                  <div className="text-sm text-slate-700">{r.body}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reply composer */}
      {replyOpen && (
        <div className="px-4 pb-3 pt-2 border-t border-slate-100">
          <textarea
            className="w-full text-sm rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:border-teal-500"
            rows={2}
            placeholder="Write a reply…"
            value={replyText}
            onChange={e => setReplyText(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) submitReply();
            }}
          />
          {phiHits.length > 0 && (
            <div className="text-[11px] text-rose-600 mt-1 flex items-center gap-1">
              <i className="fa-solid fa-shield-halved" />
              Blocked — contains {phiHits.join(', ')}. Remove patient identifiers.
            </div>
          )}
          <div className="flex gap-2 mt-2">
            <button
              onClick={submitReply}
              disabled={!replyText.trim() || phiHits.length > 0}
              className="px-3 py-1 rounded-md bg-teal-600 text-white text-xs font-semibold disabled:opacity-40"
            >Reply</button>
            <button onClick={() => { setReplyOpen(false); setReplyText(''); }} className="px-3 py-1 rounded-md text-xs text-slate-500 hover:bg-slate-100">Cancel</button>
            <div className="ml-auto text-[10px] text-slate-400 self-center">⌘/Ctrl + Enter</div>
          </div>
        </div>
      )}

      <footer className="px-4 py-2 border-t border-slate-100 flex items-center gap-4 text-xs text-slate-500">
        <button onClick={() => setReplyOpen(o => !o)} className="hover:text-teal-600 flex items-center gap-1.5">
          <i className="fa-regular fa-comment" /> Reply{post.replyCount ? ` (${post.replyCount})` : ''}
        </button>
        <button className="hover:text-teal-600 flex items-center gap-1.5"><i className="fa-regular fa-bookmark" /> Save</button>
        <button className="ml-auto hover:text-rose-600" title="Report"><i className="fa-solid fa-flag" /></button>
      </footer>
    </article>
  );
}

function KudosBadge() {
  return (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-yellow-100 text-yellow-800 uppercase tracking-wide">
      <i className="fa-solid fa-award mr-1" />Kudos
    </span>
  );
}

function AutoBadge({ payload }: { payload: SocialAutoPayload }) {
  const label = payload.kind === 'BIRTHDAY' ? 'Birthday'
    : payload.kind === 'ANNIVERSARY' ? 'Anniversary'
    : 'Welcome';
  return (
    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 uppercase tracking-wide">
      {label}
    </span>
  );
}

function KudosBlock({ payload }: { payload: SocialKudosPayload }) {
  return (
    <div className="mt-2 rounded-lg border border-yellow-200 bg-yellow-50 px-3 py-2">
      <div className="text-xs font-semibold text-yellow-900">
        Shout-out to <span className="underline">{payload.recipientName}</span>
      </div>
      {payload.note && <div className="text-xs text-yellow-800 mt-0.5">{payload.note}</div>}
      {payload.crossPostBulletinId && (
        <div className="text-[10px] text-yellow-700 mt-1 italic">Cross-posted to Bulletin Board</div>
      )}
    </div>
  );
}

function GifBlock({ payload }: { payload: SocialGifPayload }) {
  return (
    <div className="mt-2 rounded-lg overflow-hidden border border-slate-200 max-w-xs">
      <div className="aspect-square bg-slate-100 flex items-center justify-center text-slate-400">
        <i className="fa-regular fa-image fa-2x" />
        <span className="sr-only">{payload.altText ?? 'GIF'}</span>
      </div>
      <div className="text-[10px] text-slate-500 px-2 py-1 bg-slate-50">via {payload.provider}</div>
    </div>
  );
}

function PollBlock({ payload, currentUserId }: { payload: SocialPollPayload; currentUserId: string }) {
  const totalVotes = payload.options.reduce((n, o) => n + o.voteUserIds.length, 0);
  return (
    <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="text-xs font-semibold text-slate-700 mb-2">{payload.question}</div>
      <div className="space-y-1.5">
        {payload.options.map(opt => {
          const pct = totalVotes ? Math.round((opt.voteUserIds.length / totalVotes) * 100) : 0;
          const mine = opt.voteUserIds.includes(currentUserId);
          return (
            <div key={opt.id} className="relative">
              <div className={`relative rounded border px-3 py-1.5 text-xs flex justify-between items-center cursor-pointer
                ${mine ? 'border-teal-400 bg-teal-50' : 'border-slate-200 bg-white hover:border-slate-300'}`}>
                <span className="relative z-10">{opt.label}</span>
                <span className="relative z-10 text-slate-500 text-[11px]">{opt.voteUserIds.length} · {pct}%</span>
                <div className="absolute inset-y-0 left-0 bg-teal-100/60 rounded" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="text-[10px] text-slate-500 mt-2">
        {totalVotes} {totalVotes === 1 ? 'vote' : 'votes'}
        {payload.closesAt && <> · closes {formatRelative(payload.closesAt)}</>}
      </div>
    </div>
  );
}

function ReactionRow({
  post, currentUserId, showPicker, setShowPicker, onToggleReaction,
}: {
  post: SocialPost;
  currentUserId: string;
  showPicker: boolean;
  setShowPicker: (v: boolean) => void;
  onToggleReaction: (postId: string, emoji: SocialReactionEmoji) => void;
}) {
  // Tally reactions + track which ones are mine
  const tally = new Map<string, { count: number; mine: boolean }>();
  (post.reactions ?? []).forEach(r => {
    const cur = tally.get(r.emoji) ?? { count: 0, mine: false };
    cur.count += 1;
    if (r.userId === currentUserId) cur.mine = true;
    tally.set(r.emoji, cur);
  });

  const pick = (emoji: SocialReactionEmoji) => {
    onToggleReaction(post.id, emoji);
    setShowPicker(false);
  };

  if (tally.size === 0 && !showPicker) {
    return (
      <div className="px-4 py-1 relative">
        <button
          onClick={() => setShowPicker(true)}
          className="text-[11px] text-slate-400 hover:text-teal-600 flex items-center gap-1"
        >
          <i className="fa-regular fa-face-smile" /> React
        </button>
        {showPicker && (
          <div className="absolute -top-10 left-4 bg-white border border-slate-200 rounded-full shadow-lg px-2 py-1 flex gap-1 z-10">
            {REACTIONS.map(r => (
              <button key={r} className="text-lg hover:scale-125 transition" onClick={() => pick(r)}>{r}</button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="px-4 py-1 flex items-center gap-1.5 flex-wrap relative">
      {Array.from(tally.entries()).map(([emoji, { count, mine }]) => (
        <button
          key={emoji}
          onClick={() => onToggleReaction(post.id, emoji as SocialReactionEmoji)}
          className={`text-xs px-2 py-0.5 rounded-full border transition ${
            mine
              ? 'bg-teal-100 border-teal-300 text-teal-900'
              : 'bg-slate-100 border-slate-200 hover:bg-slate-200'
          }`}
        >
          {emoji} <span className="font-medium">{count}</span>
        </button>
      ))}
      <button
        onClick={() => setShowPicker(!showPicker)}
        className="text-xs text-slate-400 hover:text-teal-600 px-1.5"
      >
        <i className="fa-regular fa-face-smile" />
      </button>
      {showPicker && (
        <div className="absolute -top-10 left-4 bg-white border border-slate-200 rounded-full shadow-lg px-2 py-1 flex gap-1 z-10">
          {REACTIONS.map(r => (
            <button key={r} className="text-lg hover:scale-125 transition" onClick={() => pick(r)}>{r}</button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ═════════════════════════════════════════════════════
   LOUNGE / CREW / DM — linear chat
   ═════════════════════════════════════════════════════ */
function LoungeChat({
  posts, empById, currentUserId, onToggleReaction,
}: {
  posts: SocialPost[];
  empById: Map<string, AuthorInfo>;
  currentUserId: string;
  onToggleReaction: (postId: string, emoji: SocialReactionEmoji) => void;
}) {
  const sorted = [...posts].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  // Group into time buckets for day separators
  const grouped = useMemo(() => {
    const groups: { date: string; messages: SocialPost[] }[] = [];
    sorted.forEach(p => {
      const d = new Date(p.createdAt).toDateString();
      const last = groups[groups.length - 1];
      if (last && last.date === d) last.messages.push(p);
      else groups.push({ date: d, messages: [p] });
    });
    return groups;
  }, [sorted]);

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-slate-50">
      {grouped.length === 0 && (
        <div className="text-center text-slate-400 text-sm py-12">Say hi to get things started. 👋</div>
      )}
      {grouped.map(({ date, messages }) => (
        <div key={date}>
          <div className="flex items-center gap-2 my-3">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">{formatDayLabel(date)}</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>
          <div className="space-y-2">
            {messages.map((p, i) => {
              const prev = messages[i - 1];
              const collapsed = prev && prev.authorId === p.authorId
                && new Date(p.createdAt).getTime() - new Date(prev.createdAt).getTime() < 5 * 60 * 1000;
              return <ChatBubble key={p.id} post={p} empById={empById} collapsed={!!collapsed} isMine={p.authorId === currentUserId} currentUserId={currentUserId} onToggleReaction={onToggleReaction} />;
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

function ChatBubble({
  post, empById, collapsed, isMine, currentUserId, onToggleReaction,
}: {
  post: SocialPost;
  empById: Map<string, AuthorInfo>;
  collapsed: boolean;
  isMine: boolean;
  currentUserId: string;
  onToggleReaction: (postId: string, emoji: SocialReactionEmoji) => void;
}) {
  const author: AuthorInfo = empById.get(post.authorId) ?? { name: 'Unknown', avatar: '' };
  const [showPicker, setShowPicker] = useState(false);
  return (
    <div className={`group flex gap-2 ${isMine ? 'flex-row-reverse' : ''}`}>
      <div className="w-8 shrink-0">
        {!collapsed && <Avatar author={author} size={32} />}
      </div>
      <div className={`max-w-[70%] ${isMine ? 'items-end text-right' : ''}`}>
        {!collapsed && (
          <div className={`text-[11px] text-slate-500 mb-0.5 flex items-center gap-1.5 ${isMine ? 'justify-end' : ''}`}>
            <span className="font-semibold text-slate-700">{isMine ? 'You' : author.name}</span>
            {!isMine && author.modality && <ModalityChip modality={author.modality} />}
            <span>{formatTime(post.createdAt)}</span>
          </div>
        )}
        <div className={`inline-block rounded-2xl px-3 py-1.5 text-sm
          ${isMine ? 'bg-teal-600 text-white rounded-br-sm' : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm'}`}>
          {post.body && <div className="whitespace-pre-wrap">{post.body}</div>}
          {post.kind === 'GIF' && post.payload && (
            <div className={`mt-1 ${isMine ? '-mr-1' : '-ml-1'} rounded overflow-hidden border ${isMine ? 'border-teal-500' : 'border-slate-200'} max-w-xs`}>
              <div className="aspect-square bg-slate-100 flex items-center justify-center text-slate-400">
                <i className="fa-regular fa-image fa-2x" />
              </div>
            </div>
          )}
        </div>
        <div className={`mt-0.5 flex items-center gap-1 relative ${isMine ? 'justify-end' : ''}`}>
          {post.reactions && post.reactions.length > 0 && (() => {
            const tally = new Map<string, { count: number; mine: boolean }>();
            post.reactions.forEach(r => {
              const cur = tally.get(r.emoji) ?? { count: 0, mine: false };
              cur.count += 1;
              if (r.userId === currentUserId) cur.mine = true;
              tally.set(r.emoji, cur);
            });
            return Array.from(tally.entries()).map(([emoji, { count, mine }]) => (
              <button
                key={emoji}
                onClick={() => onToggleReaction(post.id, emoji as SocialReactionEmoji)}
                className={`text-[11px] px-1.5 py-0.5 rounded-full border ${
                  mine ? 'bg-teal-100 border-teal-300 text-teal-900' : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                {emoji} <span>{count}</span>
              </button>
            ));
          })()}
          <button
            onClick={() => setShowPicker(s => !s)}
            className="text-[11px] text-slate-300 hover:text-teal-600 opacity-0 group-hover:opacity-100 px-1"
            title="React"
          >
            <i className="fa-regular fa-face-smile" />
          </button>
          {showPicker && (
            <div className={`absolute ${isMine ? 'right-0' : 'left-0'} -top-10 bg-white border border-slate-200 rounded-full shadow-lg px-2 py-1 flex gap-1 z-10`}>
              {REACTIONS.map(r => (
                <button
                  key={r}
                  className="text-lg hover:scale-125 transition"
                  onClick={() => { onToggleReaction(post.id, r); setShowPicker(false); }}
                >{r}</button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════
   Composer — text + PHI hard-block
   Media / GIF / Poll / Kudos deferred to Phase D (Supabase storage)
   ═════════════════════════════════════════════════════ */
function Composer({
  roomType, onSend,
}: {
  roomType: SocialRoom['type'];
  onSend: (body: string) => void;
}) {
  const isFeed = roomType === 'LOBBY';
  const [body, setBody] = useState('');
  const taRef = useRef<HTMLTextAreaElement>(null);
  const phiHits = detectPhi(body);
  const tooLong = body.length > 500;
  const canSend = body.trim().length > 0 && phiHits.length === 0 && !tooLong;

  // Auto-grow textarea
  useEffect(() => {
    const el = taRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = Math.min(el.scrollHeight, 160) + 'px';
  }, [body]);

  const submit = () => {
    if (!canSend) return;
    onSend(body.trim());
    setBody('');
  };

  return (
    <div className="border-t border-slate-200 bg-white px-4 py-3">
      <div className="flex items-end gap-2">
        <textarea
          ref={taRef}
          value={body}
          onChange={e => setBody(e.target.value)}
          onKeyDown={e => {
            if (!isFeed && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(); }
            if (isFeed && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); submit(); }
          }}
          rows={1}
          placeholder={isFeed ? 'Share something with the department…' : 'Message the room…'}
          className={`flex-1 resize-none rounded-2xl border px-4 py-2 text-sm focus:outline-none transition ${
            phiHits.length > 0 || tooLong
              ? 'border-rose-300 bg-rose-50/60 focus:border-rose-500'
              : 'border-slate-200 bg-slate-50 focus:border-teal-500 focus:bg-white'
          }`}
          style={{ maxHeight: 160 }}
        />
        <div className="flex items-center gap-1 text-slate-400 pb-1">
          <button disabled className="w-9 h-9 rounded-full hover:bg-slate-100 disabled:opacity-40" title="Image (coming soon)"><i className="fa-regular fa-image" /></button>
          <button disabled className="w-9 h-9 rounded-full hover:bg-slate-100 disabled:opacity-40" title="GIF (coming soon)"><i className="fa-solid fa-film" /></button>
          {isFeed && (
            <button disabled className="w-9 h-9 rounded-full hover:bg-slate-100 disabled:opacity-40" title="Poll (coming soon)"><i className="fa-solid fa-square-poll-vertical" /></button>
          )}
          <button disabled className="w-9 h-9 rounded-full hover:bg-slate-100 disabled:opacity-40" title="Kudos (coming soon)"><i className="fa-solid fa-award" /></button>
          <button
            onClick={submit}
            disabled={!canSend}
            className="px-4 h-9 rounded-full bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-40 disabled:cursor-not-allowed"
          >Send</button>
        </div>
      </div>
      <div className="flex items-center justify-between mt-1.5 ml-1 text-[10px]">
        {phiHits.length > 0 ? (
          <span className="text-rose-600 flex items-center gap-1 font-medium">
            <i className="fa-solid fa-shield-halved" />
            Blocked — contains {phiHits.join(', ')}. Remove patient identifiers before sending.
          </span>
        ) : tooLong ? (
          <span className="text-rose-600">Too long — keep it under 500 characters.</span>
        ) : (
          <span className="text-slate-400">
            PHI is hard-blocked. {isFeed ? '⌘/Ctrl + Enter' : 'Enter'} to send.
          </span>
        )}
        <span className={`${tooLong ? 'text-rose-600' : 'text-slate-400'}`}>{body.length}/500</span>
      </div>
    </div>
  );
}

/* ═════════════════════════════════════════════════════
   Avatar + Modality chip — modality color coding
   ═════════════════════════════════════════════════════ */
function Avatar({ author, size }: { author: AuthorInfo; size: number }) {
  const color = author.modality ? MODALITY_DISPLAY[author.modality].dot : null;
  const dotSize = Math.max(8, Math.round(size * 0.32));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <img
        src={author.avatar}
        alt=""
        className="rounded-full object-cover"
        style={{ width: size, height: size }}
      />
      {color && (
        <span
          title={MODALITY_DISPLAY[author.modality!].label}
          aria-label={MODALITY_DISPLAY[author.modality!].label}
          className="absolute bottom-0 right-0 rounded-full ring-2 ring-white"
          style={{ width: dotSize, height: dotSize, backgroundColor: color }}
        />
      )}
    </div>
  );
}

function ModalityChip({ modality }: { modality: Modality }) {
  const meta = MODALITY_DISPLAY[modality];
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded ${meta.chipBg} ${meta.chipText}`}>
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: meta.dot }} />
      {meta.label}
    </span>
  );
}

/* ═════════════════════════════════════════════════════
   Time helpers
   ═════════════════════════════════════════════════════ */
function formatRelative(iso: string) {
  const then = new Date(iso).getTime();
  const now = Date.now();
  const diff = Math.round((then - now) / 1000);
  const abs = Math.abs(diff);
  if (abs < 60) return diff >= 0 ? 'in a moment' : 'just now';
  const mins = Math.round(abs / 60);
  if (mins < 60) return diff > 0 ? `in ${mins}m` : `${mins}m ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return diff > 0 ? `in ${hrs}h` : `${hrs}h ago`;
  const days = Math.round(hrs / 24);
  if (days < 7) return diff > 0 ? `in ${days}d` : `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
}

function formatDayLabel(dateStr: string) {
  const d = new Date(dateStr);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
}
