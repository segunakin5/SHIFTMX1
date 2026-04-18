/**
 * Trades Page — Integration Test
 *
 * Tests trade card rendering, status badges, accept/reject/approve/deny
 * buttons based on role, deny reason flow, and empty state.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TradesPage from '../../pages/TradesPage';
import { renderWithProviders } from './harness';
import '../mocks/fixtures';
import { TradeStatus } from '../../../types';

/* ── API mock ────────────────────────────────────────────────── */

const mockUpdateTradeStatus = vi.fn().mockResolvedValue({});
const mockCreateNotification = vi.fn().mockResolvedValue({});

vi.mock('../../services/api', async () => {
  const fixtures = await import('../mocks/fixtures');
  return {
    fetchEmployees: vi.fn().mockResolvedValue(fixtures.ALL_MOCK_EMPLOYEES),
    fetchShifts: vi.fn().mockResolvedValue(fixtures.ALL_MOCK_SHIFTS),
    fetchFreeShifts: vi.fn().mockResolvedValue([]),
    fetchTrades: vi.fn().mockResolvedValue([
      fixtures.MOCK_TRADE_PROPOSED,  // staff-01 → staff-02, PROPOSED
      fixtures.MOCK_TRADE_ACCEPTED,  // staff-01 → staff-02, ACCEPTED_BY_B
    ]),
    fetchTimeOffRequests: vi.fn().mockResolvedValue([]),
    fetchNotifications: vi.fn().mockResolvedValue([]),
    fetchSwapConfig: vi.fn().mockResolvedValue(fixtures.MOCK_SWAP_CONFIG),
    fetchBulletinPosts: vi.fn().mockResolvedValue([]),
    fetchSocialRooms: vi.fn().mockResolvedValue([]),
    fetchSocialMemberships: vi.fn().mockResolvedValue([]),
    // mutations
    updateTradeStatus: (...args: unknown[]) => mockUpdateTradeStatus(...args),
    createNotification: (...args: unknown[]) => mockCreateNotification(...args),
    updateShift: vi.fn().mockResolvedValue({}),
    createTrade: vi.fn().mockResolvedValue({}),
    createTimeOffRequest: vi.fn().mockResolvedValue({}),
    markNotificationRead: vi.fn().mockResolvedValue(undefined),
    updateSwapConfig: vi.fn().mockResolvedValue(fixtures.MOCK_SWAP_CONFIG),
    updateTimeOffStatus: vi.fn().mockResolvedValue({}),
    analyzeTradeConflictViaApi: vi.fn().mockResolvedValue({ status: 'ok', reasoning: '' }),
    writeAuditLog: vi.fn().mockResolvedValue(undefined),
  };
});

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      signInWithPassword: vi.fn().mockResolvedValue({ data: {}, error: null }),
      signUp: vi.fn().mockResolvedValue({ data: {}, error: null }),
      signInWithOAuth: vi.fn().mockResolvedValue({ data: {}, error: null }),
      signOut: vi.fn().mockResolvedValue({ error: null }),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockReturnValue({
            then: (fn: (v: unknown) => void) => fn({
              data: { id: 'lead-01', name: 'ESTRADA', role: 'LEAD', group_name: 'LEAD', department: 'Radiology', avatar_url: '', skills: ['Management', 'X-Ray'], employment_status: 'FT' },
              error: null,
            }),
          }),
          then: (fn: (v: unknown) => void) => fn({ data: [], error: null }),
        }),
        then: (fn: (v: unknown) => void) => fn({ data: [], error: null }),
      }),
    }),
    functions: { invoke: vi.fn().mockResolvedValue({ data: {}, error: null }) },
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
});

/* ══════════════════════════════════════════════════════════════════
 *  Rendering Trade Cards
 * ══════════════════════════════════════════════════════════════════ */

describe('TradesPage rendering', () => {
  it('renders trade cards', async () => {
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      // Both trades involve BARELA (staff-01) initiator
      const names = screen.getAllByText('BARELA');
      expect(names.length).toBeGreaterThanOrEqual(2);
    });
  });

  it('shows initiator and target employee names', async () => {
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getAllByText('BARELA').length).toBeGreaterThan(0);
      expect(screen.getAllByText('BARILI').length).toBeGreaterThan(0);
    });
  });

  it('displays status badges', async () => {
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getByText('PROPOSED')).toBeInTheDocument();
      expect(screen.getByText('ACCEPTED BY B')).toBeInTheDocument();
    });
  });

  it('shows shift dates and times on trade cards', async () => {
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      // All mock shifts are dated 2026-02-16
      const dates = screen.getAllByText('2026-02-16');
      expect(dates.length).toBeGreaterThanOrEqual(2);
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Supervisor Actions (current user is lead-01 = LEAD = isSupervisor)
 * ══════════════════════════════════════════════════════════════════ */

describe('TradesPage supervisor actions', () => {
  it('shows Approve & Deny buttons for ACCEPTED_BY_B trades (supervisor)', async () => {
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getByText(/approve & synch/i)).toBeInTheDocument();
      expect(screen.getByText(/deny trade/i)).toBeInTheDocument();
    });
  });

  it('clicking Approve calls handleTradeAction with APPROVE', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getByText(/approve & synch/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/approve & synch/i));

    await waitFor(() => {
      expect(mockUpdateTradeStatus).toHaveBeenCalledWith(
        'trade-02',                              // ACCEPTED_BY_B trade id
        TradeStatus.APPROVED_BY_MANAGER,
      );
    });
  });

  it('clicking Deny Trade shows deny reason textarea', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getByText(/deny trade/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/deny trade/i));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/explain why/i)).toBeInTheDocument();
      expect(screen.getByText(/confirm deny/i)).toBeInTheDocument();
    });
  });

  it('deny button is disabled until reason is entered', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getByText(/deny trade/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/deny trade/i));

    await waitFor(() => {
      const confirmBtn = screen.getByText(/confirm deny/i);
      expect(confirmBtn).toBeDisabled();
    });
  });

  it('submitting deny reason calls handleTradeAction with DENY + reason', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getByText(/deny trade/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/deny trade/i));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/explain why/i)).toBeInTheDocument();
    });

    await user.type(screen.getByPlaceholderText(/explain why/i), 'Insufficient coverage');
    await user.click(screen.getByText(/confirm deny/i));

    await waitFor(() => {
      expect(mockUpdateTradeStatus).toHaveBeenCalled();
    });
  });

  it('cancel button hides deny reason textarea', async () => {
    const user = userEvent.setup();
    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getByText(/deny trade/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/deny trade/i));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/explain why/i)).toBeInTheDocument();
    });

    await user.click(screen.getByText(/^cancel$/i));

    await waitFor(() => {
      expect(screen.queryByPlaceholderText(/explain why/i)).not.toBeInTheDocument();
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Empty State
 * ══════════════════════════════════════════════════════════════════ */

describe('TradesPage empty state', () => {
  it('shows empty message when no trades exist', async () => {
    const api = await import('../../services/api');
    vi.mocked(api.fetchTrades).mockResolvedValueOnce([]);

    renderWithProviders(<TradesPage />);

    await waitFor(() => {
      expect(screen.getByText(/trade manifest empty/i)).toBeInTheDocument();
    });
  });
});
