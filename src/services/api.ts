/**
 * API service layer — typed wrappers around Supabase queries.
 * Used by React Query hooks for data fetching and mutations.
 *
 * Once you run `npx supabase gen types`, replace the inline DB interfaces
 * below with imports from src/types/database.ts.
 */
import { supabase } from '../lib/supabase';
import type { Employee, Shift, TradeRequest, TimeOffRequest, SwapConfig, Notification, HolidaySignup } from '../../types';

/* eslint-disable @typescript-eslint/no-explicit-any */
// Using `any` for Supabase row types until real types are generated.
// After `supabase gen types`, replace with proper Database['public']['Tables'][T]['Row'].
type DbRow = any;

// --- Mappers: DB row → App type ---

function mapEmployee(row: DbRow): Employee {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    group: row.group_name,
    department: row.department,
    avatar: row.avatar_url || '',
    skills: row.skills,
    status: row.employment_status,
  };
}

function mapShift(row: DbRow): Shift {
  return {
    id: row.id,
    employeeId: row.employee_id,
    date: row.date,
    startTime: row.start_time || undefined,
    endTime: row.end_time || undefined,
    displayTime: row.display_time || undefined,
    code: row.code || undefined,
    type: row.type,
    status: row.status || undefined,
    location: row.location,
    notes: row.notes || undefined,
    availabilityStatus: row.availability_status || undefined,
    claimedBy: row.claimed_by || undefined,
    sourceSystem: row.source_system || undefined,
    externalId: row.external_id || undefined,
    department: row.department || undefined,
    payCode: row.pay_code || undefined,
    durationHours: row.duration_hours != null ? Number(row.duration_hours) : undefined,
    importedAt: row.imported_at || undefined,
  };
}

function mapTradeRequest(row: DbRow): TradeRequest {
  return {
    id: row.id,
    initiatorId: row.initiator_id,
    targetShiftId: row.target_shift_id,
    initiatorShiftId: row.initiator_shift_id,
    targetEmployeeId: row.target_employee_id,
    status: row.status as TradeRequest['status'],
    timestamp: new Date(row.created_at).getTime(),
    aiAnalysis: row.ai_analysis || undefined,
  };
}

function mapTimeOffRequest(row: DbRow): TimeOffRequest {
  return {
    id: row.id,
    employeeId: row.employee_id,
    type: row.type,
    startDate: row.start_date,
    endDate: row.end_date,
    reason: row.reason,
    status: row.status,
    timestamp: new Date(row.created_at).getTime(),
  };
}

function mapNotification(row: DbRow): Notification {
  return {
    id: row.id,
    recipientId: row.recipient_id,
    message: row.message,
    title: row.title,
    type: row.type,
    tradeId: row.trade_id || undefined,
    read: row.read,
    timestamp: new Date(row.created_at).getTime(),
  };
}

function mapSwapConfig(row: DbRow): SwapConfig {
  return {
    minLeadTimeHours: row.min_lead_time_hours,
    allowHolidaySwaps: row.allow_holiday_swaps,
    allowCrossGroupSwaps: row.allow_cross_group_swaps,
    nonTradableLocations: row.non_tradable_locations,
    tradeApprovalMode: row.trade_approval_mode || 'manual',
    rtoApprovalMode: row.rto_approval_mode || 'manager_only',
    payPeriodType: row.pay_period_type || 'biweekly',
    payPeriodAnchor: row.pay_period_anchor || '2026-01-05',
    allowSameDayTrades: row.allow_same_day_trades ?? false,
    maxTradesPerPeriod: row.max_trades_per_period ?? 0,
    minRestHours: row.min_rest_hours ?? 8,
    maxHoursPerDay: row.max_hours_per_day ?? 16,
    holidaySignupEnabled: row.holiday_signup_enabled ?? false,
    holidaySignupDeadlineHours: row.holiday_signup_deadline_hours ?? 72,
    blackoutDates: row.blackout_dates || [],
  };
}

// --- Employees ---

export async function fetchEmployees(): Promise<Employee[]> {
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .order('name');
  if (error) throw new Error(`Failed to fetch employees: ${error.message}`);
  return (data || []).map(mapEmployee);
}

export async function fetchEmployee(id: string): Promise<Employee> {
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .eq('id', id)
    .single();
  if (error) throw new Error(`Failed to fetch employee: ${error.message}`);
  return mapEmployee(data);
}

// --- Shifts ---

export async function fetchShifts(dateRange?: { start: string; end: string }): Promise<Shift[]> {
  let query = supabase.from('shifts').select('*').order('date');
  if (dateRange) {
    query = query.gte('date', dateRange.start).lte('date', dateRange.end);
  }
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch shifts: ${error.message}`);
  return (data || []).map(mapShift);
}

export async function fetchFreeShifts(): Promise<Shift[]> {
  const { data, error } = await supabase
    .from('shifts')
    .select('*')
    .eq('employee_id', 'unassigned')
    .order('date');
  if (error) throw new Error(`Failed to fetch free shifts: ${error.message}`);
  return (data || []).map(mapShift);
}

export async function updateShift(id: string, updates: Partial<Shift>): Promise<Shift> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.employeeId !== undefined) dbUpdates.employee_id = updates.employeeId;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
  if (updates.availabilityStatus !== undefined) dbUpdates.availability_status = updates.availabilityStatus;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.claimedBy !== undefined) dbUpdates.claimed_by = updates.claimedBy || null;

  const { data, error } = await supabase
    .from('shifts')
    .update(dbUpdates)
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Failed to update shift: ${error.message}`);
  return mapShift(data);
}

