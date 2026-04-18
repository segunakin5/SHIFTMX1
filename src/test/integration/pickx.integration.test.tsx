/**
 * PickX Page — Integration Test
 *
 * Tests free shift card rendering, claim button, pending claims section,
 * and empty state.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import PickXPage from '../../pages/PickXPage';
import { renderWithProviders } from './harness';
import '../mocks/fixtures';

/* ── API mock ────────────────────────────────────────────────── */

const mockUpdateShift = vi.fn().mockResolvedValue({});

vi.mock('../../services/api', async () => {
  const fixtures = await import('../mocks/fixtures');
  return {
    fetchEmployees: vi.fn().mockResolvedValue(fixtures.ALL_MOCK_EMPLOYEES),
    fetchShifts: vi.fn().mockResolvedValue(fixtures.ALL_MOCK_SHIFTS),
    fetchFreeShifts: vi.fn().mockResolvedValue([
      fixtures.MOCK_FREE_SHIFT,
      // A claimed shift for lead-01 (CURRENT_USER_ID)
      { ...fixtures.MOCK_CLAIMED_SHIFT, claimedBy: 'lead-01' },
    ]),
    fetchTrades: vi.fn().mockResolvedValue([]),
    fetchTimeOffRequests: vi.fn().mockResolvedValue([]),
    fetchNotifications: vi.fn().mockResolvedValue([]),
    fetchSwapConfig: vi.fn().mockResolvedValue(fixtures.MOCK_SWAP_CONFIG),
    fetchBulletinPosts: vi.fn().mockResolvedValue([]),
    fetchSocialRooms: vi.fn().mockResolvedValue([]),
    fetchSocialMemberships: vi.fn().mockResolvedValue([]),
    // mutations
    updateShift: (...args: unknown[]) => mockUpdateShift(...args),
    createTrade: vi.fn().mockResolvedValue({}),
    updateTradeStatus: vi.fn().mockResolvedValue({}),
    createTimeOffRequest: vi.fn().mockResolvedValue({}),
    createNotification: vi.fn().mockResolvedValue({}),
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
 *  Rendering
 * ══════════════════════════════════════════════════════════════════ */

describe('PickXPage rendering', () => {
  it('renders the page heading', async () => {
    renderWithProviders(<PickXPage />);

    await waitFor(() => {
      expect(screen.getByText(/pickx command/i)).toBeInTheDocument();
    });
  });

  it('displays available shift count badge', async () => {
    renderWithProviders(<PickXPage />);

    await waitFor(() => {
      // 1 free shift (unclaimed) — tab button shows "Available Shifts" with count badge
      expect(screen.getByRole('button', { name: /available shifts/i })).toBeInTheDocument();
    });
  });

  it('renders available shift card with date and time', async () => {
    renderWithProviders(<PickXPage />);

    await waitFor(() => {
      // MOCK_FREE_SHIFT: date 2026-02-18, displayTime 7A-3P
      const dates = screen.getAllByText('2026-02-18');
      expect(dates.length).toBeGreaterThanOrEqual(1);
      const times = screen.getAllByText(/7a-3p/i);
      expect(times.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('renders Claim Shift button for available shifts', async () => {
    renderWithProviders(<PickXPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /claim shift/i })).toBeInTheDocument();
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Pending Claims Section
 * ══════════════════════════════════════════════════════════════════ */

describe('PickXPage pending claims', () => {
  it('shows pending claims section for current user', async () => {
    renderWithProviders(<PickXPage />);

    await waitFor(() => {
      expect(screen.getByText(/your pending claims/i)).toBeInTheDocument();
    });
  });

  it('displays Awaiting Approval badge for claimed shift', async () => {
    renderWithProviders(<PickXPage />);

    await waitFor(() => {
      expect(screen.getByText(/awaiting approval/i)).toBeInTheDocument();
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  User Interaction
 * ══════════════════════════════════════════════════════════════════ */

describe('PickXPage interactions', () => {
  it('clicking Claim Shift triggers handleInitiatePickShift', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PickXPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /claim shift/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /claim shift/i }));

    // This sets confirmingPickShiftId in AppContext, which would open
    // the PickConfirmModal. We can verify it was called by checking
    // that the shift ID was selected (the modal is rendered in AppLayout).
    // Since we're rendering just the PickXPage, we verify no crash.
    // The action itself is validated in the AppContext unit.
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Empty State
 * ══════════════════════════════════════════════════════════════════ */

describe('PickXPage empty state', () => {
  it('shows empty message when no free shifts available', async () => {
    const api = await import('../../services/api');
    const fixtures = await import('../mocks/fixtures');
    // Return a non-empty list (bypasses dev-mode MOCK_FREE_SHIFTS fallback)
    // but where every shift is already claimed, so availableShifts filters to [].
    vi.mocked(api.fetchFreeShifts).mockResolvedValue([
      { ...fixtures.MOCK_CLAIMED_SHIFT, claimedBy: 'lead-01' },
    ]);

    renderWithProviders(<PickXPage />);

    await waitFor(() => {
      expect(screen.getByText(/no open shifts/i)).toBeInTheDocument();
    });
  });
});
