/**
 * Test Fixtures — reusable mock data for all test suites.
 */
import { TradeStatus, type Employee, type Shift, type TradeRequest, type TimeOffRequest, type SwapConfig, type Notification } from '../../../types';

/* ── Employees ──────────────────────────────────────────────────────────── */

export const MOCK_MANAGER: Employee = {
  id: 'mgr-01',
  name: 'THOMPSON',
  role: 'MANAGER',
  group: 'MANAGEMENT',
  department: 'Radiology',
  avatar: '',
  skills: ['Management', 'Administration'],
  status: 'FT',
};

export const MOCK_LEAD: Employee = {
  id: 'lead-01',
  name: 'ESTRADA',
  role: 'LEAD',
  group: 'LEAD',
  department: 'Radiology',
  avatar: '',
  skills: ['Management', 'X-Ray'],
  status: 'FT',
};

export const MOCK_EMPLOYEE_A: Employee = {
  id: 'staff-01',
  name: 'BARELA',
  role: 'EMPLOYEE',
  group: 'STAFF',
  department: 'Radiology',
  avatar: '',
  skills: ['X-Ray'],
  status: 'FT',
};

export const MOCK_EMPLOYEE_B: Employee = {
  id: 'staff-02',
  name: 'BARILI',
  role: 'EMPLOYEE',
  group: 'STAFF',
  department: 'Radiology',
  avatar: '',
  skills: ['X-Ray'],
  status: 'FT',
};

export const MOCK_TRAVELER: Employee = {
  id: 'trav-01',
  name: 'DELOIS',
  role: 'TRAVELER',
  group: 'TRAVELER',
  department: 'Radiology',
  avatar: '',
  skills: ['X-Ray'],
  status: 'CONTRACT',
};

export const ALL_MOCK_EMPLOYEES = [MOCK_MANAGER, MOCK_LEAD, MOCK_EMPLOYEE_A, MOCK_EMPLOYEE_B, MOCK_TRAVELER];

/* ── Shifts ─────────────────────────────────────────────────────────────── */

export const MOCK_SHIFT_MORNING: Shift = {
  id: 'shift-morning-01',
  employeeId: 'staff-01',
  date: '2026-02-16',
  startTime: '07:00',
  endTime: '15:00',
  displayTime: '7A-3P',
  type: 'Morning',
  location: 'Main Campus',
  durationHours: 8,
};

export const MOCK_SHIFT_EVENING: Shift = {
  id: 'shift-evening-01',
  employeeId: 'staff-02',
  date: '2026-02-16',
  startTime: '15:00',
  endTime: '23:00',
  displayTime: '3P-11P',
  type: 'Evening',
  location: 'Main Campus',
  durationHours: 8,
};

export const MOCK_SHIFT_NIGHT: Shift = {
  id: 'shift-night-01',
  employeeId: 'staff-01',
  date: '2026-02-17',
  startTime: '23:00',
  endTime: '07:00',
  displayTime: '11P-7A',
  type: 'Night',
  location: 'Main Campus',
  durationHours: 8,
};

export const MOCK_FREE_SHIFT: Shift = {
  id: 'shift-free-01',
  employeeId: 'unassigned',
  date: '2026-02-18',
  startTime: '07:00',
  endTime: '15:00',
  displayTime: '7A-3P',
  type: 'Morning',
  location: 'Main Campus',
  durationHours: 8,
};

export const MOCK_HOLIDAY_SHIFT: Shift = {
  id: 'shift-holiday-01',
  employeeId: 'staff-01',
  date: '2026-07-04',
  startTime: '07:00',
  endTime: '15:00',
  displayTime: '7A-3P',
  type: 'Morning',
  status: 'HOLIDAY',
  location: 'Main Campus',
  durationHours: 8,
};

export const MOCK_CLAIMED_SHIFT: Shift = {
  ...MOCK_FREE_SHIFT,
  id: 'shift-claimed-01',
  claimedBy: 'staff-01',
};

export const ALL_MOCK_SHIFTS = [MOCK_SHIFT_MORNING, MOCK_SHIFT_EVENING, MOCK_SHIFT_NIGHT, MOCK_FREE_SHIFT, MOCK_HOLIDAY_SHIFT];

/* ── Trade Requests ─────────────────────────────────────────────────────── */

export const MOCK_TRADE_PROPOSED: TradeRequest = {
  id: 'trade-01',
  initiatorId: 'staff-01',
  targetShiftId: 'shift-evening-01',
  initiatorShiftId: 'shift-morning-01',
  targetEmployeeId: 'staff-02',
  status: TradeStatus.PROPOSED,
  timestamp: Date.now(),
};

export const MOCK_TRADE_ACCEPTED: TradeRequest = {
  ...MOCK_TRADE_PROPOSED,
  id: 'trade-02',
  status: TradeStatus.ACCEPTED_BY_B,
};

export const MOCK_TRADE_APPROVED: TradeRequest = {
  ...MOCK_TRADE_PROPOSED,
  id: 'trade-03',
  status: TradeStatus.APPROVED_BY_MANAGER,
};

export const MOCK_TRADE_REJECTED: TradeRequest = {
  ...MOCK_TRADE_PROPOSED,
  id: 'trade-04',
  status: TradeStatus.REJECTED_BY_B,
};

/* ── Time Off Requests ──────────────────────────────────────────────────── */

export const MOCK_RTO_PENDING: TimeOffRequest = {
  id: 'rto-01',
  employeeId: 'staff-01',
  type: 'PTO',
  startDate: '2026-03-01',
  endDate: '2026-03-03',
  reason: 'Family vacation',
  status: 'PENDING',
  timestamp: Date.now(),
};