// --- Trades ---

export async function fetchTrades(): Promise<TradeRequest[]> {
  const { data, error } = await supabase
    .from('trade_requests')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch trades: ${error.message}`);
  return (data || []).map(mapTradeRequest);
}

export async function createTrade(trade: Omit<TradeRequest, 'id' | 'timestamp'>): Promise<TradeRequest> {
  const { data, error } = await supabase
    .from('trade_requests')
    .insert({
      initiator_id: trade.initiatorId,
      target_shift_id: trade.targetShiftId,
      initiator_shift_id: trade.initiatorShiftId,
      target_employee_id: trade.targetEmployeeId,
      status: trade.status,
      ai_analysis: trade.aiAnalysis || null,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create trade: ${error.message}`);
  return mapTradeRequest(data);
}

export async function updateTradeStatus(id: string, status: TradeRequest['status']): Promise<TradeRequest> {
  const { data, error } = await supabase
    .from('trade_requests')
    .update({ status })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Failed to update trade: ${error.message}`);
  return mapTradeRequest(data);
}

// --- Time Off ---

export async function fetchTimeOffRequests(employeeId?: string): Promise<TimeOffRequest[]> {
  let query = supabase.from('time_off_requests').select('*').order('created_at', { ascending: false });
  if (employeeId) {
    query = query.eq('employee_id', employeeId);
  }
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch time-off requests: ${error.message}`);
  return (data || []).map(mapTimeOffRequest);
}

