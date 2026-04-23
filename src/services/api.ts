/**
 * API service layer — typed wrappers around Supabase queries.
 * Used by React Query hooks for data fetching and mutations.
 *
 * Once you run `npx supabase gen types`, replace the inline DB interfaces
 * below with imports from src/types/database.ts.
 */
import { supabase } from '../lib/supabase';
import type { Employee, Shift, TradeRequest, TimeOffRequest, SwapConfig, Notification, HolidaySignup,
  Equipment, ServiceRequest, ServiceRequestComment, Callout, OnCallAssignment,
  Meeting, MeetingAttendee, BreakSchedule, EmployeeDeadline,
  School, Student, StudentPairing, StudentCompetency,
  BulletinPost, BulletinAck, BulletinReaction, BulletinComment,
  StockAlert, StockAlertSeverity, Modality,
  SocialRoom, SocialRoomType, SocialPost, SocialPostKind,
  SocialReaction, SocialReactionEmoji, SocialMembership, SocialReport,
  TimeLogEntry, TimeLogKind, TimeLogStatus,
  EquipmentUpdate, EquipmentPostPolicy, EquipmentPostMode,
  Resource, ResourceKind, ResourceStatus } from '../../types';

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
    coverageKind: row.coverage_kind || undefined,
    giveAwayBy: row.give_away_by || undefined,
    giveAwayReason: row.give_away_reason || undefined,
    partialStartTime: row.partial_start_time || undefined,
    partialEndTime: row.partial_end_time || undefined,
    approvalStatus: row.approval_status || undefined,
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
    allowGiveAways: row.allow_give_aways ?? true,
    giveAwayApprovalRequired: row.give_away_approval_required ?? false,
    giveAwayMinLeadHours: row.give_away_min_lead_hours ?? 24,
    maxGiveAwaysPerPeriod: row.max_give_aways_per_period ?? 0,
    allowPartialCoverage: row.allow_partial_coverage ?? true,
    partialShiftMinHours: row.partial_shift_min_hours ?? 2,
    lateArrivalGraceMinutes: row.late_arrival_grace_minutes ?? 15,
    requireReasonForGiveAway: row.require_reason_for_give_away ?? false,
    onCallAutoActivateAllowed: row.on_call_auto_activate_allowed ?? false,
    calloutRequiresCoverage: row.callout_requires_coverage ?? true,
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
  if (updates.coverageKind !== undefined) dbUpdates.coverage_kind = updates.coverageKind;
  if (updates.giveAwayBy !== undefined) dbUpdates.give_away_by = updates.giveAwayBy || null;
  if (updates.giveAwayReason !== undefined) dbUpdates.give_away_reason = updates.giveAwayReason || null;
  if (updates.partialStartTime !== undefined) dbUpdates.partial_start_time = updates.partialStartTime || null;
  if (updates.partialEndTime !== undefined) dbUpdates.partial_end_time = updates.partialEndTime || null;
  if (updates.approvalStatus !== undefined) dbUpdates.approval_status = updates.approvalStatus || null;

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

// ═══════════════════════════════════════════════════════════════
// Department Hub Expansion — Equipment, Callouts, On-Call,
// Meetings, Breaks, Deadlines, School relations
// ═══════════════════════════════════════════════════════════════

// --- Mappers ---

function mapEquipment(row: DbRow): Equipment {
  return {
    id: row.id, name: row.name, assetTag: row.asset_tag || undefined,
    modality: row.modality, location: row.location, roomNumber: row.room_number || undefined,
    manufacturer: row.manufacturer || undefined, model: row.model || undefined,
    serialNumber: row.serial_number || undefined, status: row.status,
    notes: row.notes || undefined, lastService: row.last_service || undefined,
    nextPmDue: row.next_pm_due || undefined,
  };
}

function mapServiceRequest(row: DbRow): ServiceRequest {
  return {
    id: row.id, equipmentId: row.equipment_id || undefined,
    equipmentRef: row.equipment_ref || undefined,
    referenceNumber: row.reference_number || undefined,
    reportedBy: row.reported_by,
    assignedTo: row.assigned_to || undefined, title: row.title,
    description: row.description, priority: row.priority, status: row.status,
    biomedTicket: row.biomed_ticket || undefined, vendorRef: row.vendor_ref || undefined,
    resolution: row.resolution || undefined, resolvedAt: row.resolved_at || undefined,
    createdAt: row.created_at,
  };
}

function mapCallout(row: DbRow): Callout {
  return {
    id: row.id, employeeId: row.employee_id, shiftId: row.shift_id || undefined,
    type: row.type, date: row.date, reportedAt: row.reported_at,
    reportedBy: row.reported_by || undefined,
    coverageShiftId: row.coverage_shift_id || undefined,
    coveredBy: row.covered_by || undefined, notes: row.notes || undefined,
  };
}

function mapOnCall(row: DbRow): OnCallAssignment {
  return {
    id: row.id, employeeId: row.employee_id, modality: row.modality || undefined,
    startDatetime: row.start_datetime, endDatetime: row.end_datetime,
    status: row.status, activatedAt: row.activated_at || undefined,
    notes: row.notes || undefined,
  };
}

function mapMeeting(row: DbRow): Meeting {
  return {
    id: row.id, title: row.title, type: row.type, modality: row.modality || undefined,
    scheduledStart: row.scheduled_start, scheduledEnd: row.scheduled_end,
    location: row.location || undefined, virtualLink: row.virtual_link || undefined,
    agenda: row.agenda || undefined, minutes: row.minutes || undefined,
    createdBy: row.created_by, recurringRule: row.recurring_rule || undefined,
  };
}

function mapBreak(row: DbRow): BreakSchedule {
  return {
    id: row.id, employeeId: row.employee_id, shiftId: row.shift_id || undefined,
    date: row.date, breakType: row.break_type, startTime: row.start_time,
    endTime: row.end_time,
  };
}

function mapDeadline(row: DbRow): EmployeeDeadline {
  return {
    id: row.id, employeeId: row.employee_id, category: row.category,
    title: row.title, dueDate: row.due_date, status: row.status,
    completedDate: row.completed_date || undefined,
    documentUrl: row.document_url || undefined, notes: row.notes || undefined,
    reminderDays: row.reminder_days || [30, 14, 7, 1],
  };
}

function mapSchool(row: DbRow): School {
  return {
    id: row.id, name: row.name, program: row.program || undefined,
    contactName: row.contact_name || undefined,
    contactEmail: row.contact_email || undefined,
    contactPhone: row.contact_phone || undefined,
  };
}

function mapStudent(row: DbRow): Student {
  return {
    id: row.id, name: row.name, email: row.email || undefined,
    phone: row.phone || undefined, schoolId: row.school_id,
    programStart: row.program_start || undefined,
    programEnd: row.program_end || undefined, status: row.status,
    clinicalInstructorId: row.clinical_instructor_id || undefined,
  };
}

function mapStudentPairing(row: DbRow): StudentPairing {
  return {
    id: row.id, studentId: row.student_id, techId: row.tech_id,
    ciEmployeeId: row.tech_id,
    date: row.date, modality: row.modality || undefined,
    assignedDuties: row.assigned_duties || undefined,
    notes: row.notes || undefined,
  };
}

