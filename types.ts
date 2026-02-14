
export type Role = 'EMPLOYEE' | 'MANAGER' | 'LEAD' | 'CI' | 'TRAVELER' | 'PER_DIEM';
export type EmploymentStatus = 'FT' | 'PT' | 'CONTRACT';

export interface Employee {
  id: string;
  name: string;
  role: Role;
  group: string; // Traveler, Evening, Nights, CI, Lead, Per Diem, Half Code, etc.
  department: string;
  avatar: string;
  skills: string[];
  status: EmploymentStatus;
}

export type AvailabilityStatus = 'OPEN' | 'BUSY' | 'NONE';

export interface Shift {
  id: string;
  employeeId: string; // "unassigned" for free shifts
  date: string; // ISO format
  startTime?: string; // e.g. "08:00"
  endTime?: string; // e.g. "16:00"
  displayTime?: string; // e.g. "8:30-5P"
  code?: string; // e.g. "VSC", "MPC", "DTN/VMC"
  type: 'Morning' | 'Day' | 'Evening' | 'Night' | 'Special';
  status?: 'HOLIDAY' | 'OFF' | 'VAC' | 'SL' | 'LOA' | 'ORIENTATION' | 'CONTRACT_END';
  location: string;
  notes?: string;
  availabilityStatus?: AvailabilityStatus;
  claimedBy?: string;
  // Interop fields for external scheduling systems
  sourceSystem?: string;       // e.g. 'kronos', 'qgenda', 'csv', 'manual'
  externalId?: string;         // ID from the source scheduling system
  department?: string;         // Shift-level dept (may differ from employee dept)
  payCode?: string;            // Pay code from source (REG, OT, HOL, etc.)
  durationHours?: number;      // Duration when start/end not available
  importedAt?: string;         // ISO timestamp of import
}

export type TradeApprovalMode = 'manual' | 'auto' | 'hybrid';
export type RTOApprovalMode = 'manager_only' | 'lead_or_manager';
export type PayPeriodType = 'weekly' | 'biweekly' | 'semimonthly' | 'monthly';

export interface SwapConfig {
  minLeadTimeHours: number;
  allowHolidaySwaps: boolean;
  allowCrossGroupSwaps: boolean;
  nonTradableLocations: string[];
  // Governance expansion
  tradeApprovalMode: TradeApprovalMode;
  rtoApprovalMode: RTOApprovalMode;
  payPeriodType: PayPeriodType;
  payPeriodAnchor: string;          // ISO date string
  allowSameDayTrades: boolean;
  maxTradesPerPeriod: number;       // 0 = unlimited
  minRestHours: number;
  maxHoursPerDay: number;
  holidaySignupEnabled: boolean;
  holidaySignupDeadlineHours: number;
  blackoutDates: string[];          // ISO date strings
}

export enum TradeStatus {
  PROPOSED = 'PROPOSED',
  ACCEPTED_BY_B = 'ACCEPTED_BY_B',
  REJECTED_BY_B = 'REJECTED_BY_B',
  APPROVED_BY_MANAGER = 'APPROVED_BY_MANAGER',
  REJECTED_BY_MANAGER = 'REJECTED_BY_MANAGER',
  AUTO_APPROVED = 'AUTO_APPROVED',
  AUTO_DENIED = 'AUTO_DENIED',
}

export interface TradeRequest {
  id: string;
  initiatorId: string; // Employee A
  targetShiftId: string; // The shift A wants from B
  initiatorShiftId: string; // The shift A offers in return
  targetEmployeeId: string; // Employee B
  status: TradeStatus;
  timestamp: number;
  aiAnalysis?: string;
}

export interface TradeOverride {
  id: string;
  tradeId: string;
  overriddenBy: string;
  originalStatus: string;
  newStatus: string;
  reason: string;
  createdAt: string;
}

export type HolidaySignupStatus = 'PENDING' | 'ASSIGNED' | 'PASSED';

export interface HolidaySignup {
  id: string;
  shiftId: string;
  employeeId: string;
  priorityRank: number;
  status: HolidaySignupStatus;
  createdAt: string;
}

export type TimeOffType = 'VACATION' | 'FMLA' | 'PTO' | 'UTO' | 'SL' | 'JURY_DUTY' | 'BEREAVEMENT';

export interface TimeOffRequest {
  id: string;
  employeeId: string;
  type: TimeOffType;
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'DENIED';
  timestamp: number;
}

export interface Notification {
  id: string;
  recipientId: string;
  message: string;
  title: string;
  type: 'TRADE_PROPOSAL' | 'TRADE_UPDATE' | 'MANAGER_ACTION' | 'RTO_UPDATE' | 'SHIFT_CLAIM' | 'SHIFT_REMINDER';
  tradeId?: string;
  read: boolean;
  timestamp: number;
}

export interface NotificationPreferences {
  dailyShiftReminder: boolean;
  reminderTiming: 'evening_before' | '2h_before' | '1h_before' | '30m_before';
  tradeNotifications: boolean;
  rtoNotifications: boolean;
  shiftClaimNotifications: boolean;
  scheduleChangeAlerts: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string; // HH:mm
  quietHoursEnd: string;   // HH:mm
}
