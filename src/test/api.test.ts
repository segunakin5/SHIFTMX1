/**
 * API Service Layer Tests
 *
 * Tests all Supabase CRUD operations and Edge Function calls
 * with mocked Supabase client.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { TradeStatus } from '../../types';
import {
  DB_EMPLOYEE_ROW, DB_SHIFT_ROW, DB_TRADE_ROW,
  DB_NOTIFICATION_ROW, DB_TIMEOFF_ROW, DB_SWAP_CONFIG_ROW,
} from './mocks/fixtures';

/* ── Mock Supabase before importing api ──────────────────────────── */

const mockSelect = vi.fn();
const mockInsert = vi.fn();
const mockUpdate = vi.fn();
const mockUpsert = vi.fn();
const mockEq = vi.fn();
const mockGte = vi.fn();
const mockLte = vi.fn();
const mockOrder = vi.fn();
const mockSingle = vi.fn();
const mockFunctionsInvoke = vi.fn();

// Build the chain — every method returns the builder
const builder: Record<string, ReturnType<typeof vi.fn>> = {};
[mockSelect, mockInsert, mockUpdate, mockUpsert, mockEq, mockGte, mockLte, mockOrder, mockSingle].forEach(fn => {
  fn.mockReturnValue(builder);
});
builder.select = mockSelect;
builder.insert = mockInsert;
builder.update = mockUpdate;
builder.upsert = mockUpsert;
builder.eq = mockEq;
builder.gte = mockGte;
builder.lte = mockLte;
builder.order = mockOrder;
builder.single = mockSingle;

const mockFrom = vi.fn().mockReturnValue(builder);

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
    functions: { invoke: (...args: unknown[]) => mockFunctionsInvoke(...args) },
  },
}));

// NOW import the api module (after mock is registered)
const api = await import('../services/api');

/* ── Helpers ──────────────────────────────────────────────────────── */

function mockResolve(data: unknown, error: null | { message: string } = null) {
  // Make builder awaitable with this result
  const result = { data, error };
  // Override the last method in chain to return a thenable
  mockOrder.mockReturnValue({ ...builder, then: (fn: (v: unknown) => void) => fn(result) });
  mockSingle.mockReturnValue({ ...builder, then: (fn: (v: unknown) => void) => fn(result) });
  mockSelect.mockReturnValue({ ...builder, then: (fn: (v: unknown) => void) => fn(result), eq: mockEq, gte: mockGte, lte: mockLte, order: mockOrder, single: mockSingle });
  mockInsert.mockReturnValue({ ...builder, then: (fn: (v: unknown) => void) => fn(result), select: mockSelect });
  mockUpdate.mockReturnValue({ ...builder, then: (fn: (v: unknown) => void) => fn(result), eq: mockEq, select: mockSelect });
  mockUpsert.mockReturnValue({ ...builder, then: (fn: (v: unknown) => void) => fn(result), select: mockSelect });
  mockEq.mockReturnValue({ ...builder, then: (fn: (v: unknown) => void) => fn(result), single: mockSingle, select: mockSelect, order: mockOrder });
}