function mapCompetency(row: DbRow): StudentCompetency {
  return {
    id: row.id, studentId: row.student_id, competencyName: row.competency_name,
    modality: row.modality || undefined, status: row.status,
    attempts: row.attempts, signedOffBy: row.signed_off_by || undefined,
    signedOffAt: row.signed_off_at || undefined, notes: row.notes || undefined,
  };
}

// --- Equipment ---

export async function fetchEquipment(): Promise<Equipment[]> {
  const { data, error } = await supabase.from('equipment').select('*').order('name');
  if (error) throw new Error(`Failed to fetch equipment: ${error.message}`);
  return (data || []).map(mapEquipment);
}

export async function createEquipment(eq: Omit<Equipment, 'id'>): Promise<Equipment> {
  const { data, error } = await supabase.from('equipment').insert({
    name: eq.name, asset_tag: eq.assetTag || null, modality: eq.modality,
    location: eq.location, room_number: eq.roomNumber || null,
    manufacturer: eq.manufacturer || null, model: eq.model || null,
    serial_number: eq.serialNumber || null, status: eq.status,
    notes: eq.notes || null, next_pm_due: eq.nextPmDue || null,
  }).select().single();
  if (error) throw new Error(`Failed to create equipment: ${error.message}`);
  return mapEquipment(data);
}

export async function updateEquipment(id: string, updates: Partial<Equipment>): Promise<Equipment> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
  if (updates.roomNumber !== undefined) dbUpdates.room_number = updates.roomNumber;
  if (updates.nextPmDue !== undefined) dbUpdates.next_pm_due = updates.nextPmDue;
  const { data, error } = await supabase.from('equipment').update(dbUpdates).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update equipment: ${error.message}`);
  return mapEquipment(data);
}

// --- Service Requests ---

export async function fetchServiceRequests(equipmentId?: string): Promise<ServiceRequest[]> {
  let query = supabase.from('service_requests').select('*').order('created_at', { ascending: false });
  if (equipmentId) query = query.eq('equipment_id', equipmentId);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch service requests: ${error.message}`);
  return (data || []).map(mapServiceRequest);
}

export async function createServiceRequest(sr: Omit<ServiceRequest, 'id' | 'createdAt'>): Promise<ServiceRequest> {
  const { data, error } = await supabase.from('service_requests').insert({
    equipment_id: sr.equipmentId || null,
    equipment_ref: sr.equipmentRef || null,
    reference_number: sr.referenceNumber || null,
    reported_by: sr.reportedBy,
    assigned_to: sr.assignedTo || null, title: sr.title,
    description: sr.description, priority: sr.priority, status: sr.status,
    biomed_ticket: sr.biomedTicket || null, vendor_ref: sr.vendorRef || null,
  }).select().single();
  if (error) throw new Error(`Failed to create service request: ${error.message}`);
  return mapServiceRequest(data);
}

export async function updateServiceRequest(id: string, updates: Partial<ServiceRequest>): Promise<ServiceRequest> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.resolution !== undefined) dbUpdates.resolution = updates.resolution;
  if (updates.assignedTo !== undefined) dbUpdates.assigned_to = updates.assignedTo;
  if (updates.priority !== undefined) dbUpdates.priority = updates.priority;
  if (updates.resolvedAt !== undefined) dbUpdates.resolved_at = updates.resolvedAt;
  const { data, error } = await supabase.from('service_requests').update(dbUpdates).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update service request: ${error.message}`);
  return mapServiceRequest(data);
}

export async function fetchServiceRequestComments(srId: string): Promise<ServiceRequestComment[]> {
  const { data, error } = await supabase.from('service_request_comments').select('*')
    .eq('service_request_id', srId).order('created_at');
  if (error) throw new Error(`Failed to fetch comments: ${error.message}`);
  return (data || []).map((r: DbRow) => ({
    id: r.id, serviceRequestId: r.service_request_id, authorId: r.author_id,
    body: r.body, isBiomed: r.is_biomed, createdAt: r.created_at,
  }));
}

export async function createServiceRequestComment(comment: Omit<ServiceRequestComment, 'id' | 'createdAt'>): Promise<ServiceRequestComment> {
  const { data, error } = await supabase.from('service_request_comments').insert({
    service_request_id: comment.serviceRequestId, author_id: comment.authorId,
    body: comment.body, is_biomed: comment.isBiomed,
  }).select().single();
  if (error) throw new Error(`Failed to create comment: ${error.message}`);
  return { id: data.id, serviceRequestId: data.service_request_id, authorId: data.author_id,
    body: data.body, isBiomed: data.is_biomed, createdAt: data.created_at };
}

// --- Equipment Updates (Status Board history) ---

function mapEquipmentUpdate(row: DbRow): EquipmentUpdate {
  return {
    id: row.id,
    equipmentRef: row.equipment_ref,
    status: row.status,
    note: row.note || undefined,
    postedBy: row.posted_by || undefined,
    department: row.department || undefined,
    createdAt: row.created_at,
  };
}

export async function fetchEquipmentUpdates(department?: string): Promise<EquipmentUpdate[]> {
  let query = supabase.from('equipment_updates').select('*').order('created_at', { ascending: false });
  if (department) query = query.eq('department', department);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch equipment updates: ${error.message}`);
  return (data || []).map(mapEquipmentUpdate);
}

export async function createEquipmentUpdate(
  u: Omit<EquipmentUpdate, 'id' | 'createdAt'>,
): Promise<EquipmentUpdate> {
  const { data, error } = await supabase.from('equipment_updates').insert({
    equipment_ref: u.equipmentRef,
    status: u.status,
    note: u.note || null,
    posted_by: u.postedBy || null,
    department: u.department || null,
  }).select().single();
  if (error) throw new Error(`Failed to post equipment update: ${error.message}`);
  return mapEquipmentUpdate(data);
}

// --- Equipment Post Policy (per-department SR gating) ---

function mapEquipmentPostPolicy(row: DbRow): EquipmentPostPolicy {
  return {
    department: row.department,
    servicePostMode: row.service_post_mode,
    servicePostAllowlist: row.service_post_allowlist || [],
    updatedAt: row.updated_at,
    updatedBy: row.updated_by || undefined,
  };
}

export async function fetchEquipmentPostPolicy(department: string): Promise<EquipmentPostPolicy | null> {
  const { data, error } = await supabase.from('equipment_post_policy').select('*')
    .eq('department', department).maybeSingle();
  if (error) throw new Error(`Failed to fetch equipment post policy: ${error.message}`);
  return data ? mapEquipmentPostPolicy(data) : null;
}

export async function upsertEquipmentPostPolicy(
  department: string,
  mode: EquipmentPostMode,
  allowlist: string[],
  updatedBy?: string,
): Promise<EquipmentPostPolicy> {
  const { data, error } = await supabase.from('equipment_post_policy').upsert({
    department,
    service_post_mode: mode,
    service_post_allowlist: allowlist,
    updated_by: updatedBy || null,
    updated_at: new Date().toISOString(),
  }, { onConflict: 'department,org_id' }).select().single();
  if (error) throw new Error(`Failed to save equipment post policy: ${error.message}`);
  return mapEquipmentPostPolicy(data);
}


// --- Callouts ---

