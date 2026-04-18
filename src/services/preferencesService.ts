/**
 * Feature-level preferences (opt-outs for non-required services).
 *
 * Stored per-user in localStorage. Required features (Schedule, Bulletin Board,
 * Trades, RTO, Notifications inbox) are not represented here — they're always on.
 *
 * This module intentionally mirrors the shape of notificationService.ts so
 * callers can use a consistent load/save/update pattern.
 */

import type { FeaturePreferences } from '../../types';

export const DEFAULT_FEATURE_PREFS: FeaturePreferences = {
  socialLoungeEnabled: true,
  pickXAnnouncements: true,
  meetingInvitesEnabled: true,
  socialAutoPostsAboutMe: true,
  socialAcceptDMs: true,
  kudosCrossPostOptIn: true,
  bulletinEmailDigest: false,
  stockAlertsOptIn: true,
};

const STORAGE_KEY_PREFIX = 'shiftmx_feature_prefs::';

function keyFor(userId: string | undefined): string {
  return `${STORAGE_KEY_PREFIX}${userId ?? 'anon'}`;
}

export function loadFeaturePrefs(userId?: string): FeaturePreferences {
  try {
    const raw = localStorage.getItem(keyFor(userId));
    if (!raw) return { ...DEFAULT_FEATURE_PREFS };
    // Merge forward-compat: any new field added later gets its default.
    return { ...DEFAULT_FEATURE_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_FEATURE_PREFS };
  }
}

export function saveFeaturePrefs(prefs: FeaturePreferences, userId?: string): void {
  try {
    localStorage.setItem(keyFor(userId), JSON.stringify(prefs));
  } catch {
    /* storage may be unavailable (private mode); silently drop */
  }
}

export function updateFeaturePref<K extends keyof FeaturePreferences>(
  userId: string | undefined,
  key: K,
  value: FeaturePreferences[K],
): FeaturePreferences {
  const next: FeaturePreferences = { ...loadFeaturePrefs(userId), [key]: value };
  saveFeaturePrefs(next, userId);
  return next;
}

/** Human-friendly metadata for rendering the preferences UI. */
export const FEATURE_PREF_META: Record<
  keyof FeaturePreferences,
  { label: string; description: string; icon: string }
> = {
  socialLoungeEnabled: {
    label: 'Social Lounge',
    description: 'Show the Social Lounge (Lobby, Modality Lounges, Crews, DMs) in navigation and notifications.',
    icon: 'fa-mug-hot',
  },
  pickXAnnouncements: {
    label: 'PickX announcements',
    description: 'Receive pings when a coworker posts an open shift or giveaway you might cover.',
    icon: 'fa-bullhorn',
  },
  meetingInvitesEnabled: {
    label: 'Meeting invites',
    description: 'Get notified when a new meeting affects your schedule. The Meetings page stays accessible.',
    icon: 'fa-calendar-check',
  },
  socialAutoPostsAboutMe: {
    label: 'Auto-posts about me',
    description: 'Allow the Lounge to auto-announce your birthday, work anniversary, or welcome post.',
    icon: 'fa-cake-candles',
  },
  socialAcceptDMs: {
    label: 'Accept direct messages',
    description: 'When off, other employees cannot start a 1:1 DM with you. Your existing DMs remain.',
    icon: 'fa-envelope',
  },
  kudosCrossPostOptIn: {
    label: 'Cross-post Kudos I receive',
    description: 'When someone sends you Kudos, also pin it to the Bulletin Board.',
    icon: 'fa-award',
  },
  bulletinEmailDigest: {
    label: 'Email copy of Bulletin posts',
    description: 'Receive an email when a non-trivial Bulletin post lands. In-app notifications always on.',
    icon: 'fa-envelope-open-text',
  },
  stockAlertsOptIn: {
    label: 'Stock alert pings',
    description: 'Get notified when someone posts a supply heads-up for your department or modalities. Managers always receive critical alerts.',
    icon: 'fa-box',
  },
};
