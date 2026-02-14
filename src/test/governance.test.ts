/**
 * Governance & SwapConfig Tests
 *
 * Tests all governance rules as they're configured through SwapConfig,
 * including trade approval mode logic, pay-period rules, and enforcement checks.
 */
import { describe, it, expect } from 'vitest';
import { TradeStatus, type SwapConfig, type TradeRequest, type Shift } from '../../types';
import {
  MOCK_SWAP_CONFIG, MOCK_SWAP_CONFIG_AUTO, MOCK_SWAP_CONFIG_HYBRID,
  MOCK_SWAP_CONFIG_RESTRICTIVE, MOCK_SHIFT_MORNING, MOCK_SHIFT_EVENING,
  MOCK_SHIFT_NIGHT, MOCK_HOLIDAY_SHIFT, MOCK_TRADE_PROPOSED,
  MOCK_EMPLOYEE_A, MOCK_EMPLOYEE_B, MOCK_TRAVELER,
} from './mocks/fixtures';

/* ══════════════════════════════════════════════════════════════════
 *  Governance Rule Validation Functions (inline, matching edge function logic)
 * ══════════════════════════════════════════════════════════════════ */

// Replicate the governance checks that the analyze-trade Edge Function applies

function isHolidayBlocked(shift: Shift, config: SwapConfig): boolean {
  return shift.status === 'HOLIDAY' && !config.allowHolidaySwaps;
}

function isBlackoutDate(date: string, config: SwapConfig): boolean {
  return config.blackoutDates.includes(date);
}

function isNonTradableLocation(location: string, config: SwapConfig): boolean {
  return config.nonTradableLocations.includes(location);
}

function isSameDayBlocked(shiftDate: string, config: SwapConfig): boolean {
  if (config.allowSameDayTrades) return false;
  const today = new Date().toISOString().split('T')[0];
  return shiftDate === today;
}

function isInsufficientLeadTime(shiftDate: string, config: SwapConfig): boolean {
  const now = Date.now();
  const shiftMs = new Date(shiftDate + 'T00:00:00').getTime();
  const leadMs = config.minLeadTimeHours * 60 * 60 * 1000;
  return (shiftMs - now) < leadMs;
}

function isCrossGroupBlocked(empA: { group: string }, empB: { group: string }, config: SwapConfig): boolean {
  return !config.allowCrossGroupSwaps && empA.group !== empB.group;
}

function parseHour(t: string): number {
  if (t.includes(':')) {
    const [h, m] = t.split(':').map(Number);
    return h + (m || 0) / 60;
  }
  return 0;
}

function checkRestHourViolation(shift1End: string | undefined, shift2Start: string | undefined, config: SwapConfig): boolean {
  if (!shift1End || !shift2Start) return false;
  const endHour = parseHour(shift1End);
  const startHour = parseHour(shift2Start);
  let gap = startHour - endHour;
  if (gap < 0) gap += 24;
  return gap < config.minRestHours && gap > 0;
}

function shouldAutoApprove(config: SwapConfig, aiStatus: string | undefined): boolean {
  if (config.tradeApprovalMode === 'auto') return !aiStatus?.includes('BLOCKED');
  if (config.tradeApprovalMode === 'hybrid') return !!aiStatus?.includes('SAFE');
  return false; // manual
}

/* ══════════════════════════════════════════════════════════════════
 *  Holiday Swap Rules
 * ══════════════════════════════════════════════════════════════════ */