export async function fetchCallouts(dateRange?: { start: string; end: string }): Promise<Callout[]> {
  let query = supabase.from('callouts').select('*').order('date', { ascending: false });
  if (dateRange) { query = query.gte('date', dateRange.start).lte('date', dateRange.end); }
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch callouts: ${error.message}`);
  return (data || []).map(mapCallout);
}

export async function createCallout(callout: Omit<Callout, 'id' | 'reportedAt'>): Promise<Callout> {
  const { data, error } = await supabase.from('callouts').insert({
    employee_id: callout.employeeId, shift_id: callout.shiftId || null,
    type: callout.type, date: callout.date,
    reported_by: callout.reportedBy || null, notes: callout.notes || null,
  }).select().single();
  if (error) throw new Error(`Failed to create callout: ${error.message}`);
  return mapCallout(data);
}

// --- On-Call ---

export async function fetchOnCallAssignments(dateRange?: { start: string; end: string }): Promise<OnCallAssignment[]> {
  let query = supabase.from('oncall_assignments').select('*').order('start_datetime');
  if (dateRange) {
    query = query.gte('start_datetime', dateRange.start).lte('end_datetime', dateRange.end);
  }
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch on-call assignments: ${error.message}`);
  return (data || []).map(mapOnCall);
}

export async function createOnCallAssignment(oc: Omit<OnCallAssignment, 'id'>): Promise<OnCallAssignment> {
  const { data, error } = await supabase.from('oncall_assignments').insert({
    employee_id: oc.employeeId, modality: oc.modality || null,
    start_datetime: oc.startDatetime, end_datetime: oc.endDatetime,
    status: oc.status, notes: oc.notes || null,
  }).select().single();
  if (error) throw new Error(`Failed to create on-call assignment: ${error.message}`);
  return mapOnCall(data);
}

export async function updateOnCallStatus(id: string, status: OnCallAssignment['status']): Promise<OnCallAssignment> {
  const updates: Record<string, unknown> = { status };
  if (status === 'ACTIVATED') updates.activated_at = new Date().toISOString();
  const { data, error } = await supabase.from('oncall_assignments').update(updates).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update on-call: ${error.message}`);
  return mapOnCall(data);
}

// --- Meetings ---

export async function fetchMeetings(dateRange?: { start: string; end: string }): Promise<Meeting[]> {
  let query = supabase.from('meetings').select('*').order('scheduled_start');
  if (dateRange) {
    query = query.gte('scheduled_start', dateRange.start).lte('scheduled_start', dateRange.end);
  }
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch meetings: ${error.message}`);
  return (data || []).map(mapMeeting);
}

export async function createMeeting(m: Omit<Meeting, 'id'>): Promise<Meeting> {
  const { data, error } = await supabase.from('meetings').insert({
    title: m.title, type: m.type, modality: m.modality || null,
    scheduled_start: m.scheduledStart, scheduled_end: m.scheduledEnd,
    location: m.location || null, virtual_link: m.virtualLink || null,
    agenda: m.agenda || null, created_by: m.createdBy,
    recurring_rule: m.recurringRule || null,
  }).select().single();
  if (error) throw new Error(`Failed to create meeting: ${error.message}`);
  return mapMeeting(data);
}

export async function updateMeeting(id: string, updates: Partial<Meeting>): Promise<Meeting> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.title !== undefined) dbUpdates.title = updates.title;
  if (updates.agenda !== undefined) dbUpdates.agenda = updates.agenda;
  if (updates.minutes !== undefined) dbUpdates.minutes = updates.minutes;
  if (updates.location !== undefined) dbUpdates.location = updates.location;
  if (updates.virtualLink !== undefined) dbUpdates.virtual_link = updates.virtualLink;
  const { data, error } = await supabase.from('meetings').update(dbUpdates).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update meeting: ${error.message}`);
  return mapMeeting(data);
}

export async function fetchMeetingAttendees(meetingId: string): Promise<MeetingAttendee[]> {
  const { data, error } = await supabase.from('meeting_attendees').select('*').eq('meeting_id', meetingId);
  if (error) throw new Error(`Failed to fetch attendees: ${error.message}`);
  return (data || []).map((r: DbRow) => ({
    id: r.id, meetingId: r.meeting_id, employeeId: r.employee_id,
    rsvp: r.rsvp, attended: r.attended,
  }));
}

export async function upsertMeetingAttendee(meetingId: string, employeeId: string, rsvp: string): Promise<void> {
  const { error } = await supabase.from('meeting_attendees').upsert(
    { meeting_id: meetingId, employee_id: employeeId, rsvp },
    { onConflict: 'meeting_id,employee_id' }
  );
  if (error) throw new Error(`Failed to upsert attendee: ${error.message}`);
}

// --- Break Schedules ---

export async function fetchBreakSchedules(date: string): Promise<BreakSchedule[]> {
  const { data, error } = await supabase.from('break_schedules').select('*')
    .eq('date', date).order('start_time');
  if (error) throw new Error(`Failed to fetch break schedules: ${error.message}`);
  return (data || []).map(mapBreak);
}

export async function createBreakSchedule(b: Omit<BreakSchedule, 'id'>): Promise<BreakSchedule> {
  const { data, error } = await supabase.from('break_schedules').insert({
    employee_id: b.employeeId, shift_id: b.shiftId || null,
    date: b.date, break_type: b.breakType,
    start_time: b.startTime, end_time: b.endTime,
  }).select().single();
  if (error) throw new Error(`Failed to create break schedule: ${error.message}`);
  return mapBreak(data);
}

export async function deleteBreakSchedule(id: string): Promise<void> {
  const { error } = await supabase.from('break_schedules').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete break schedule: ${error.message}`);
}

// --- Time Log (exceptions & post-hoc corrections) ---

function mapTimeLog(row: DbRow): TimeLogEntry {
  return {
    id: row.id,
    employeeId: row.employee_id,
    shiftId: row.shift_id || undefined,
    date: row.date,
    kind: row.kind as TimeLogKind,
    actualTime: row.actual_time || undefined,
    reason: row.reason,
    notes: row.notes || undefined,
    status: row.status as TimeLogStatus,
    acknowledgedBy: row.acknowledged_by || undefined,
    acknowledgedAt: row.acknowledged_at || undefined,
    exportedAt: row.exported_at || undefined,
    createdAt: row.created_at,
    createdBy: row.created_by,
  };
}

export async function fetchTimeLog(opts?: { employeeId?: string; fromDate?: string; toDate?: string }): Promise<TimeLogEntry[]> {
  let q = supabase.from('time_log_entries').select('*').order('date', { ascending: false }).order('created_at', { ascending: false });
  if (opts?.employeeId) q = q.eq('employee_id', opts.employeeId);
  if (opts?.fromDate)   q = q.gte('date', opts.fromDate);
  if (opts?.toDate)     q = q.lte('date', opts.toDate);
  const { data, error } = await q;
  if (error) throw new Error(`Failed to fetch time log: ${error.message}`);
  return (data || []).map(mapTimeLog);
}

export async function createTimeLogEntry(e: Omit<TimeLogEntry, 'id' | 'status' | 'createdAt'> & { status?: TimeLogStatus }): Promise<TimeLogEntry> {
  const { data, error } = await supabase.from('time_log_entries').insert({
    employee_id: e.employeeId,
    shift_id:    e.shiftId || null,
    date:        e.date,
    kind:        e.kind,
    actual_time: e.actualTime || null,
    reason:      e.reason,
    notes:       e.notes || null,
    status:      e.status || 'PENDING',
    created_by:  e.createdBy,
  }).select().single();
  if (error) throw new Error(`Failed to create time log entry: ${error.message}`);
  return mapTimeLog(data);
}