beforeEach(() => {
  vi.clearAllMocks();
  // Reset chain
  [mockSelect, mockInsert, mockUpdate, mockUpsert, mockEq, mockGte, mockLte, mockOrder, mockSingle].forEach(fn => {
    fn.mockReturnValue(builder);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  EMPLOYEES
 * ══════════════════════════════════════════════════════════════════ */

describe('fetchEmployees', () => {
  it('returns mapped employees from raw DB rows', async () => {
    mockResolve([DB_EMPLOYEE_ROW]);
    const result = await api.fetchEmployees();
    expect(mockFrom).toHaveBeenCalledWith('employees');
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 'staff-01',
      name: 'BARELA',
      role: 'EMPLOYEE',
      group: 'STAFF',
      department: 'Radiology',
    });
  });

  it('maps avatar_url to avatar field', async () => {
    mockResolve([DB_EMPLOYEE_ROW]);
    const result = await api.fetchEmployees();
    expect(result[0].avatar).toBe('https://example.com/avatar.jpg');
  });

  it('returns empty array when no employees', async () => {
    mockResolve([]);
    const result = await api.fetchEmployees();
    expect(result).toEqual([]);
  });

  it('throws on DB error', async () => {
    mockResolve(null, { message: 'connection refused' });
    await expect(api.fetchEmployees()).rejects.toThrow('Failed to fetch employees');
  });
});

describe('fetchEmployee', () => {
  it('returns a single mapped employee', async () => {
    mockResolve(DB_EMPLOYEE_ROW);
    const result = await api.fetchEmployee('staff-01');
    expect(result.id).toBe('staff-01');
    expect(result.name).toBe('BARELA');
  });

  it('throws on not found', async () => {
    mockResolve(null, { message: 'Row not found' });
    await expect(api.fetchEmployee('fake-id')).rejects.toThrow('Failed to fetch employee');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  SHIFTS
 * ══════════════════════════════════════════════════════════════════ */

describe('fetchShifts', () => {
  it('returns mapped shifts', async () => {
    mockResolve([DB_SHIFT_ROW]);
    const result = await api.fetchShifts();
    expect(mockFrom).toHaveBeenCalledWith('shifts');
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({
      id: 'shift-morning-01',
      employeeId: 'staff-01',
      date: '2026-02-16',
      startTime: '07:00',
      endTime: '15:00',
      type: 'Morning',
    });
  });

  it('maps durationHours as number', async () => {
    mockResolve([{ ...DB_SHIFT_ROW, duration_hours: '8.5' }]);
    const result = await api.fetchShifts();
    expect(result[0].durationHours).toBe(8.5);
    expect(typeof result[0].durationHours).toBe('number');
  });

  it('handles null optional fields gracefully', async () => {
    const minimal = { ...DB_SHIFT_ROW, start_time: null, end_time: null, display_time: null, code: null, notes: null };
    mockResolve([minimal]);
    const result = await api.fetchShifts();
    expect(result[0].startTime).toBeUndefined();
    expect(result[0].endTime).toBeUndefined();
    expect(result[0].displayTime).toBeUndefined();
  });

  it('applies date range filters when provided', async () => {
    mockResolve([DB_SHIFT_ROW]);
    await api.fetchShifts({ start: '2026-02-01', end: '2026-02-28' });
    expect(mockGte).toHaveBeenCalled();
    expect(mockLte).toHaveBeenCalled();
  });

  it('throws on DB error', async () => {
    mockResolve(null, { message: 'timeout' });
    await expect(api.fetchShifts()).rejects.toThrow('Failed to fetch shifts');
  });
});

describe('fetchFreeShifts', () => {
  it('queries for unassigned shifts', async () => {
    mockResolve([{ ...DB_SHIFT_ROW, employee_id: 'unassigned' }]);
    const result = await api.fetchFreeShifts();
    expect(mockEq).toHaveBeenCalledWith('employee_id', 'unassigned');
    expect(result).toHaveLength(1);
  });
});

describe('updateShift', () => {
  it('maps app-level fields to DB columns', async () => {
    mockResolve(DB_SHIFT_ROW);
    await api.updateShift('shift-01', { employeeId: 'staff-02', notes: 'Test note' });
    expect(mockUpdate).toHaveBeenCalled();
    expect(mockEq).toHaveBeenCalledWith('id', 'shift-01');
  });

  it('handles claimedBy empty string → null', async () => {
    mockResolve(DB_SHIFT_ROW);
    await api.updateShift('shift-01', { claimedBy: '' });
    // The update call should convert empty string to null
    const updateCall = mockUpdate.mock.calls[0][0];
    expect(updateCall.claimed_by).toBeNull();
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  TRADES
 * ══════════════════════════════════════════════════════════════════ */

describe('fetchTrades', () => {
  it('returns mapped trade requests', async () => {
    mockResolve([DB_TRADE_ROW]);
    const result = await api.fetchTrades();
    expect(result[0]).toMatchObject({
      id: 'trade-01',
      initiatorId: 'staff-01',
      targetEmployeeId: 'staff-02',
      status: 'PROPOSED',
    });
  });

  it('converts created_at to numeric timestamp', async () => {
    mockResolve([DB_TRADE_ROW]);
    const result = await api.fetchTrades();
    expect(typeof result[0].timestamp).toBe('number');
    expect(result[0].timestamp).toBeGreaterThan(0);
  });
});

describe('createTrade', () => {
  it('inserts trade with correct DB column mapping', async () => {
    mockResolve(DB_TRADE_ROW);
    await api.createTrade({
      initiatorId: 'staff-01',
      targetShiftId: 'shift-evening-01',
      initiatorShiftId: 'shift-morning-01',
      targetEmployeeId: 'staff-02',
      status: 'PROPOSED' as TradeStatus,
    });
    expect(mockInsert).toHaveBeenCalled();
    const insertData = mockInsert.mock.calls[0][0];
    expect(insertData.initiator_id).toBe('staff-01');
    expect(insertData.target_shift_id).toBe('shift-evening-01');
  });
});

describe('updateTradeStatus', () => {
  it('updates trade status', async () => {
    mockResolve({ ...DB_TRADE_ROW, status: 'ACCEPTED_BY_B' });
    const result = await api.updateTradeStatus('trade-01', 'ACCEPTED_BY_B' as TradeStatus);
    expect(mockUpdate).toHaveBeenCalledWith({ status: 'ACCEPTED_BY_B' });
    expect(result.status).toBe('ACCEPTED_BY_B');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  TIME OFF
 * ══════════════════════════════════════════════════════════════════ */

describe('fetchTimeOffRequests', () => {
  it('returns mapped time-off requests', async () => {
    mockResolve([DB_TIMEOFF_ROW]);
    const result = await api.fetchTimeOffRequests();
    expect(result[0]).toMatchObject({
      id: 'rto-01',
      employeeId: 'staff-01',
      type: 'PTO',
      status: 'PENDING',
    });
  });

  it('filters by employee ID when provided', async () => {
    mockResolve([DB_TIMEOFF_ROW]);
    await api.fetchTimeOffRequests('staff-01');
    expect(mockEq).toHaveBeenCalledWith('employee_id', 'staff-01');
  });
});

describe('createTimeOffRequest', () => {
  it('inserts time-off request correctly', async () => {
    mockResolve(DB_TIMEOFF_ROW);
    await api.createTimeOffRequest({
      employeeId: 'staff-01',
      type: 'PTO',
      startDate: '2026-03-01',
      endDate: '2026-03-03',
      reason: 'Vacation',
      status: 'PENDING',
    });
    expect(mockInsert).toHaveBeenCalled();
    const inserted = mockInsert.mock.calls[0][0];
    expect(inserted.employee_id).toBe('staff-01');
    expect(inserted.type).toBe('PTO');
  });
});

describe('updateTimeOffStatus', () => {
  it('approves a time-off request', async () => {
    mockResolve({ ...DB_TIMEOFF_ROW, status: 'APPROVED' });
    const result = await api.updateTimeOffStatus('rto-01', 'APPROVED');
    expect(mockUpdate).toHaveBeenCalledWith({ status: 'APPROVED' });
    expect(result.status).toBe('APPROVED');
  });

  it('denies a time-off request', async () => {
    mockResolve({ ...DB_TIMEOFF_ROW, status: 'DENIED' });
    const result = await api.updateTimeOffStatus('rto-01', 'DENIED');
    expect(result.status).toBe('DENIED');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  NOTIFICATIONS
 * ══════════════════════════════════════════════════════════════════ */

describe('fetchNotifications', () => {
  it('returns mapped notifications for a recipient', async () => {
    mockResolve([DB_NOTIFICATION_ROW]);
    const result = await api.fetchNotifications('staff-01');
    expect(mockEq).toHaveBeenCalledWith('recipient_id', 'staff-01');
    expect(result[0]).toMatchObject({
      id: 'notif-01',
      recipientId: 'staff-01',
      title: 'Trade Proposed',
      read: false,
    });
  });
});

describe('createNotification', () => {
  it('inserts notification with correct mapping', async () => {
    mockResolve(DB_NOTIFICATION_ROW);
    await api.createNotification({
      recipientId: 'staff-01',
      title: 'Test',
      message: 'Hello',
      type: 'TRADE_UPDATE',
      read: false,
    });
    expect(mockInsert).toHaveBeenCalled();
    const inserted = mockInsert.mock.calls[0][0];
    expect(inserted.recipient_id).toBe('staff-01');
  });
});

describe('markNotificationRead', () => {
  it('marks a notification as read', async () => {
    mockResolve(null);
    await api.markNotificationRead('notif-01');
    expect(mockUpdate).toHaveBeenCalledWith({ read: true });
    expect(mockEq).toHaveBeenCalledWith('id', 'notif-01');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  SWAP CONFIG
 * ══════════════════════════════════════════════════════════════════ */

describe('fetchSwapConfig', () => {
  it('returns mapped swap config', async () => {
    mockResolve(DB_SWAP_CONFIG_ROW);
    const result = await api.fetchSwapConfig('Radiology');
    expect(result.minLeadTimeHours).toBe(24);
    expect(result.tradeApprovalMode).toBe('manual');
    expect(result.allowCrossGroupSwaps).toBe(true);
    expect(result.nonTradableLocations).toEqual(['On-Call']);
    expect(result.blackoutDates).toEqual([]);
  });

  it('returns defaults when no config found', async () => {
    mockResolve(null, { message: 'Row not found' });
    const result = await api.fetchSwapConfig('Unknown');
    expect(result).toEqual(api.DEFAULT_SWAP_CONFIG);
  });
});

describe('updateSwapConfig', () => {
  it('upserts config with correct column mapping', async () => {
    mockResolve(DB_SWAP_CONFIG_ROW);
    await api.updateSwapConfig('Radiology', api.DEFAULT_SWAP_CONFIG);
    expect(mockUpsert).toHaveBeenCalled();
    const upserted = mockUpsert.mock.calls[0][0];
    expect(upserted.department).toBe('Radiology');
    expect(upserted.min_lead_time_hours).toBe(24);
    expect(upserted.trade_approval_mode).toBe('manual');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  TRADE OVERRIDES
 * ══════════════════════════════════════════════════════════════════ */

describe('createTradeOverride', () => {
  it('inserts override with audit data', async () => {
    mockResolve(null);
    await api.createTradeOverride({
      tradeId: 'trade-01',
      overriddenBy: 'mgr-01',
      originalStatus: 'ACCEPTED_BY_B',
      newStatus: 'APPROVED_BY_MANAGER',
      reason: 'Manager override',
    });
    expect(mockFrom).toHaveBeenCalledWith('trade_overrides');
    expect(mockInsert).toHaveBeenCalled();
    const inserted = mockInsert.mock.calls[0][0];
    expect(inserted.trade_id).toBe('trade-01');
    expect(inserted.overridden_by).toBe('mgr-01');
    expect(inserted.reason).toBe('Manager override');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  AUDIT LOG
 * ══════════════════════════════════════════════════════════════════ */

describe('writeAuditLog', () => {
  it('writes audit entry to audit_log table', async () => {
    mockResolve(null);
    await api.writeAuditLog({
      actorId: 'mgr-01',
      action: 'TRADE_APPROVE',
      entityType: 'trade',
      entityId: 'trade-01',
      details: { reason: 'Approved by manager' },
    });
    expect(mockFrom).toHaveBeenCalledWith('audit_log');
    expect(mockInsert).toHaveBeenCalled();
    const inserted = mockInsert.mock.calls[0][0];
    expect(inserted.actor_id).toBe('mgr-01');
    expect(inserted.action).toBe('TRADE_APPROVE');
    expect(inserted.entity_type).toBe('trade');
  });

  it('does not throw on failure (fire-and-forget)', async () => {
    mockResolve(null, { message: 'DB down' });
    // Should not throw — just warn
    await expect(api.writeAuditLog({
      actorId: 'mgr-01',
      action: 'TEST',
      entityType: 'test',
      entityId: 'x',
    })).resolves.toBeUndefined();
  });

  it('uses empty object when details omitted', async () => {
    mockResolve(null);
    await api.writeAuditLog({
      actorId: 'mgr-01',
      action: 'TEST',
      entityType: 'test',
      entityId: 'x',
    });
    const inserted = mockInsert.mock.calls[0][0];
    expect(inserted.details).toEqual({});
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  EDGE FUNCTIONS (via supabase.functions.invoke)
 * ══════════════════════════════════════════════════════════════════ */

describe('analyzeTradeConflictViaApi', () => {
  it('calls analyze-trade Edge Function', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: { status: 'SAFE', reasoning: 'No conflicts' }, error: null });
    const result = await api.analyzeTradeConflictViaApi('staff-01', 'staff-02', 'shift-01', 'shift-02');
    expect(mockFunctionsInvoke).toHaveBeenCalledWith('analyze-trade', expect.objectContaining({
      body: { initiatorId: 'staff-01', targetEmployeeId: 'staff-02', initiatorShiftId: 'shift-01', targetShiftId: 'shift-02' },
    }));
    expect(result.status).toBe('SAFE');
  });

  it('returns WARNING fallback on Edge Function error', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: null, error: { message: 'Service unavailable' } });
    const result = await api.analyzeTradeConflictViaApi('a', 'b', 'c', 'd');
    expect(result.status).toBe('WARNING');
    expect(result.reasoning).toContain('unavailable');
  });
});

describe('provisionOrg', () => {
  it('calls provision-org Edge Function', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: { orgId: 'org-1', slug: 'acme' }, error: null });
    const result = await api.provisionOrg('Acme Corp', 'professional');
    expect(mockFunctionsInvoke).toHaveBeenCalledWith('provision-org', expect.objectContaining({
      body: { orgName: 'Acme Corp', planId: 'professional' },
    }));
    expect(result.orgId).toBe('org-1');
  });

  it('throws on failure', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: null, error: { message: 'Already exists' } });
    await expect(api.provisionOrg('Acme', 'starter')).rejects.toThrow('Failed to provision');
  });
});

describe('createCheckoutSession', () => {
  it('calls create-checkout Edge Function', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: { url: 'https://stripe.com/checkout/xx' }, error: null });
    const result = await api.createCheckoutSession('professional', true, 10);
    expect(mockFunctionsInvoke).toHaveBeenCalledWith('create-checkout', expect.objectContaining({
      body: { planId: 'professional', annual: true, seats: 10 },
    }));
    expect(result.url).toContain('stripe.com');
  });
});

describe('inviteMember', () => {
  it('calls invite-member Edge Function', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: { invitationId: 'inv-1' }, error: null });
    const result = await api.inviteMember('test@example.com', 'EMPLOYEE');
    expect(mockFunctionsInvoke).toHaveBeenCalledWith('invite-member', expect.objectContaining({
      body: { email: 'test@example.com', role: 'EMPLOYEE' },
    }));
    expect(result.invitationId).toBe('inv-1');
  });

  it('defaults role to EMPLOYEE', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: { invitationId: 'inv-2' }, error: null });
    await api.inviteMember('user@example.com');
    const body = mockFunctionsInvoke.mock.calls[0][1].body;
    expect(body.role).toBe('EMPLOYEE');
  });
});

describe('sendServerNotification', () => {
  it('calls send-notification Edge Function', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: {}, error: null });
    await api.sendServerNotification('staff-01', 'TRADE_UPDATE', 'Title', 'Message', 'trade-01');
    expect(mockFunctionsInvoke).toHaveBeenCalledWith('send-notification', expect.objectContaining({
      body: { recipientId: 'staff-01', type: 'TRADE_UPDATE', title: 'Title', message: 'Message', tradeId: 'trade-01' },
    }));
  });

  it('does not throw on failure (warn only)', async () => {
    mockFunctionsInvoke.mockResolvedValueOnce({ data: null, error: { message: 'fail' } });
    await expect(api.sendServerNotification('a', 'b', 'c', 'd')).resolves.toBeUndefined();
  });
});