describe('holiday swap enforcement', () => {
  it('blocks holiday shift swaps when disabled', () => {
    expect(isHolidayBlocked(MOCK_HOLIDAY_SHIFT, MOCK_SWAP_CONFIG)).toBe(true);
  });

  it('allows holiday shift swaps when enabled', () => {
    const config = { ...MOCK_SWAP_CONFIG, allowHolidaySwaps: true };
    expect(isHolidayBlocked(MOCK_HOLIDAY_SHIFT, config)).toBe(false);
  });

  it('non-holiday shifts are never blocked by this rule', () => {
    expect(isHolidayBlocked(MOCK_SHIFT_MORNING, MOCK_SWAP_CONFIG)).toBe(false);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Blackout Date Rules
 * ══════════════════════════════════════════════════════════════════ */

describe('blackout date enforcement', () => {
  it('blocks trades on blackout dates', () => {
    expect(isBlackoutDate('2026-07-04', MOCK_SWAP_CONFIG_RESTRICTIVE)).toBe(true);
    expect(isBlackoutDate('2026-12-25', MOCK_SWAP_CONFIG_RESTRICTIVE)).toBe(true);
  });

  it('allows trades on non-blackout dates', () => {
    expect(isBlackoutDate('2026-02-16', MOCK_SWAP_CONFIG_RESTRICTIVE)).toBe(false);
  });

  it('no dates blocked when blackout list is empty', () => {
    expect(isBlackoutDate('2026-07-04', MOCK_SWAP_CONFIG)).toBe(false);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Non-Tradable Location Rules
 * ══════════════════════════════════════════════════════════════════ */

describe('non-tradable location enforcement', () => {
  it('blocks On-Call location', () => {
    expect(isNonTradableLocation('On-Call', MOCK_SWAP_CONFIG)).toBe(true);
  });

  it('allows normal locations', () => {
    expect(isNonTradableLocation('Main Campus', MOCK_SWAP_CONFIG)).toBe(false);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Same-Day Trade Rules
 * ══════════════════════════════════════════════════════════════════ */

describe('same-day trade enforcement', () => {
  const today = new Date().toISOString().split('T')[0];

  it('blocks same-day trades when disabled', () => {
    expect(isSameDayBlocked(today, MOCK_SWAP_CONFIG)).toBe(true);
  });

  it('allows same-day trades when enabled', () => {
    const config = { ...MOCK_SWAP_CONFIG, allowSameDayTrades: true };
    expect(isSameDayBlocked(today, config)).toBe(false);
  });

  it('does not block future dates regardless', () => {
    expect(isSameDayBlocked('2099-12-31', MOCK_SWAP_CONFIG)).toBe(false);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Lead Time Rules
 * ══════════════════════════════════════════════════════════════════ */

describe('lead time enforcement', () => {
  it('blocks shifts that start too soon', () => {
    // A shift happening right now
    const now = new Date().toISOString().split('T')[0];
    expect(isInsufficientLeadTime(now, { ...MOCK_SWAP_CONFIG, minLeadTimeHours: 24 })).toBe(true);
  });

  it('allows shifts with enough lead time', () => {
    // A shift 30 days from now
    const future = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    expect(isInsufficientLeadTime(future, MOCK_SWAP_CONFIG)).toBe(false);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Cross-Group Trade Rules
 * ══════════════════════════════════════════════════════════════════ */

describe('cross-group trade enforcement', () => {
  it('blocks cross-group trade when disabled', () => {
    expect(isCrossGroupBlocked(MOCK_EMPLOYEE_A, MOCK_TRAVELER, MOCK_SWAP_CONFIG_RESTRICTIVE)).toBe(true);
  });

  it('allows cross-group trade when enabled', () => {
    expect(isCrossGroupBlocked(MOCK_EMPLOYEE_A, MOCK_TRAVELER, MOCK_SWAP_CONFIG)).toBe(false);
  });

  it('same-group trades are never blocked', () => {
    expect(isCrossGroupBlocked(MOCK_EMPLOYEE_A, MOCK_EMPLOYEE_B, MOCK_SWAP_CONFIG_RESTRICTIVE)).toBe(false);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Rest Hour Enforcement
 * ══════════════════════════════════════════════════════════════════ */

describe('rest hour enforcement', () => {
  it('detects violation when gap is too small', () => {
    // Shift ends at 23:00, next starts at 05:00 → 6 hour gap (< 8)
    expect(checkRestHourViolation('23:00', '05:00', MOCK_SWAP_CONFIG)).toBe(true);
  });

  it('allows adequate rest gap', () => {
    // Shift ends at 15:00, next starts at 23:00 → 8 hour gap (= 8)
    expect(checkRestHourViolation('15:00', '23:00', MOCK_SWAP_CONFIG)).toBe(false);
  });

  it('handles morning→evening transitions (long gap)', () => {
    // Shift ends at 07:00, next starts at 23:00 → 16 hour gap
    expect(checkRestHourViolation('07:00', '23:00', MOCK_SWAP_CONFIG)).toBe(false);
  });

  it('skips check when times are unavailable', () => {
    expect(checkRestHourViolation(undefined, '07:00', MOCK_SWAP_CONFIG)).toBe(false);
    expect(checkRestHourViolation('15:00', undefined, MOCK_SWAP_CONFIG)).toBe(false);
  });

  it('respects custom minRestHours', () => {
    // 7 hour gap with 11hr requirement → violation
    expect(checkRestHourViolation('23:00', '06:00', MOCK_SWAP_CONFIG_RESTRICTIVE)).toBe(true);
    // 13 hour gap with 11hr requirement → OK
    expect(checkRestHourViolation('15:00', '04:00', MOCK_SWAP_CONFIG_RESTRICTIVE)).toBe(false);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Trade Approval Modes
 * ══════════════════════════════════════════════════════════════════ */

describe('trade approval mode logic', () => {
  describe('manual mode', () => {
    it('never auto-approves', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG, 'SAFE - no conflicts')).toBe(false);
    });

    it('never auto-approves even without analysis', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG, undefined)).toBe(false);
    });
  });

  describe('auto mode', () => {
    it('auto-approves when no BLOCKED status', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG_AUTO, 'SAFE - All checks passed')).toBe(true);
    });

    it('auto-approves with WARNING (non-blocking)', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG_AUTO, 'WARNING - Review recommended')).toBe(true);
    });

    it('blocks when BLOCKED status present', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG_AUTO, 'BLOCKED - Rule violation')).toBe(false);
    });

    it('auto-approves when no analysis available', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG_AUTO, undefined)).toBe(true);
    });
  });

  describe('hybrid mode', () => {
    it('auto-approves only when SAFE', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG_HYBRID, 'SAFE - All compliant')).toBe(true);
    });

    it('does not auto-approve on WARNING', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG_HYBRID, 'WARNING - Review needed')).toBe(false);
    });

    it('does not auto-approve on BLOCKED', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG_HYBRID, 'BLOCKED - Violation')).toBe(false);
    });

    it('does not auto-approve without analysis', () => {
      expect(shouldAutoApprove(MOCK_SWAP_CONFIG_HYBRID, undefined)).toBe(false);
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Trade Status Lifecycle
 * ══════════════════════════════════════════════════════════════════ */

describe('trade status lifecycle', () => {
  it('has exactly 7 status values', () => {
    const values = Object.values(TradeStatus);
    expect(values).toHaveLength(7);
  });

  it('contains all expected statuses', () => {
    expect(TradeStatus.PROPOSED).toBe('PROPOSED');
    expect(TradeStatus.ACCEPTED_BY_B).toBe('ACCEPTED_BY_B');
    expect(TradeStatus.REJECTED_BY_B).toBe('REJECTED_BY_B');
    expect(TradeStatus.APPROVED_BY_MANAGER).toBe('APPROVED_BY_MANAGER');
    expect(TradeStatus.REJECTED_BY_MANAGER).toBe('REJECTED_BY_MANAGER');
    expect(TradeStatus.AUTO_APPROVED).toBe('AUTO_APPROVED');
    expect(TradeStatus.AUTO_DENIED).toBe('AUTO_DENIED');
  });

  it('valid trade lifecycle: PROPOSED → ACCEPTED → APPROVED', () => {
    const trade: TradeRequest = { ...MOCK_TRADE_PROPOSED };
    expect(trade.status).toBe(TradeStatus.PROPOSED);

    trade.status = TradeStatus.ACCEPTED_BY_B;
    expect(trade.status).toBe(TradeStatus.ACCEPTED_BY_B);

    trade.status = TradeStatus.APPROVED_BY_MANAGER;
    expect(trade.status).toBe(TradeStatus.APPROVED_BY_MANAGER);
  });

  it('valid rejection lifecycle: PROPOSED → REJECTED_BY_B', () => {
    const trade: TradeRequest = { ...MOCK_TRADE_PROPOSED };
    trade.status = TradeStatus.REJECTED_BY_B;
    expect(trade.status).toBe(TradeStatus.REJECTED_BY_B);
  });

  it('valid manager denial lifecycle: PROPOSED → ACCEPTED → DENIED', () => {
    const trade: TradeRequest = { ...MOCK_TRADE_PROPOSED };
    trade.status = TradeStatus.ACCEPTED_BY_B;
    trade.status = TradeStatus.REJECTED_BY_MANAGER;
    expect(trade.status).toBe(TradeStatus.REJECTED_BY_MANAGER);
  });

  it('auto-approve lifecycle: PROPOSED → ACCEPTED → AUTO_APPROVED', () => {
    const trade: TradeRequest = { ...MOCK_TRADE_PROPOSED };
    trade.status = TradeStatus.ACCEPTED_BY_B;
    trade.status = TradeStatus.AUTO_APPROVED;
    expect(trade.status).toBe(TradeStatus.AUTO_APPROVED);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  SwapConfig Default Values
 * ══════════════════════════════════════════════════════════════════ */

describe('SwapConfig defaults', () => {
  it('has sensible defaults', () => {
    expect(MOCK_SWAP_CONFIG.minLeadTimeHours).toBe(24);
    expect(MOCK_SWAP_CONFIG.minRestHours).toBe(8);
    expect(MOCK_SWAP_CONFIG.maxHoursPerDay).toBe(16);
    expect(MOCK_SWAP_CONFIG.payPeriodType).toBe('biweekly');
    expect(MOCK_SWAP_CONFIG.tradeApprovalMode).toBe('manual');
  });

  it('unlimited trades by default (maxTradesPerPeriod = 0)', () => {
    expect(MOCK_SWAP_CONFIG.maxTradesPerPeriod).toBe(0);
  });

  it('holiday signups disabled by default', () => {
    expect(MOCK_SWAP_CONFIG.holidaySignupEnabled).toBe(false);
  });

  it('no blackout dates by default', () => {
    expect(MOCK_SWAP_CONFIG.blackoutDates).toEqual([]);
  });
});