export async function acknowledgeTimeLogEntry(id: string, acknowledgedBy: string): Promise<TimeLogEntry> {
  const { data, error } = await supabase.from('time_log_entries').update({
    status: 'ACKNOWLEDGED',
    acknowledged_by: acknowledgedBy,
    acknowledged_at: new Date().toISOString(),
  }).eq('id', id).select().single();
  if (error) throw new Error(`Failed to acknowledge time log entry: ${error.message}`);
  return mapTimeLog(data);
}

export async function markTimeLogExported(ids: string[]): Promise<void> {
  if (ids.length === 0) return;
  const { error } = await supabase.from('time_log_entries').update({
    status: 'EXPORTED',
    exported_at: new Date().toISOString(),
  }).in('id', ids);
  if (error) throw new Error(`Failed to mark time log exported: ${error.message}`);
}


// --- Deadlines ---

export async function fetchDeadlines(employeeId?: string): Promise<EmployeeDeadline[]> {
  let query = supabase.from('employee_deadlines').select('*').order('due_date');
  if (employeeId) query = query.eq('employee_id', employeeId);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch deadlines: ${error.message}`);
  return (data || []).map(mapDeadline);
}

export async function createDeadline(d: Omit<EmployeeDeadline, 'id'>): Promise<EmployeeDeadline> {
  const { data, error } = await supabase.from('employee_deadlines').insert({
    employee_id: d.employeeId, category: d.category, title: d.title,
    due_date: d.dueDate, status: d.status, reminder_days: d.reminderDays,
    notes: d.notes || null,
  }).select().single();
  if (error) throw new Error(`Failed to create deadline: ${error.message}`);
  return mapDeadline(data);
}

export async function updateDeadline(id: string, updates: Partial<EmployeeDeadline>): Promise<EmployeeDeadline> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.completedDate !== undefined) dbUpdates.completed_date = updates.completedDate;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
  if (updates.dueDate !== undefined) dbUpdates.due_date = updates.dueDate;
  const { data, error } = await supabase.from('employee_deadlines').update(dbUpdates).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update deadline: ${error.message}`);
  return mapDeadline(data);
}

// --- Schools ---

export async function fetchSchools(): Promise<School[]> {
  const { data, error } = await supabase.from('schools').select('*').order('name');
  if (error) throw new Error(`Failed to fetch schools: ${error.message}`);
  return (data || []).map(mapSchool);
}

export async function createSchool(s: Omit<School, 'id'>): Promise<School> {
  const { data, error } = await supabase.from('schools').insert({
    name: s.name, program: s.program || null,
    contact_name: s.contactName || null, contact_email: s.contactEmail || null,
    contact_phone: s.contactPhone || null,
  }).select().single();
  if (error) throw new Error(`Failed to create school: ${error.message}`);
  return mapSchool(data);
}

// --- Students ---

export async function fetchStudents(schoolId?: string): Promise<Student[]> {
  let query = supabase.from('students').select('*').order('name');
  if (schoolId) query = query.eq('school_id', schoolId);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch students: ${error.message}`);
  return (data || []).map(mapStudent);
}

export async function createStudent(s: Omit<Student, 'id'>): Promise<Student> {
  const { data, error } = await supabase.from('students').insert({
    name: s.name, email: s.email || null, phone: s.phone || null,
    school_id: s.schoolId, program_start: s.programStart || null,
    program_end: s.programEnd || null, status: s.status,
    clinical_instructor_id: s.clinicalInstructorId || null,
  }).select().single();
  if (error) throw new Error(`Failed to create student: ${error.message}`);
  return mapStudent(data);
}

export async function updateStudent(id: string, updates: Partial<Student>): Promise<Student> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.clinicalInstructorId !== undefined) dbUpdates.clinical_instructor_id = updates.clinicalInstructorId;
  if (updates.name !== undefined) dbUpdates.name = updates.name;
  const { data, error } = await supabase.from('students').update(dbUpdates).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update student: ${error.message}`);
  return mapStudent(data);
}

// --- Student Pairings ---

export async function fetchStudentPairings(date?: string): Promise<StudentPairing[]> {
  let query = supabase.from('student_pairings').select('*').order('date');
  if (date) query = query.eq('date', date);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch student pairings: ${error.message}`);
  return (data || []).map(mapStudentPairing);
}

export async function createStudentPairing(p: Omit<StudentPairing, 'id'>): Promise<StudentPairing> {
  const { data, error } = await supabase.from('student_pairings').insert({
    student_id: p.studentId, tech_id: p.techId, date: p.date,
    modality: p.modality || null, assigned_duties: p.assignedDuties || null,
    notes: p.notes || null,
  }).select().single();
  if (error) throw new Error(`Failed to create student pairing: ${error.message}`);
  return mapStudentPairing(data);
}

// --- Student Competencies ---

export async function fetchStudentCompetencies(studentId: string): Promise<StudentCompetency[]> {
  const { data, error } = await supabase.from('student_competencies').select('*')
    .eq('student_id', studentId).order('competency_name');
  if (error) throw new Error(`Failed to fetch competencies: ${error.message}`);
  return (data || []).map(mapCompetency);
}

export async function createStudentCompetency(c: Omit<StudentCompetency, 'id'>): Promise<StudentCompetency> {
  const { data, error } = await supabase.from('student_competencies').insert({
    student_id: c.studentId, competency_name: c.competencyName,
    modality: c.modality || null, status: c.status, attempts: c.attempts,
  }).select().single();
  if (error) throw new Error(`Failed to create competency: ${error.message}`);
  return mapCompetency(data);
}

export async function updateStudentCompetency(id: string, updates: Partial<StudentCompetency>): Promise<StudentCompetency> {
  const dbUpdates: Record<string, unknown> = {};
  if (updates.status !== undefined) dbUpdates.status = updates.status;
  if (updates.attempts !== undefined) dbUpdates.attempts = updates.attempts;
  if (updates.signedOffBy !== undefined) dbUpdates.signed_off_by = updates.signedOffBy;
  if (updates.signedOffAt !== undefined) dbUpdates.signed_off_at = updates.signedOffAt;
  if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
  const { data, error } = await supabase.from('student_competencies').update(dbUpdates).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update competency: ${error.message}`);
  return mapCompetency(data);
}

// ═══════════════════════════════════════════════════════════════
// Bulletin Board
// ═══════════════════════════════════════════════════════════════

function mapBulletinPost(row: DbRow): BulletinPost {
  return {
    id: row.id,
    orgId: row.org_id || undefined,
    departmentId: row.department_id || undefined,
    category: row.category,
    title: row.title,
    body: row.body,
    authorId: row.author_id,
    authorRole: row.author_role || undefined,
    status: row.status,
    boardStatus: row.board_status || undefined,
    createdAt: row.created_at,
    publishedAt: row.published_at || undefined,
    updatedAt: row.updated_at || undefined,
    archivedAt: row.archived_at || undefined,
    approvedBy: row.approved_by || undefined,
    audience: row.audience || undefined,
    attachments: row.attachments || undefined,
    priority: row.priority,
    pinUntil: row.pin_until || undefined,
    effectiveAt: row.effective_at || undefined,
    expiresAt: row.expires_at || undefined,
    requiresAck: row.requires_ack,
    allowComments: row.allow_comments,
    allowReactions: row.allow_reactions,
    linkedEntityType: row.linked_entity_type || undefined,
    linkedEntityId: row.linked_entity_id || undefined,
    acks: [],
    reactions: [],
    commentCount: 0,
  };
}

