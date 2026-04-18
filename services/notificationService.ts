import type { NotificationPreferences, Shift } from '../types';

/* ── Default preferences ─────────────────────────────────── */

export const DEFAULT_NOTIFICATION_PREFS: NotificationPreferences = {
  dailyShiftReminder: true,
  reminderTiming: 'evening_before',
  tradeNotifications: true,
  rtoNotifications: true,
  shiftClaimNotifications: true,
  scheduleChangeAlerts: true,
  quietHoursEnabled: false,
  quietHoursStart: '22:00',
  quietHoursEnd: '07:00',
  deadlineAlerts: true,
  equipmentAlerts: true,
  meetingReminders: true,
  calloutAlerts: true,
};

/* ── LocalStorage persistence ────────────────────────────── */

const PREFS_KEY = 'shiftmx_notification_prefs';

export function loadPreferences(): NotificationPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_NOTIFICATION_PREFS;
    return { ...DEFAULT_NOTIFICATION_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function savePreferences(prefs: NotificationPreferences): void {
  localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
}

/* ── Reminder tracking (avoid duplicate reminders) ───────── */

const SENT_KEY = 'shiftmx_sent_reminders';

function getSentReminders(): Set<string> {
  try {
    const raw = localStorage.getItem(SENT_KEY);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch {
    return new Set();
  }
}

function markReminderSent(key: string): void {
  const sent = getSentReminders();
  sent.add(key);
  // Keep only last 200 entries to avoid unbounded growth
  const arr = [...sent];
  localStorage.setItem(SENT_KEY, JSON.stringify(arr.slice(-200)));
}

/* ── Shift reminder check ────────────────────────────────── */

export interface PendingReminder {
  shiftId: string;
  date: string;
  displayTime: string;
  type: string;
  location: string;
  message: string;
}

/**
 * Checks which upcoming shifts need a reminder notification based on
 * the user's preferences and current time.
 */
export function getUpcomingReminders(
  shifts: Shift[],
  employeeId: string,
  prefs: NotificationPreferences,
): PendingReminder[] {
  if (!prefs.dailyShiftReminder) return [];

  const now = new Date();
  const sent = getSentReminders();
  const reminders: PendingReminder[] = [];

  // Filter to this employee's active shifts
  const myShifts = shifts.filter(
    s => s.employeeId === employeeId && !s.status && s.date,
  );

  for (const shift of myShifts) {
    const shiftDate = new Date(shift.date + 'T00:00:00');
    const reminderKey = `${shift.id}_${prefs.reminderTiming}`;

    // Skip if already sent
    if (sent.has(reminderKey)) continue;

    // Calculate when the reminder should fire
    const triggerTime = getReminderTriggerTime(shiftDate, shift, prefs.reminderTiming);
    if (!triggerTime) continue;

    // Check if we're in the reminder window (trigger time ≤ now < shift start)
    if (now >= triggerTime && now < shiftDate) {
      // Respect quiet hours
      if (prefs.quietHoursEnabled && isInQuietHours(now, prefs.quietHoursStart, prefs.quietHoursEnd)) {
        continue;
      }

      markReminderSent(reminderKey);

      const timingLabel = TIMING_LABELS[prefs.reminderTiming];
      reminders.push({
        shiftId: shift.id,
        date: shift.date,
        displayTime: shift.displayTime || shift.type,
        type: shift.type,
        location: shift.location,
        message: `Reminder: You have a ${shift.type} shift ${timingLabel} at ${shift.location}. ${shift.displayTime ? `Time: ${shift.displayTime}` : ''}`.trim(),
      });
    }
  }

  return reminders;
}

/* ── Helpers ──────────────────────────────────────────────── */

const TIMING_LABELS: Record<NotificationPreferences['reminderTiming'], string> = {
  evening_before: 'tomorrow',
  '2h_before': 'in 2 hours',
  '1h_before': 'in 1 hour',
  '30m_before': 'in 30 minutes',
};

function getReminderTriggerTime(
  shiftDate: Date,
  shift: Shift,
  timing: NotificationPreferences['reminderTiming'],
): Date | null {
  // Determine shift start time
  let startHour = 0;
  if (shift.startTime) {
    const [h] = shift.startTime.split(':').map(Number);
    startHour = h;
  } else {
    // Infer from type
    switch (shift.type) {
      case 'Morning': startHour = 6; break;
      case 'Day': startHour = 8; break;
      case 'Evening': startHour = 15; break;
      case 'Night': startHour = 19; break;
      default: startHour = 8;
    }
  }

  const shiftStart = new Date(shiftDate);
  shiftStart.setHours(startHour, 0, 0, 0);

  switch (timing) {
    case 'evening_before': {
      const trigger = new Date(shiftDate);
      trigger.setDate(trigger.getDate() - 1);
      trigger.setHours(20, 0, 0, 0); // 8 PM the night before
      return trigger;
    }
    case '2h_before':
      return new Date(shiftStart.getTime() - 2 * 60 * 60 * 1000);
    case '1h_before':
      return new Date(shiftStart.getTime() - 1 * 60 * 60 * 1000);
    case '30m_before':
      return new Date(shiftStart.getTime() - 30 * 60 * 1000);
    default:
      return null;
  }
}

function isInQuietHours(now: Date, start: string, end: string): boolean {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const startMinutes = sh * 60 + sm;
  const endMinutes = eh * 60 + em;

  if (startMinutes <= endMinutes) {
    // Same-day range (e.g. 09:00 – 17:00)
    return nowMinutes >= startMinutes && nowMinutes < endMinutes;
  }
  // Overnight range (e.g. 22:00 – 07:00)
  return nowMinutes >= startMinutes || nowMinutes < endMinutes;
}