export async function createTimeOffRequest(request: Omit<TimeOffRequest, 'id' | 'timestamp'>): Promise<TimeOffRequest> {
  const { data, error } = await supabase
    .from('time_off_requests')
    .insert({
      employee_id: request.employeeId,
      type: request.type,
      start_date: request.startDate,
      end_date: request.endDate,
      reason: request.reason,
      status: request.status,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create time-off request: ${error.message}`);
  return mapTimeOffRequest(data);
}

// --- Notifications ---

export async function fetchNotifications(recipientId: string): Promise<Notification[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('recipient_id', recipientId)
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch notifications: ${error.message}`);
  return (data || []).map(mapNotification);
}

export async function createNotification(notification: Omit<Notification, 'id' | 'timestamp'>): Promise<Notification> {
  const { data, error } = await supabase
    .from('notifications')
    .insert({
      recipient_id: notification.recipientId,
      message: notification.message,
      title: notification.title,
      type: notification.type,
      trade_id: notification.tradeId || null,
      read: notification.read,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create notification: ${error.message}`);
  return mapNotification(data);
}

export async function markNotificationRead(id: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ read: true })
    .eq('id', id);
  if (error) throw new Error(`Failed to mark notification as read: ${error.message}`);
}

// --- Swap Config ---

export async function fetchSwapConfig(department: string): Promise<SwapConfig> {
  const { data, error } = await supabase
    .from('swap_config')
    .select('*')
    .eq('department', department)
    .single();
  if (error) {
    // Return defaults if no config exists
    return DEFAULT_SWAP_CONFIG;
  }
  return mapSwapConfig(data);
}

export const DEFAULT_SWAP_CONFIG: SwapConfig = {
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
};

// --- Holiday Signups ---

export async function fetchHolidaySignups(shiftId?: string): Promise<HolidaySignup[]> {
  let query = supabase.from('holiday_signups').select('*').order('priority_rank');
  if (shiftId) query = query.eq('shift_id', shiftId);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch holiday signups: ${error.message}`);
  return (data || []).map((row: DbRow) => ({
    id: row.id,
    shiftId: row.shift_id,
    employeeId: row.employee_id,
    priorityRank: row.priority_rank,
    status: row.status,
    createdAt: row.created_at,
  }));
}

export async function createHolidaySignup(shiftId: string, employeeId: string): Promise<HolidaySignup> {
  const { data, error } = await supabase
    .from('holiday_signups')
    .insert({ shift_id: shiftId, employee_id: employeeId })
    .select()
    .single();
  if (error) throw new Error(`Failed to create holiday signup: ${error.message}`);
  return { id: data.id, shiftId: data.shift_id, employeeId: data.employee_id, priorityRank: data.priority_rank, status: data.status, createdAt: data.created_at };
}

export async function updateHolidaySignup(id: string, status: 'ASSIGNED' | 'PASSED'): Promise<void> {
  const { error } = await supabase
    .from('holiday_signups')
    .update({ status })
    .eq('id', id);
  if (error) throw new Error(`Failed to update holiday signup: ${error.message}`);
}

// --- Trade Overrides ---

export async function createTradeOverride(override: { tradeId: string; overriddenBy: string; originalStatus: string; newStatus: string; reason: string }): Promise<void> {
  const { error } = await supabase
    .from('trade_overrides')
    .insert({
      trade_id: override.tradeId,
      overridden_by: override.overriddenBy,
      original_status: override.originalStatus,
      new_status: override.newStatus,
      reason: override.reason,
    });
  if (error) throw new Error(`Failed to create trade override: ${error.message}`);
}

export async function updateSwapConfig(department: string, config: SwapConfig): Promise<SwapConfig> {
  const { data, error } = await supabase
    .from('swap_config')
    .upsert({
      department,
      min_lead_time_hours: config.minLeadTimeHours,
      allow_holiday_swaps: config.allowHolidaySwaps,
      allow_cross_group_swaps: config.allowCrossGroupSwaps,
      non_tradable_locations: config.nonTradableLocations,
      trade_approval_mode: config.tradeApprovalMode,
      rto_approval_mode: config.rtoApprovalMode,
      pay_period_type: config.payPeriodType,
      pay_period_anchor: config.payPeriodAnchor,
      allow_same_day_trades: config.allowSameDayTrades,
      max_trades_per_period: config.maxTradesPerPeriod,
      min_rest_hours: config.minRestHours,
      max_hours_per_day: config.maxHoursPerDay,
      holiday_signup_enabled: config.holidaySignupEnabled,
      holiday_signup_deadline_hours: config.holidaySignupDeadlineHours,
      blackout_dates: config.blackoutDates,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to update swap config: ${error.message}`);
  return mapSwapConfig(data);
}

// --- Time Off Status ---

export async function updateTimeOffStatus(id: string, status: 'APPROVED' | 'DENIED'): Promise<TimeOffRequest> {
  const { data, error } = await supabase
    .from('time_off_requests')
    .update({ status })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Failed to update time-off request: ${error.message}`);
  return mapTimeOffRequest(data);
}

// --- AI Analysis (via Supabase Edge Function) ---

export async function analyzeTradeConflictViaApi(
  initiatorId: string,
  targetEmployeeId: string,
  initiatorShiftId: string,
  targetShiftId: string
): Promise<{ status: string; reasoning: string }> {
  const { data, error } = await supabase.functions.invoke('analyze-trade', {
    body: { initiatorId, targetEmployeeId, initiatorShiftId, targetShiftId },
  });

  if (error) {
    return { status: 'WARNING', reasoning: 'Automated analysis unavailable. Manual review required.' };
  }

  return data as { status: string; reasoning: string };
}

// --- Org Provisioning ---

export async function provisionOrg(orgName: string, planId: string): Promise<{ orgId: string; slug: string }> {
  const { data, error } = await supabase.functions.invoke('provision-org', {
    body: { orgName, planId },
  });
  if (error) throw new Error(`Failed to provision organization: ${error.message}`);
  return data as { orgId: string; slug: string };
}

// --- Stripe Checkout ---

export async function createCheckoutSession(
  planId: string,
  annual: boolean,
  seats: number
): Promise<{ url: string }> {
  const { data, error } = await supabase.functions.invoke('create-checkout', {
    body: { planId, annual, seats },
  });
  if (error) throw new Error(`Failed to create checkout session: ${error.message}`);
  return data as { url: string };
}

// --- Billing Portal ---

export async function openBillingPortal(): Promise<{ url: string }> {
  const { data, error } = await supabase.functions.invoke('billing-portal');
  if (error) throw new Error(`Failed to open billing portal: ${error.message}`);
  return data as { url: string };
}

// --- Org Invitations ---

export async function inviteMember(email: string, role: string = 'EMPLOYEE'): Promise<{ invitationId: string }> {
  const { data, error } = await supabase.functions.invoke('invite-member', {
    body: { email, role },
  });
  if (error) throw new Error(`Failed to send invitation: ${error.message}`);
  return data as { invitationId: string };
}

export async function fetchInvitations(): Promise<Array<{
  id: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
}>> {
  const { data, error } = await supabase
    .from('org_invitations')
    .select('id, email, role, status, created_at')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch invitations: ${error.message}`);
  return data || [];
}

// --- Server-side Notifications ---

export async function sendServerNotification(
  recipientId: string,
  type: string,
  title: string,
  message: string,
  tradeId?: string
): Promise<void> {
  const { error } = await supabase.functions.invoke('send-notification', {
    body: { recipientId, type, title, message, tradeId },
  });
  if (error) {
    console.warn('Failed to send server notification:', error.message);
  }
}

// --- Audit Log ---

/** Fire-and-forget audit log write. Never throws — warns on failure. */
export async function writeAuditLog(entry: {
  actorId: string;
  action: string;
  entityType: string;
  entityId: string;
  details?: Record<string, unknown>;
}): Promise<void> {
  try {
    const { error } = await supabase.from('audit_log').insert({
      actor_id: entry.actorId,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId,
      details: entry.details ?? {},
    });
    if (error) console.warn('[audit_log] write failed:', error.message);
  } catch (err) {
    console.warn('[audit_log] unexpected error:', err);
  }
}