function bulletinPostToRow(p: Partial<BulletinPost>): Record<string, unknown> {
  const r: Record<string, unknown> = {};
  if (p.orgId !== undefined) r.org_id = p.orgId;
  if (p.departmentId !== undefined) r.department_id = p.departmentId;
  if (p.category !== undefined) r.category = p.category;
  if (p.title !== undefined) r.title = p.title;
  if (p.body !== undefined) r.body = p.body;
  if (p.authorId !== undefined) r.author_id = p.authorId;
  if (p.authorRole !== undefined) r.author_role = p.authorRole;
  if (p.status !== undefined) r.status = p.status;
  if (p.boardStatus !== undefined) r.board_status = p.boardStatus;
  if (p.publishedAt !== undefined) r.published_at = p.publishedAt;
  if (p.archivedAt !== undefined) r.archived_at = p.archivedAt;
  if (p.approvedBy !== undefined) r.approved_by = p.approvedBy;
  if (p.audience !== undefined) r.audience = p.audience;
  if (p.attachments !== undefined) r.attachments = p.attachments;
  if (p.priority !== undefined) r.priority = p.priority;
  if (p.pinUntil !== undefined) r.pin_until = p.pinUntil;
  if (p.effectiveAt !== undefined) r.effective_at = p.effectiveAt;
  if (p.expiresAt !== undefined) r.expires_at = p.expiresAt;
  if (p.requiresAck !== undefined) r.requires_ack = p.requiresAck;
  if (p.allowComments !== undefined) r.allow_comments = p.allowComments;
  if (p.allowReactions !== undefined) r.allow_reactions = p.allowReactions;
  if (p.linkedEntityType !== undefined) r.linked_entity_type = p.linkedEntityType;
  if (p.linkedEntityId !== undefined) r.linked_entity_id = p.linkedEntityId;
  return r;
}

// --- Posts ---

export async function fetchBulletinPosts(): Promise<BulletinPost[]> {
  const { data, error } = await supabase
    .from('bulletin_posts')
    .select('*')
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch bulletin posts: ${error.message}`);
  const posts = (data || []).map(mapBulletinPost);

  if (posts.length === 0) return posts;

  const ids = posts.map(p => p.id);

  const [acksRes, reactionsRes, commentsRes] = await Promise.all([
    supabase.from('bulletin_acks').select('post_id, user_id, acked_at').in('post_id', ids),
    supabase.from('bulletin_reactions').select('post_id, user_id, emoji').in('post_id', ids),
    supabase.from('bulletin_comments').select('post_id').in('post_id', ids),
  ]);

  const acksByPost = new Map<string, BulletinAck[]>();
  for (const row of (acksRes.data || []) as DbRow[]) {
    const list = acksByPost.get(row.post_id) || [];
    list.push({ userId: row.user_id, ackedAt: row.acked_at });
    acksByPost.set(row.post_id, list);
  }

  const reactionsByPost = new Map<string, BulletinReaction[]>();
  for (const row of (reactionsRes.data || []) as DbRow[]) {
    const list = reactionsByPost.get(row.post_id) || [];
    list.push({ userId: row.user_id, emoji: row.emoji });
    reactionsByPost.set(row.post_id, list);
  }

  const commentCountByPost = new Map<string, number>();
  for (const row of (commentsRes.data || []) as DbRow[]) {
    commentCountByPost.set(row.post_id, (commentCountByPost.get(row.post_id) || 0) + 1);
  }

  return posts.map(p => ({
    ...p,
    acks: acksByPost.get(p.id) || [],
    reactions: reactionsByPost.get(p.id) || [],
    commentCount: commentCountByPost.get(p.id) || 0,
  }));
}

export async function createBulletinPost(post: Partial<BulletinPost>): Promise<BulletinPost> {
  const row = bulletinPostToRow(post);
  const { data, error } = await supabase.from('bulletin_posts').insert(row).select().single();
  if (error) throw new Error(`Failed to create bulletin post: ${error.message}`);
  return mapBulletinPost(data);
}

export async function updateBulletinPost(id: string, updates: Partial<BulletinPost>): Promise<BulletinPost> {
  const row = bulletinPostToRow(updates);
  const { data, error } = await supabase.from('bulletin_posts').update(row).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update bulletin post: ${error.message}`);
  return mapBulletinPost(data);
}

export async function archiveBulletinPost(id: string): Promise<BulletinPost> {
  return updateBulletinPost(id, {
    status: 'ARCHIVED',
    boardStatus: 'CLEARED',
    archivedAt: new Date().toISOString(),
  });
}

export async function pinBulletinPost(id: string, pinUntil: string | null): Promise<BulletinPost> {
  const { data, error } = await supabase
    .from('bulletin_posts')
    .update({ pin_until: pinUntil })
    .eq('id', id)
    .select()
    .single();
  if (error) throw new Error(`Failed to pin bulletin post: ${error.message}`);
  return mapBulletinPost(data);
}

export async function publishBulletinPost(id: string, approvedBy?: string): Promise<BulletinPost> {
  return updateBulletinPost(id, {
    status: 'PUBLISHED',
    boardStatus: 'ACTIVE',
    publishedAt: new Date().toISOString(),
    approvedBy,
  });
}

// --- Acks ---

export async function ackBulletinPost(postId: string, userId: string): Promise<BulletinAck> {
  const { data, error } = await supabase
    .from('bulletin_acks')
    .upsert({ post_id: postId, user_id: userId }, { onConflict: 'post_id,user_id' })
    .select()
    .single();
  if (error) throw new Error(`Failed to ack bulletin post: ${error.message}`);
  return { userId: data.user_id, ackedAt: data.acked_at };
}

// --- Reactions ---

export async function toggleBulletinReaction(
  postId: string,
  userId: string,
  emoji: BulletinReaction['emoji']
): Promise<BulletinReaction | null> {
  // Fetch current reaction for this user on this post
  const { data: existing, error: selErr } = await supabase
    .from('bulletin_reactions')
    .select('emoji')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .maybeSingle();
  if (selErr) throw new Error(`Failed to read reaction: ${selErr.message}`);

  if (existing && existing.emoji === emoji) {
    // Same emoji → remove (toggle off)
    const { error } = await supabase
      .from('bulletin_reactions')
      .delete()
      .eq('post_id', postId)
      .eq('user_id', userId);
    if (error) throw new Error(`Failed to remove reaction: ${error.message}`);
    return null;
  }

  // Upsert replaces any existing reaction
  const { data, error } = await supabase
    .from('bulletin_reactions')
    .upsert({ post_id: postId, user_id: userId, emoji }, { onConflict: 'post_id,user_id' })
    .select()
    .single();
  if (error) throw new Error(`Failed to set reaction: ${error.message}`);
  return { userId: data.user_id, emoji: data.emoji };
}

// --- Comments ---