export const MOCK_RTO_APPROVED: TimeOffRequest = {
  ...MOCK_RTO_PENDING,
  id: 'rto-02',
  status: 'APPROVED',
};

/* ── Notifications ──────────────────────────────────────────────────────── */

export const MOCK_NOTIFICATION: Notification = {
  id: 'notif-01',
  recipientId: 'staff-01',
  title: 'Trade Proposed',
  message: 'BARILI wants to trade shifts with you.',
  type: 'TRADE_PROPOSAL',
  tradeId: 'trade-01',
  read: false,
  timestamp: Date.now(),
};

export const MOCK_NOTIFICATION_READ: Notification = {
  ...MOCK_NOTIFICATION,
  id: 'notif-02',
  read: true,
};

/* ── Swap Config ────────────────────────────────────────────────────────── */

export const MOCK_SWAP_CONFIG: SwapConfig = {
  minLeadTimeHours: 24,
  allowHolidaySwaps: false,
  allowCrossGroupSwaps: true,
  nonTradableLocations: ['On-Call'],
  tradeApprovalMode: 'manual',
  rtoApprovalMode: 'manager_only',
  payPeriodType: 'biweekly',
  payPeriodAnchor: '2026-01-05',
  allowSameDayTrades: false,
  maxTradesPerPeriod: 0,
  minRestHours: 8,
  maxHoursPerDay: 16,
  holidaySignupEnabled: false,
  holidaySignupDeadlineHours: 72,
  blackoutDates: [],
  allowGiveAways: true,
  giveAwayApprovalRequired: false,
  giveAwayMinLeadHours: 24,
  maxGiveAwaysPerPeriod: 0,
  allowPartialCoverage: true,
  partialShiftMinHours: 2,
  lateArrivalGraceMinutes: 15,
  requireReasonForGiveAway: false,
  onCallAutoActivateAllowed: false,
  calloutRequiresCoverage: true,
};

export const MOCK_SWAP_CONFIG_AUTO: SwapConfig = {
  ...MOCK_SWAP_CONFIG,
  tradeApprovalMode: 'auto',
};

export const MOCK_SWAP_CONFIG_HYBRID: SwapConfig = {
  ...MOCK_SWAP_CONFIG,
  tradeApprovalMode: 'hybrid',
};

export const MOCK_SWAP_CONFIG_RESTRICTIVE: SwapConfig = {
  ...MOCK_SWAP_CONFIG,
  allowHolidaySwaps: false,
  allowCrossGroupSwaps: false,
  allowSameDayTrades: false,
  maxTradesPerPeriod: 2,
  minRestHours: 11,
  maxHoursPerDay: 12,
  blackoutDates: ['2026-07-04', '2026-12-25'],
};

/* ── DB Row Fixtures (raw Supabase format) ──────────────────────────────── */

export const DB_EMPLOYEE_ROW = {
  id: 'staff-01',
  name: 'BARELA',
  role: 'EMPLOYEE',
  group_name: 'STAFF',
  department: 'Radiology',
  avatar_url: 'https://example.com/avatar.jpg',
  skills: ['X-Ray'],
  employment_status: 'FT',
};

export const DB_SHIFT_ROW = {
  id: 'shift-morning-01',
  employee_id: 'staff-01',
  date: '2026-02-16',
  start_time: '07:00',
  end_time: '15:00',
  display_time: '7A-3P',
  code: 'VSC',
  type: 'Morning',
  status: null,
  location: 'Main Campus',
  notes: null,
  availability_status: null,
  claimed_by: null,
  source_system: null,
  external_id: null,
  department: 'Radiology',
  pay_code: 'REG',
  duration_hours: 8,
  imported_at: null,
};

export const DB_TRADE_ROW = {
  id: 'trade-01',
  initiator_id: 'staff-01',
  target_shift_id: 'shift-evening-01',
  initiator_shift_id: 'shift-morning-01',
  target_employee_id: 'staff-02',
  status: 'PROPOSED',
  created_at: new Date().toISOString(),
  ai_analysis: null,
};

export const DB_NOTIFICATION_ROW = {
  id: 'notif-01',
  recipient_id: 'staff-01',
  title: 'Trade Proposed',
  message: 'BARILI wants to trade shifts with you.',
  type: 'TRADE_PROPOSAL',
  trade_id: 'trade-01',
  read: false,
  created_at: new Date().toISOString(),
};

export const DB_TIMEOFF_ROW = {
  id: 'rto-01',
  employee_id: 'staff-01',
  type: 'PTO',
  start_date: '2026-03-01',
  end_date: '2026-03-03',
  reason: 'Family vacation',
  status: 'PENDING',
  created_at: new Date().toISOString(),
};

export const DB_SWAP_CONFIG_ROW = {
  department: 'Radiology',
  min_lead_time_hours: 24,
  allow_holiday_swaps: false,
  allow_cross_group_swaps: true,
  non_tradable_locations: ['On-Call'],
  trade_approval_mode: 'manual',
  rto_approval_mode: 'manager_only',
  pay_period_type: 'biweekly',
  pay_period_anchor: '2026-01-05',
  allow_same_day_trades: false,
  max_trades_per_period: 0,
  min_rest_hours: 8,
  max_hours_per_day: 16,
  holiday_signup_enabled: false,
  holiday_signup_deadline_hours: 72,
  blackout_dates: [],
};
