/**
 * Realtime + presence hooks for Social Lounge and Stock Alerts.
 *
 * Strategy:
 *   • Subscribe to `postgres_changes` on the relevant tables, filtered by room
 *     or department where possible.
 *   • On any change event, invalidate the matching React Query cache so the
 *     existing query pipeline re-fetches. We do NOT patch the cache manually —
 *     that would duplicate logic between the query mapper and the event mapper,
 *     and `fetchSocialPosts` already stitches reactions onto posts.
 *   • Presence uses Supabase Realtime's built-in `presence` feature — one
 *     channel per room, keyed by user id.
 *
 * Security note:
 *   Realtime re-evaluates RLS per subscriber. A user subscribing to a room
 *   they don't belong to receives no events. This matches the resting-state
 *   privacy model — no new attack surface.
 */
import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabase';
import { queryKeys } from './useQueries';
import { useState } from 'react';

/* ─── Social room — posts + reactions ──────────────────────── */

/**
 * Subscribe to INSERT/UPDATE/DELETE on social_posts + social_reactions for a
 * single room. Invalidates `['socialPosts', roomId]` on every event so the
 * chat list stays live. No-op when roomId is falsy.
 */
export function useSocialRoomRealtime(roomId: string | undefined): void {
  const qc = useQueryClient();

  useEffect(() => {
    if (!roomId) return;
    const channel = supabase
      .channel(`social_room:${roomId}`)
      // Posts in this room
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'social_posts', filter: `room_id=eq.${roomId}` },
        () => qc.invalidateQueries({ queryKey: queryKeys.socialPosts(roomId) }),
      )
      // Reactions can't be filtered server-side by room_id (FK is to post_id,
      // not room_id). We subscribe to all reaction changes and invalidate the
      // current room's post list. Cheap — reactions are small, high-frequency
      // is fine with React Query's built-in de-dup.
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'social_reactions' },
        () => qc.invalidateQueries({ queryKey: queryKeys.socialPosts(roomId) }),
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [roomId, qc]);
}

/* ─── Social — room list + memberships ────────────────────── */

/**
 * Subscribe to membership changes for the current user. When someone joins/
 * leaves a room the caller is in — or when the caller is added/removed —
 * refresh the room + membership caches so the sidebar updates instantly.
 */
export function useSocialMembershipRealtime(): void {
  const qc = useQueryClient();

  useEffect(() => {
    const channel = supabase
      .channel('social_memberships_all')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'social_memberships' },
        () => {
          qc.invalidateQueries({ queryKey: queryKeys.socialMemberships });
          qc.invalidateQueries({ queryKey: queryKeys.socialRooms });
        },
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [qc]);
}

/* ─── Stock alerts ──────────────────────────────────────────── */

/**
 * Subscribe to stock_alerts changes for a department. Invalidates every
 * variant of the stockAlerts query key so active consumers refetch.
 */
export function useStockAlertsRealtime(department: string | undefined): void {
  const qc = useQueryClient();

  useEffect(() => {
    if (!department) return;
    const channel = supabase
      .channel(`stock_alerts:${department}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'stock_alerts', filter: `department=eq.${department}` },
        () => qc.invalidateQueries({ queryKey: ['stockAlerts'] }),
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [department, qc]);
}

/* ─── Room presence ─────────────────────────────────────────── */

export interface RoomPresenceState {
  userId: string;
  name: string;
  avatar?: string;
  status?: 'ON_SHIFT' | 'ON_BREAK' | 'OFF_DUTY' | 'PTO';
  joinedAt: string;
}

export interface UseRoomPresenceInput {
  roomId: string | undefined;
  userId: string;
  name: string;
  avatar?: string;
  status?: RoomPresenceState['status'];
}

/**
 * Join a room's presence channel and return the current member list.
 *
 * Presence is ephemeral (RAM on the Realtime server) — no DB writes, no RLS
 * implications beyond the channel name itself. We namespace the channel by
 * room id so subscribers only see co-members of the room they're viewing.
 *
 * The caller supplies their own status (`ON_SHIFT`, `ON_BREAK`, etc.) — we
 * don't infer it here because shift state lives in AppContext and changes
 * throughout the day. Let the caller re-invoke with a fresh status when their
 * shift state transitions.
 */
export function useRoomPresence(input: UseRoomPresenceInput): RoomPresenceState[] {
  const { roomId, userId, name, avatar, status } = input;
  const [members, setMembers] = useState<RoomPresenceState[]>([]);

  useEffect(() => {
    if (!roomId || !userId) {
      setMembers([]);
      return;
    }
    const channel = supabase.channel(`presence:room:${roomId}`, {
      config: { presence: { key: userId } },
    });

    channel
      .on('presence', { event: 'sync' }, () => {
        const state = channel.presenceState<RoomPresenceState>();
        const flat: RoomPresenceState[] = [];
        for (const key of Object.keys(state)) {
          const arr = state[key];
          // Each key may have multiple entries (same user in multiple tabs);
          // keep the most recent one — the oldest tab won't always be the one
          // carrying the freshest status.
          if (arr && arr.length > 0) {
            flat.push(arr[arr.length - 1]);
          }
        }
        setMembers(flat);
      })
      .subscribe(async (subStatus) => {
        if (subStatus === 'SUBSCRIBED') {
          await channel.track({
            userId,
            name,
            avatar,
            status,
            joinedAt: new Date().toISOString(),
          } satisfies RoomPresenceState);
        }
      });

    return () => {
      // untrack is implicit on removeChannel, but explicit is clearer.
      channel.untrack();
      supabase.removeChannel(channel);
    };
  }, [roomId, userId, name, avatar, status]);

  return members;
}