export async function fetchBulletinComments(postId: string): Promise<BulletinComment[]> {
  const { data, error } = await supabase
    .from('bulletin_comments')
    .select('*')
    .eq('post_id', postId)
    .order('created_at');
  if (error) throw new Error(`Failed to fetch comments: ${error.message}`);
  return (data || []).map((r: DbRow) => ({
    id: r.id, postId: r.post_id, authorId: r.author_id,
    body: r.body, createdAt: r.created_at,
  }));
}

export async function createBulletinComment(
  comment: Omit<BulletinComment, 'id' | 'createdAt'>
): Promise<BulletinComment> {
  const { data, error } = await supabase
    .from('bulletin_comments')
    .insert({ post_id: comment.postId, author_id: comment.authorId, body: comment.body })
    .select()
    .single();
  if (error) throw new Error(`Failed to create comment: ${error.message}`);
  return {
    id: data.id, postId: data.post_id, authorId: data.author_id,
    body: data.body, createdAt: data.created_at,
  };
}

// ============================================================================
// Stock Alerts — dept-scoped supply heads-up feed.
// RLS guarantees callers only see their own department; we still pass
// `department` for index selectivity and as a belt-and-suspenders filter.
// ============================================================================

function mapStockAlert(row: DbRow): StockAlert {
  return {
    id: row.id,
    itemName: row.item_name,
    severity: row.severity as StockAlertSeverity,
    modality: (row.modality as Modality | null) || undefined,
    department: row.department,
    location: row.location || undefined,
    notes: row.notes || undefined,
    status: row.status,
    postedBy: row.posted_by,
    postedAt: row.posted_at,
    acknowledgedBy: row.acknowledged_by || undefined,
    acknowledgedAt: row.acknowledged_at || undefined,
    resolvedBy: row.resolved_by || undefined,
    resolvedAt: row.resolved_at || undefined,
    resolutionNote: row.resolution_note || undefined,
  };
}

export async function fetchStockAlerts(department?: string): Promise<StockAlert[]> {
  let query = supabase.from('stock_alerts').select('*').order('posted_at', { ascending: false });
  if (department) query = query.eq('department', department);
  const { data, error } = await query;
  if (error) throw new Error(`Failed to fetch stock alerts: ${error.message}`);
  return (data || []).map(mapStockAlert);
}

export interface CreateStockAlertPayload {
  itemName: string;
  severity: StockAlertSeverity;
  department: string;
  modality?: Modality;
  location?: string;
  notes?: string;
  postedBy: string;
}

