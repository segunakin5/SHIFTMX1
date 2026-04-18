/**
 * Stock Alert client-side helpers.
 *
 * Persistence now lives in Supabase (see api.ts fetchStockAlerts /
 * createStockAlert / acknowledgeStockAlert / resolveStockAlert and the
 * `useStockAlerts*` React Query hooks).
 *
 * This module keeps only pure UI helpers that don't talk to a store:
 *   • severity / status palette for badges
 *   • isStale(alert)     — 2h threshold for OPEN alerts
 *   • findDuplicateAlert(itemName, department, alerts) — fuzzy dedup against
 *     a caller-supplied list (typically the current query result)
 */
import type { StockAlert, StockAlertSeverity, StockAlertStatus } from '../../types';

/* ─── UI palette ────────────────────────────────────────────── */

export const SEVERITY_COLORS: Record<StockAlertSeverity, string> = {
  LOW: 'bg-amber-100 text-amber-700',
  CRITICAL: 'bg-red-100 text-red-700',
  OUT: 'bg-red-600 text-white',
};

export const SEVERITY_LABELS: Record<StockAlertSeverity, string> = {
  LOW: 'Running Low',
  CRITICAL: 'Critical',
  OUT: 'Out of Stock',
};

export const STATUS_COLORS: Record<StockAlertStatus, string> = {
  OPEN: 'bg-rose-100 text-rose-700',
  ACKNOWLEDGED: 'bg-blue-100 text-blue-700',
  RESOLVED: 'bg-emerald-100 text-emerald-700',
};

/* ─── Sort (client-side) ────────────────────────────────────── */

/**
 * Canonical display order for stock alerts: OPEN (by severity desc) →
 * ACKNOWLEDGED → RESOLVED, newest first within each bucket.
 */
export function sortStockAlerts(alerts: StockAlert[]): StockAlert[] {
  const statusRank: Record<StockAlertStatus, number> = { OPEN: 0, ACKNOWLEDGED: 1, RESOLVED: 2 };
  const sevRank: Record<StockAlertSeverity, number> = { OUT: 0, CRITICAL: 1, LOW: 2 };
  return [...alerts].sort((a, b) => {
    if (a.status !== b.status) return statusRank[a.status] - statusRank[b.status];
    if (a.status !== 'RESOLVED' && a.severity !== b.severity) return sevRank[a.severity] - sevRank[b.severity];
    return b.postedAt.localeCompare(a.postedAt);
  });
}

/* ─── Staleness ─────────────────────────────────────────────── */

/** OPEN alerts older than this are considered stale and should shout louder. */
export const STALE_THRESHOLD_MS = 2 * 60 * 60 * 1000; // 2h

export function isStale(alert: StockAlert): boolean {
  if (alert.status !== 'OPEN') return false;
  return Date.now() - new Date(alert.postedAt).getTime() > STALE_THRESHOLD_MS;
}

/* ─── Dedup ─────────────────────────────────────────────────── */

/** Dedup window — how far back to look for a matching non-resolved alert. */
export const DEDUP_WINDOW_MS = 2 * 60 * 60 * 1000; // 2h

/** Normalize item names for fuzzy matching ("Isovue 370 100mL" ≈ "isovue 370"). */
function normalizeItemName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

/**
 * Returns an existing non-resolved alert that appears to be a duplicate of the
 * incoming itemName in the same department within the dedup window.
 * Caller passes in the list (typically from useStockAlerts) so this stays a
 * pure function — no store reach-through.
 */
export function findDuplicateAlert(
  itemName: string,
  department: string,
  alerts: StockAlert[],
): StockAlert | undefined {
  const needle = normalizeItemName(itemName);
  if (!needle) return undefined;
  const cutoff = Date.now() - DEDUP_WINDOW_MS;
  return alerts.find(a =>
    a.department === department &&
    a.status !== 'RESOLVED' &&
    new Date(a.postedAt).getTime() >= cutoff &&
    (() => {
      const other = normalizeItemName(a.itemName);
      // Either exact match, or one contains the other (handles "Isovue" vs "Isovue 370").
      return other === needle || other.includes(needle) || needle.includes(other);
    })()
  );
}
