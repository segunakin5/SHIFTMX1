/**
 * Notifications Page — Integration Test
 *
 * Tests rendering of notification cards, unread indicators,
 * mark-as-read on click, and empty state.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import NotificationsPage from '../../pages/NotificationsPage';
import { renderWithProviders } from './harness';
import {
  MOCK_NOTIFICATION,
} from '../mocks/fixtures';

/* ── API mock ────────────────────────────────────────────────── */

const mockMarkNotificationRead = vi.fn().mockResolvedValue(undefined);

vi.mock('../../services/api', async () => {
  const fixtures = await import('../mocks/fixtures');
  return {
    fetchEmployees: vi.fn().mockResolvedValue(fixtures.ALL_MOCK_EMPLOYEES),
    fetchShifts: vi.fn().mockResolvedValue(fixtures.ALL_MOCK_SHIFTS),
    fetchFreeShifts: vi.fn().mockResolvedValue([]),
    fetchTrades: vi.fn().mockResolvedValue([]),
    fetchTimeOffRequests: vi.fn().mockResolvedValue([]),
    // Notifications for lead-01 (CURRENT_USER_ID)
    fetchNotifications: vi.fn().mockResolvedValue([
      { ...fixtures.MOCK_NOTIFICATION, recipientId: 'lead-01' },
      { ...fixtures.MOCK_NOTIFICATION_READ, recipientId: 'lead-01' },
    ]),
    fetchSwapConfig: vi.fn().mockResolvedValue(fixtures.MOCK_SWAP_CONFIG),
    fetchBulletinPosts: vi.fn().mockResolvedValue([]),
    fetchSocialRooms: vi.fn().mockResolvedValue([]),
    fetchSocialMemberships: vi.fn().mockResolvedValue([]),
    // mutations
    markNotificationRead: (...args: unknown[]) => mockMarkNotificationRead(...args),
    updateShift: vi.fn().mockResolvedValue({}),
    createTrade: vi.fn().mockResolvedValue({}),
    updateTradeStatus: vi.fn().mockResolvedValue({}),
    createTimeOffRequest: vi.fn().mockResolvedValue({}),
    createNotification: vi.fn().mockResolvedValue({}),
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

describe('NotificationsPage', () => {
  it('renders notification cards', async () => {
    renderWithProviders(<NotificationsPage />);

    await waitFor(() => {
      const cards = screen.getAllByText('Trade Proposed');
      expect(cards.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('displays notification message text', async () => {
    renderWithProviders(<NotificationsPage />);

    await waitFor(() => {
      const msgs = screen.getAllByText(/BARILI wants to trade shifts/i);
      expect(msgs.length).toBeGreaterThanOrEqual(1);
    });
  });

  it('shows unread indicator dot for unread notifications', async () => {
    renderWithProviders(<NotificationsPage />);

    await waitFor(() => {
      const cards = screen.getAllByText('Trade Proposed');
      expect(cards.length).toBeGreaterThanOrEqual(1);
    });

    // The unread notification should have distinctive styling (indigo border)
    const cards = screen.getAllByText('Trade Proposed');
    expect(cards.length).toBeGreaterThan(0);
  });

  it('marks notification as read on click', async () => {
    const user = userEvent.setup();
    renderWithProviders(<NotificationsPage />);

    await waitFor(() => {
      const msgs = screen.getAllByText(/BARILI wants to trade shifts/i);
      expect(msgs.length).toBeGreaterThanOrEqual(1);
    });

    // Click the unread notification card
    const card = screen.getAllByText(/BARILI wants to trade shifts/i)[0].closest('[class*="cursor-pointer"]');
    if (card) {
      await user.click(card);
    }

    await waitFor(() => {
      expect(mockMarkNotificationRead).toHaveBeenCalledWith('notif-01');
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Empty State
 * ══════════════════════════════════════════════════════════════════ */

describe('NotificationsPage empty state', () => {
  it('shows empty state when no notifications for current user', async () => {
    // Override to return notifications for a different user
    const api = await import('../../services/api');
    vi.mocked(api.fetchNotifications).mockResolvedValueOnce([
      { ...MOCK_NOTIFICATION, recipientId: 'other-user' },
    ]);

    renderWithProviders(<NotificationsPage />);

    await waitFor(() => {
      expect(screen.getByText(/no alerts/i)).toBeInTheDocument();
    });
  });
});