export async function createStockAlert(payload: CreateStockAlertPayload): Promise<StockAlert> {
  const { data, error } = await supabase
    .from('stock_alerts')
    .insert({
      item_name: payload.itemName.trim(),
      severity: payload.severity,
      department: payload.department,
      modality: payload.modality || null,
      location: payload.location?.trim() || null,
      notes: payload.notes?.trim() || null,
      posted_by: payload.postedBy,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create stock alert: ${error.message}`);
  return mapStockAlert(data);
}

export async function acknowledgeStockAlert(id: string, userId: string): Promise<StockAlert> {
  // Trigger stamps acknowledged_at; we set acknowledged_by explicitly.
  const { data, error } = await supabase
    .from('stock_alerts')
    .update({ status: 'ACKNOWLEDGED', acknowledged_by: userId })
    .eq('id', id)
    .eq('status', 'OPEN') // guard: only OPEN -> ACKNOWLEDGED
    .select()
    .single();
  if (error) throw new Error(`Failed to acknowledge stock alert: ${error.message}`);
  return mapStockAlert(data);
}

export async function resolveStockAlert(
  id: string,
  userId: string,
  resolutionNote?: string,
): Promise<StockAlert> {
  const { data, error } = await supabase
    .from('stock_alerts')
    .update({
      status: 'RESOLVED',
      resolved_by: userId,
      resolution_note: resolutionNote?.trim() || null,
    })
    .eq('id', id)
    .neq('status', 'RESOLVED') // idempotency guard
    .select()
    .single();
  if (error) throw new Error(`Failed to resolve stock alert: ${error.message}`);
  return mapStockAlert(data);
}

export async function deleteStockAlert(id: string): Promise<void> {
  // RLS restricts this to managers/leads.
  const { error } = await supabase.from('stock_alerts').delete().eq('id', id);
  if (error) throw new Error(`Failed to delete stock alert: ${error.message}`);
}

// ============================================================================
// Social Lounge — rooms, memberships, posts, reactions, reports.
// Privacy is RLS-enforced: membership is the gate. Managers do NOT get a
// cross-room "peek" except through the moderate_fetch_post RPC (and only on
// posts with an OPEN report against them). DMs are always two-party.
// ============================================================================

function mapSocialRoom(row: DbRow): SocialRoom {
  return {
    id: row.id,
    orgId: row.org_id || undefined,
    departmentId: row.department_id || undefined,
    type: row.type as SocialRoomType,
    name: row.name,
    description: row.description || undefined,
    modality: (row.modality as Modality | null) || undefined,
    shiftPattern: (row.shift_pattern as SocialRoom['shiftPattern']) || undefined,
    dmMemberIds: row.dm_member_ids ? (row.dm_member_ids as [string, string]) : undefined,
    retentionDays: row.retention_days,
    quietHoursStart: row.quiet_hours_start || undefined,
    quietHoursEnd: row.quiet_hours_end || undefined,
    createdAt: row.created_at,
    archivedAt: row.archived_at || undefined,
  };
}

function mapSocialMembership(row: DbRow): SocialMembership {
  return {
    roomId: row.room_id,
    userId: row.user_id,
    role: row.role as SocialMembership['role'],
    joinedAt: row.joined_at,
    mutedUntil: row.muted_until || undefined,
    lastReadAt: row.last_read_at || undefined,
    notificationsEnabled: row.notifications_enabled,
  };
}

function mapSocialReaction(row: DbRow): SocialReaction {
  return {
    postId: row.post_id,
    userId: row.user_id,
    emoji: row.emoji as SocialReactionEmoji,
    createdAt: row.created_at,
  };
}

function mapSocialPost(row: DbRow, reactions: SocialReaction[] = []): SocialPost {
  return {
    id: row.id,
    roomId: row.room_id,
    parentPostId: row.parent_post_id || undefined,
    authorId: row.author_id,
    kind: row.kind as SocialPostKind,
    body: row.body || undefined,
    payload: row.payload || undefined,
    mentions: row.mentions || undefined,
    hashtags: row.hashtags || undefined,
    createdAt: row.created_at,
    editedAt: row.edited_at || undefined,
    deletedAt: row.deleted_at || undefined,
    archivedAt: row.archived_at || undefined,
    replyCount: row.reply_count ?? undefined,
    reactions,
  };
}

function mapSocialReport(row: DbRow): SocialReport {
  return {
    id: row.id,
    postId: row.post_id,
    reporterId: row.reporter_id,
    reason: row.reason,
    status: row.status,
    resolvedBy: row.resolved_by || undefined,
    resolvedAt: row.resolved_at || undefined,
    createdAt: row.created_at,
  } as SocialReport;
}

// --- Rooms ---

/** Fetch rooms the caller is a member of. RLS already filters to member rooms. */
export async function fetchSocialRooms(): Promise<SocialRoom[]> {
  const { data, error } = await supabase
    .from('social_rooms')
    .select('*')
    .is('archived_at', null)
    .order('type', { ascending: true })
    .order('name', { ascending: true });
  if (error) throw new Error(`Failed to fetch social rooms: ${error.message}`);
  return (data || []).map(mapSocialRoom);
}

/**
 * Create a DM room between two employees. RLS requires the caller to be one
 * of the two members. Idempotent lookup first — returns existing DM if the
 * same pair already has one.
 */
export async function findOrCreateDmRoom(
  memberA: string,
  memberB: string,
): Promise<SocialRoom> {
  const members = [memberA, memberB].sort() as [string, string];
  const { data: existing } = await supabase
    .from('social_rooms')
    .select('*')
    .eq('type', 'DM')
    .contains('dm_member_ids', members)
    .maybeSingle();
  if (existing) return mapSocialRoom(existing);

  const { data, error } = await supabase
    .from('social_rooms')
    .insert({
      type: 'DM',
      name: 'Direct Message',
      dm_member_ids: members,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create DM: ${error.message}`);
  return mapSocialRoom(data);
}

// --- Memberships ---

/** Fetch the caller's own memberships + memberships of rooms they belong to. */
export async function fetchSocialMemberships(): Promise<SocialMembership[]> {
  const { data, error } = await supabase.from('social_memberships').select('*');
  if (error) throw new Error(`Failed to fetch memberships: ${error.message}`);
  return (data || []).map(mapSocialMembership);
}

export async function joinSocialRoom(roomId: string, userId: string): Promise<SocialMembership> {
  // RLS check_writes: user_id must match current_employee_id OR caller moderates the room.
  const { data, error } = await supabase
    .from('social_memberships')
    .insert({ room_id: roomId, user_id: userId })
    .select()
    .single();
  if (error) throw new Error(`Failed to join room: ${error.message}`);
  return mapSocialMembership(data);
}

export async function leaveSocialRoom(roomId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('social_memberships')
    .delete()
    .eq('room_id', roomId)
    .eq('user_id', userId);
  if (error) throw new Error(`Failed to leave room: ${error.message}`);
}

export async function updateMembershipLastRead(roomId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('social_memberships')
    .update({ last_read_at: new Date().toISOString() })
    .eq('room_id', roomId)
    .eq('user_id', userId);
  if (error) throw new Error(`Failed to update last_read: ${error.message}`);
}

// --- Posts + reactions ---

/**
 * Fetch posts for a room with their reactions attached. RLS gates access by
 * membership; a non-member gets an empty array (not an error).
 *
 * We deliberately fetch posts + reactions in two round-trips and stitch
 * client-side — it's the standard Supabase pattern when you want typed rows
 * without writing a view. Room sizes are small (chat-scale), so N+1 is fine.
 */
export async function fetchSocialPosts(roomId: string): Promise<SocialPost[]> {
  const { data: postsData, error: postsErr } = await supabase
    .from('social_posts')
    .select('*')
    .eq('room_id', roomId)
    .is('deleted_at', null)
    .is('archived_at', null)
    .order('created_at', { ascending: true });
  if (postsErr) throw new Error(`Failed to fetch posts: ${postsErr.message}`);
  const posts = postsData || [];
  if (posts.length === 0) return [];

  const ids = posts.map((p: DbRow) => p.id);
  const { data: reactionsData, error: rxErr } = await supabase
    .from('social_reactions')
    .select('*')
    .in('post_id', ids);
  if (rxErr) throw new Error(`Failed to fetch reactions: ${rxErr.message}`);

  const rxByPost = new Map<string, SocialReaction[]>();
  for (const r of (reactionsData || []) as DbRow[]) {
    const rx = mapSocialReaction(r);
    const list = rxByPost.get(rx.postId) || [];
    list.push(rx);
    rxByPost.set(rx.postId, list);
  }
  return posts.map((p: DbRow) => mapSocialPost(p, rxByPost.get(p.id) || []));
}

export interface CreateSocialPostPayload {
  roomId: string;
  authorId: string;
  body?: string;
  kind?: SocialPostKind;
  parentPostId?: string;
  payload?: Record<string, unknown>;
  mentions?: string[];
  hashtags?: string[];
}

export async function createSocialPost(input: CreateSocialPostPayload): Promise<SocialPost> {
  const { data, error } = await supabase
    .from('social_posts')
    .insert({
      room_id: input.roomId,
      author_id: input.authorId,
      kind: input.kind ?? 'TEXT',
      body: input.body?.trim() || null,
      parent_post_id: input.parentPostId || null,
      payload: input.payload || null,
      mentions: input.mentions || null,
      hashtags: input.hashtags || null,
    })
    .select()
    .single();
  if (error) throw new Error(`Failed to create post: ${error.message}`);
  return mapSocialPost(data, []);
}

/**
 * Toggle a single emoji on a post. Multi-emoji per user is supported (unlike
 * Bulletin Board which is one-per-user) — each (post, user, emoji) is unique.
 */
export async function toggleSocialReaction(
  postId: string,
  userId: string,
  emoji: SocialReactionEmoji,
): Promise<{ added: boolean }> {
  const { data: existing } = await supabase
    .from('social_reactions')
    .select('id')
    .eq('post_id', postId)
    .eq('user_id', userId)
    .eq('emoji', emoji)
    .maybeSingle();

  if (existing) {
    const { error } = await supabase.from('social_reactions').delete().eq('id', existing.id);
    if (error) throw new Error(`Failed to remove reaction: ${error.message}`);
    return { added: false };
  }

  const { error } = await supabase
    .from('social_reactions')
    .insert({ post_id: postId, user_id: userId, emoji });
  if (error) throw new Error(`Failed to add reaction: ${error.message}`);
  return { added: true };
}

// --- Reports (moderation) ---

export async function reportSocialPost(
  postId: string,
  reporterId: string,
  reason: string,
): Promise<SocialReport> {
  const { data, error } = await supabase
    .from('social_reports')
    .insert({ post_id: postId, reporter_id: reporterId, reason })
    .select()
    .single();
  if (error) throw new Error(`Failed to report post: ${error.message}`);
  return mapSocialReport(data);
}

/**
 * Manager-only: fetch a reported post via the SECURITY DEFINER RPC. This is
 * the ONLY way a manager can view a post they're not otherwise entitled to
 * see (DMs included), and only works while an OPEN report exists on it.
 */
export async function moderateFetchPost(postId: string): Promise<SocialPost | null> {
  const { data, error } = await supabase.rpc('social_moderate_fetch_post', { _post_id: postId });
  if (error) throw new Error(`Moderation fetch failed: ${error.message}`);
  if (!data || (Array.isArray(data) && data.length === 0)) return null;
  const row = Array.isArray(data) ? data[0] : data;
  return mapSocialPost(row, []);
}

/**
 * Manager/lead: list all OPEN reports, newest first. RLS already gates
 * visibility (reporters see their own; managers see everything).
 */
export async function fetchOpenSocialReports(): Promise<SocialReport[]> {
  const { data, error } = await supabase
    .from('social_reports')
    .select('*')
    .eq('status', 'OPEN')
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch reports: ${error.message}`);
  return (data || []).map(mapSocialReport);
}

export type SocialReportResolution = 'REVIEWED' | 'ACTIONED' | 'DISMISSED';

/**
 * Manager/lead: resolve a report. RLS `social_reports_update` policy gates this
 * to is_manager_or_lead() only. The trigger of moving the status off 'OPEN'
 * also invalidates the `social_moderate_fetch_post` RPC for this post, so the
 * manager loses peek access once the queue is cleared.
 */
export async function resolveSocialReport(
  reportId: string,
  status: SocialReportResolution,
  resolvedBy: string,
): Promise<SocialReport> {
  const { data, error } = await supabase
    .from('social_reports')
    .update({ status, resolved_by: resolvedBy, resolved_at: new Date().toISOString() })
    .eq('id', reportId)
    .select()
    .single();
  if (error) throw new Error(`Failed to resolve report: ${error.message}`);
  return mapSocialReport(data);
}

// ═══════════════════════════════════════════════════════════════
// Resources Library
// ═══════════════════════════════════════════════════════════════

function mapResource(row: DbRow): Resource {
  return {
    id: row.id,
    orgId: row.org_id || undefined,
    departmentId: row.department_id || undefined,
    kind: row.kind,
    status: row.status,
    title: row.title,
    summary: row.summary || undefined,
    bodyMd: row.body_md || undefined,
    url: row.url || undefined,
    filePath: row.file_path || undefined,
    fileMime: row.file_mime || undefined,
    fileSizeBytes: row.file_size_bytes != null ? Number(row.file_size_bytes) : undefined,
    contactName: row.contact_name || undefined,
    contactRole: row.contact_role || undefined,
    contactPhone: row.contact_phone || undefined,
    contactEmail: row.contact_email || undefined,
    contactPager: row.contact_pager || undefined,
    tags: row.tags || [],
    pinned: !!row.pinned,
    requiresAck: !!row.requires_ack,
    authorId: row.author_id,
    approvedBy: row.approved_by || undefined,
    createdAt: row.created_at,
    updatedAt: row.updated_at || undefined,
    publishedAt: row.published_at || undefined,
    archivedAt: row.archived_at || undefined,
  };
}

function resourceToRow(r: Partial<Resource>): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (r.orgId !== undefined)          row.org_id = r.orgId;
  if (r.departmentId !== undefined)   row.department_id = r.departmentId;
  if (r.kind !== undefined)           row.kind = r.kind;
  if (r.status !== undefined)         row.status = r.status;
  if (r.title !== undefined)          row.title = r.title;
  if (r.summary !== undefined)        row.summary = r.summary;
  if (r.bodyMd !== undefined)         row.body_md = r.bodyMd;
  if (r.url !== undefined)            row.url = r.url;
  if (r.filePath !== undefined)       row.file_path = r.filePath;
  if (r.fileMime !== undefined)       row.file_mime = r.fileMime;
  if (r.fileSizeBytes !== undefined)  row.file_size_bytes = r.fileSizeBytes;
  if (r.contactName !== undefined)    row.contact_name = r.contactName;
  if (r.contactRole !== undefined)    row.contact_role = r.contactRole;
  if (r.contactPhone !== undefined)   row.contact_phone = r.contactPhone;
  if (r.contactEmail !== undefined)   row.contact_email = r.contactEmail;
  if (r.contactPager !== undefined)   row.contact_pager = r.contactPager;
  if (r.tags !== undefined)           row.tags = r.tags;
  if (r.pinned !== undefined)         row.pinned = r.pinned;
  if (r.requiresAck !== undefined)    row.requires_ack = r.requiresAck;
  if (r.authorId !== undefined)       row.author_id = r.authorId;
  if (r.approvedBy !== undefined)     row.approved_by = r.approvedBy;
  if (r.publishedAt !== undefined)    row.published_at = r.publishedAt;
  if (r.archivedAt !== undefined)     row.archived_at = r.archivedAt;
  return row;
}

const RESOURCE_ALLOWED_MIMES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'text/plain',
  'text/markdown',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
]);
const RESOURCE_MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB

export async function fetchResources(): Promise<Resource[]> {
  const { data, error } = await supabase
    .from('resources')
    .select('*')
    .neq('status', 'ARCHIVED')
    .order('pinned', { ascending: false })
    .order('published_at', { ascending: false, nullsFirst: false })
    .order('created_at', { ascending: false });
  if (error) throw new Error(`Failed to fetch resources: ${error.message}`);
  return (data || []).map(mapResource);
}

export async function fetchResource(id: string): Promise<Resource> {
  const { data, error } = await supabase.from('resources').select('*').eq('id', id).single();
  if (error) throw new Error(`Failed to fetch resource: ${error.message}`);
  return mapResource(data);
}

export async function createResource(r: Partial<Resource>): Promise<Resource> {
  const row = resourceToRow(r);
  const { data, error } = await supabase.from('resources').insert(row).select().single();
  if (error) throw new Error(`Failed to create resource: ${error.message}`);
  return mapResource(data);
}

export async function updateResource(id: string, updates: Partial<Resource>): Promise<Resource> {
  const row = resourceToRow(updates);
  const { data, error } = await supabase.from('resources').update(row).eq('id', id).select().single();
  if (error) throw new Error(`Failed to update resource: ${error.message}`);
  return mapResource(data);
}

export async function archiveResource(id: string): Promise<Resource> {
  return updateResource(id, { status: 'ARCHIVED', archivedAt: new Date().toISOString() });
}

export async function publishResource(id: string, approvedBy?: string): Promise<Resource> {
  return updateResource(id, {
    status: 'PUBLISHED',
    publishedAt: new Date().toISOString(),
    approvedBy,
  });
}

export async function pinResource(id: string, pinned: boolean): Promise<Resource> {
  return updateResource(id, { pinned });
}

/**
 * Upload a file into the private `resources` bucket.
 * Validates mime whitelist and 25MB cap before hitting storage.
 * Returns the storage path (never a public URL — call getResourceFileUrl for a
 * short-TTL signed URL when you need to render/download).
 */
export async function uploadResourceFile(
  file: File,
  opts: { orgId?: string; authorId: string },
): Promise<{ path: string; mime: string; sizeBytes: number }> {
  if (!RESOURCE_ALLOWED_MIMES.has(file.type)) {
    throw new Error(`Unsupported file type: ${file.type}`);
  }
  if (file.size > RESOURCE_MAX_FILE_BYTES) {
    throw new Error(`File exceeds 25MB cap (got ${(file.size / 1024 / 1024).toFixed(1)}MB)`);
  }
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 120);
  const prefix = opts.orgId ? `${opts.orgId}/` : 'shared/';
  const path = `${prefix}${opts.authorId}/${Date.now()}-${safeName}`;
  const { error } = await supabase.storage.from('resources').upload(path, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  });
  if (error) throw new Error(`Failed to upload file: ${error.message}`);
  return { path, mime: file.type, sizeBytes: file.size };
}

/** Short-TTL signed URL for a stored resource file. Default TTL: 5 minutes. */
export async function getResourceFileUrl(path: string, ttlSeconds = 300): Promise<string> {
  const { data, error } = await supabase.storage.from('resources').createSignedUrl(path, ttlSeconds);
  if (error || !data?.signedUrl) {
    throw new Error(`Failed to create signed URL: ${error?.message || 'no url returned'}`);
  }
  return data.signedUrl;
}

/** Best-effort view analytics. Swallows errors — tracking must not break reads. */
export async function recordResourceView(resourceId: string, userId: string, orgId?: string): Promise<void> {
  const { error } = await supabase.from('resource_views').insert({
    resource_id: resourceId,
    user_id: userId,
    org_id: orgId,
  });
  if (error) console.warn('recordResourceView failed:', error.message);
}

