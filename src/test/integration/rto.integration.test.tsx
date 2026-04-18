/**
 * RTO Page — Integration Test
 *
 * Tests the time-off request form rendering, submission, supervisor
 * approval/deny flow, and form field interactions.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RTOPage from '../../pages/RTOPage';
import { renderWithProviders } from './harness';
import '../mocks/fixtures';

/* ── API mock ────────────────────────────────────────────────── */

const mockCreateTimeOffRequest = vi.fn().mockResolvedValue({});
const mockUpdateTimeOffStatus = vi.fn().mockResolvedValue({});

vi.mock('../../services/api', async () => {
  const fixtures = await import('../mocks/fixtures');
  return {
    fetchEmployees: vi.fn().mockResolvedValue(fixtures.ALL_MOCK_EMPLOYEES),
    fetchShifts: vi.fn().mockResolvedValue(fixtures.ALL_MOCK_SHIFTS),
    fetchFreeShifts: vi.fn().mockResolvedValue([]),
    fetchTrades: vi.fn().mockResolvedValue([]),
    fetchTimeOffRequests: vi.fn().mockResolvedValue([fixtures.MOCK_RTO_PENDING]),
    fetchNotifications: vi.fn().mockResolvedValue([]),
    fetchSwapConfig: vi.fn().mockResolvedValue({ ...fixtures.MOCK_SWAP_CONFIG, rtoApprovalMode: 'lead_or_manager' }),
    fetchBulletinPosts: vi.fn().mockResolvedValue([]),
    fetchSocialRooms: vi.fn().mockResolvedValue([]),
    fetchSocialMemberships: vi.fn().mockResolvedValue([]),
    // mutations
    createTimeOffRequest: (...args: unknown[]) => mockCreateTimeOffRequest(...args),
    updateTimeOffStatus: (...args: unknown[]) => mockUpdateTimeOffStatus(...args),
    updateShift: vi.fn().mockResolvedValue({}),
    createTrade: vi.fn().mockResolvedValue({}),
    updateTradeStatus: vi.fn().mockResolvedValue({}),
    createNotification: vi.fn().mockResolvedValue({}),
    markNotificationRead: vi.fn().mockResolvedValue(undefined),
    updateSwapConfig: vi.fn().mockResolvedValue({ ...fixtures.MOCK_SWAP_CONFIG, rtoApprovalMode: 'lead_or_manager' }),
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
 *  RTO Form Rendering
 * ══════════════════════════════════════════════════════════════════ */

describe('RTOPage form rendering', () => {
  it('renders the time off request form', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByText(/time off request/i)).toBeInTheDocument();
    });
  });

  it('has a Request Type dropdown with options', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByText(/request type/i)).toBeInTheDocument();
      expect(screen.getByDisplayValue(/paid time off/i)).toBeInTheDocument();
    });
  });

  it('has Start Date and End Date inputs', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByText(/start date/i)).toBeInTheDocument();
      expect(screen.getByText(/end date/i)).toBeInTheDocument();
    });
  });

  it('has a reason/comments textarea', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/provide brief context/i)).toBeInTheDocument();
    });
  });

  it('has a Submit Request button', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /submit request/i })).toBeInTheDocument();
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  RTO Form Interaction
 * ══════════════════════════════════════════════════════════════════ */

describe('RTOPage form interaction', () => {
  it('allows typing a reason', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/provide brief context/i)).toBeInTheDocument();
    });

    const textarea = screen.getByPlaceholderText(/provide brief context/i);
    await user.type(textarea, 'Family emergency');

    expect(textarea).toHaveValue('Family emergency');
  });

  it('allows selecting a different request type', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByDisplayValue(/paid time off/i)).toBeInTheDocument();
    });

    const select = screen.getByDisplayValue(/paid time off/i);
    await user.selectOptions(select, 'SL');

    expect(select).toHaveValue('SL');
  });

  it('submits the form on button click', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /submit request/i })).toBeInTheDocument();
    });

    // Fill in required date fields before submitting
    const dateInputs = document.querySelectorAll('input[type="date"]');
    fireEvent.change(dateInputs[0], { target: { value: '2026-03-10' } });
    fireEvent.change(dateInputs[1], { target: { value: '2026-03-12' } });

    await user.click(screen.getByRole('button', { name: /submit request/i }));

    // Form submission should trigger the createTimeOffRequest mutation
    await waitFor(() => {
      expect(mockCreateTimeOffRequest).toHaveBeenCalled();
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Supervisor Approval Section (user is LEAD → isSupervisor)
 * ══════════════════════════════════════════════════════════════════ */

describe('RTOPage supervisor section', () => {
  it('shows Pending Approvals section for supervisor', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByText(/pending approvals/i)).toBeInTheDocument();
    });
  });

  it('displays pending RTO with employee name and type', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByText('BARELA')).toBeInTheDocument();
      expect(screen.getByText('PTO')).toBeInTheDocument();
    });
  });

  it('shows Approve and Deny buttons', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^approve$/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^deny$/i })).toBeInTheDocument();
    });
  });

  it('clicking Approve calls handleRTOAction with APPROVE', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^approve$/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^approve$/i }));

    await waitFor(() => {
      expect(mockUpdateTimeOffStatus).toHaveBeenCalledWith('rto-01', 'APPROVED');
    });
  });

  it('clicking Deny shows deny reason textarea', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^deny$/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^deny$/i }));

    await waitFor(() => {
      expect(screen.getByPlaceholderText(/explain why this request/i)).toBeInTheDocument();
    });
  });

  it('deny reason required before confirming', async () => {
    const user = userEvent.setup();
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^deny$/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /^deny$/i }));

    await waitFor(() => {
      const confirmBtn = screen.getByText(/confirm deny/i);
      expect(confirmBtn).toBeDisabled();
    });

    // Type a reason
    await user.type(screen.getByPlaceholderText(/explain why this request/i), 'Short staffed that week');

    await waitFor(() => {
      const confirmBtn = screen.getByText(/confirm deny/i);
      expect(confirmBtn).not.toBeDisabled();
    });
  });

  it('shows request date range and reason', async () => {
    renderWithProviders(<RTOPage />);

    await waitFor(() => {
      // Dates from MOCK_RTO_PENDING: 2026-03-01 — 2026-03-03
      expect(screen.getByText(/2026-03-01/)).toBeInTheDocument();
      expect(screen.getByText(/2026-03-03/)).toBeInTheDocument();
      expect(screen.getByText(/family vacation/i)).toBeInTheDocument();
    });
  });
});
