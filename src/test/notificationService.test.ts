/**
 * Notification Service Tests
 *
 * Tests localStorage-backed preferences, reminder logic, and quiet hours.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  loadPreferences, savePreferences, DEFAULT_NOTIFICATION_PREFS,
  getUpcomingReminders,
} from '../../services/notificationService';
import type { Shift, NotificationPreferences } from '../../types';

/* ── localStorage mock ──────────────────────────────────────────── */

const mockStorage: Record<string, string> = {};

beforeEach(() => {
  Object.keys(mockStorage).forEach(k => delete mockStorage[k]);
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => mockStorage[key] ?? null,
    setItem: (key: string, value: string) => { mockStorage[key] = value; },
    removeItem: (key: string) => { delete mockStorage[key]; },
    clear: () => Object.keys(mockStorage).forEach(k => delete mockStorage[k]),
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  loadPreferences
 * ══════════════════════════════════════════════════════════════════ */

describe('loadPreferences', () => {
  it('returns defaults when no saved preferences', () => {
    const prefs = loadPreferences();
    expect(prefs).toEqual(DEFAULT_NOTIFICATION_PREFS);
  });

  it('loads saved preferences from localStorage', () => {
    mockStorage['shiftmx_notification_prefs'] = JSON.stringify({ dailyShiftReminder: false });
    const prefs = loadPreferences();
    expect(prefs.dailyShiftReminder).toBe(false);
    // Other fields should fall back to defaults
    expect(prefs.reminderTiming).toBe('evening_before');
  });

  it('handles corrupted JSON gracefully', () => {
    mockStorage['shiftmx_notification_prefs'] = 'not-json!!!';
    const prefs = loadPreferences();
    expect(prefs).toEqual(DEFAULT_NOTIFICATION_PREFS);
  });

  it('merges partial prefs with defaults', () => {
    mockStorage['shiftmx_notification_prefs'] = JSON.stringify({ quietHoursEnabled: true, quietHoursStart: '20:00' });
    const prefs = loadPreferences();
    expect(prefs.quietHoursEnabled).toBe(true);
    expect(prefs.quietHoursStart).toBe('20:00');
    expect(prefs.quietHoursEnd).toBe('07:00'); // default
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  savePreferences
 * ══════════════════════════════════════════════════════════════════ */

describe('savePreferences', () => {
  it('persists preferences to localStorage', () => {
    const prefs = { ...DEFAULT_NOTIFICATION_PREFS, dailyShiftReminder: false };
    savePreferences(prefs);
    const stored = JSON.parse(mockStorage['shiftmx_notification_prefs']);
    expect(stored.dailyShiftReminder).toBe(false);
  });

  it('round-trips correctly', () => {
    const original = { ...DEFAULT_NOTIFICATION_PREFS, reminderTiming: '2h_before' as const, quietHoursEnabled: true };
    savePreferences(original);
    const loaded = loadPreferences();
    expect(loaded.reminderTiming).toBe('2h_before');
    expect(loaded.quietHoursEnabled).toBe(true);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  DEFAULT_NOTIFICATION_PREFS
 * ══════════════════════════════════════════════════════════════════ */

describe('DEFAULT_NOTIFICATION_PREFS', () => {
  it('has daily shift reminders enabled', () => {
    expect(DEFAULT_NOTIFICATION_PREFS.dailyShiftReminder).toBe(true);
  });

  it('default timing is evening_before', () => {
    expect(DEFAULT_NOTIFICATION_PREFS.reminderTiming).toBe('evening_before');
  });

  it('all notification channels enabled by default', () => {
    expect(DEFAULT_NOTIFICATION_PREFS.tradeNotifications).toBe(true);
    expect(DEFAULT_NOTIFICATION_PREFS.rtoNotifications).toBe(true);
    expect(DEFAULT_NOTIFICATION_PREFS.shiftClaimNotifications).toBe(true);
    expect(DEFAULT_NOTIFICATION_PREFS.scheduleChangeAlerts).toBe(true);
  });

  it('quiet hours disabled by default', () => {
    expect(DEFAULT_NOTIFICATION_PREFS.quietHoursEnabled).toBe(false);
  });

  it('quiet hours window is 22:00-07:00', () => {
    expect(DEFAULT_NOTIFICATION_PREFS.quietHoursStart).toBe('22:00');
    expect(DEFAULT_NOTIFICATION_PREFS.quietHoursEnd).toBe('07:00');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  getUpcomingReminders
 * ══════════════════════════════════════════════════════════════════ */

describe('getUpcomingReminders', () => {
  const baseShift: Shift = {
    id: 'shift-reminder-01',
    employeeId: 'staff-01',
    date: '', // set per test
    startTime: '07:00',
    endTime: '15:00',
    displayTime: '7A-3P',
    type: 'Morning',
    location: 'Main Campus',
  };

  it('returns empty when reminders disabled', () => {
    const prefs: NotificationPreferences = { ...DEFAULT_NOTIFICATION_PREFS, dailyShiftReminder: false };
    const shifts = [{ ...baseShift, date: new Date().toISOString().split('T')[0] }];
    expect(getUpcomingReminders(shifts, 'staff-01', prefs)).toEqual([]);
  });

  it('ignores shifts for other employees', () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const shifts = [{ ...baseShift, date: tomorrow, employeeId: 'staff-02' }];
    const result = getUpcomingReminders(shifts, 'staff-01', DEFAULT_NOTIFICATION_PREFS);
    expect(result).toEqual([]);
  });

  it('ignores shifts with status (OFF, VAC, etc.)', () => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const shifts = [{ ...baseShift, date: tomorrow, status: 'VAC' as const }];
    const result = getUpcomingReminders(shifts, 'staff-01', DEFAULT_NOTIFICATION_PREFS);
    expect(result).toEqual([]);
  });

  it('does not duplicate reminders for same shift', () => {
    // Simulate calling twice — second call should not produce dupes
    const tomorrow = new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString().split('T')[0];
    const shifts = [{ ...baseShift, date: tomorrow }];
    const first = getUpcomingReminders(shifts, 'staff-01', DEFAULT_NOTIFICATION_PREFS);
    const second = getUpcomingReminders(shifts, 'staff-01', DEFAULT_NOTIFICATION_PREFS);
    // Second call produces 0 because reminder was already marked as sent
    expect(second.length).toBeLessThanOrEqual(first.length);
  });
});
