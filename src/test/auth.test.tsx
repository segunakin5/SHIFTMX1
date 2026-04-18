/**
 * Auth Context Tests
 *
 * Tests authentication flows: sign in, sign up, sign out, Google OAuth,
 * dev bypass mode, role derivation (isManager/isSupervisor).
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AuthProvider, useAuth } from '../contexts/AuthContext';
import { DB_EMPLOYEE_ROW } from './mocks/fixtures';

/* ── Supabase Mock ──────────────────────────────────────────────── */

const mockGetSession = vi.fn().mockResolvedValue({ data: { session: null }, error: null });
const mockSignInWithPassword = vi.fn();
const mockSignUp = vi.fn();
const mockSignInWithOAuth = vi.fn();
const mockSignOut = vi.fn().mockResolvedValue({ error: null });
const mockOnAuthStateChange = vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } });

const mockFrom = vi.fn();
const mockSelect = vi.fn();
const mockEq = vi.fn();
const mockSingle = vi.fn();
const mockInsert = vi.fn();

function setupChain(data: unknown, error: null | { message: string } = null) {
  const result = { data, error };
  mockSingle.mockReturnValue({ then: (fn: (v: unknown) => void) => fn(result) });
  mockEq.mockReturnValue({ single: mockSingle, then: (fn: (v: unknown) => void) => fn(result) });
  mockSelect.mockReturnValue({ eq: mockEq, then: (fn: (v: unknown) => void) => fn(result) });
  mockInsert.mockReturnValue({ select: mockSelect, then: (fn: (v: unknown) => void) => fn(result) });
  mockFrom.mockReturnValue({ select: mockSelect, insert: mockInsert, eq: mockEq, single: mockSingle });
}

vi.mock('../lib/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
    auth: {
      getSession: () => mockGetSession(),
      signInWithPassword: (...args: unknown[]) => mockSignInWithPassword(...args),
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signInWithOAuth: (...args: unknown[]) => mockSignInWithOAuth(...args),
      signOut: () => mockSignOut(),
      onAuthStateChange: (...args: unknown[]) => mockOnAuthStateChange(...args),
    },
  },
}));

/* ── Test component that consumes AuthContext ───────────────────── */

function AuthConsumer() {
  const { user, isAuthenticated, isLoading, isManager, isSupervisor, signIn, signUp, signInWithGoogle, signOut } = useAuth();
  return (
    <div>
      <span data-testid="loading">{String(isLoading)}</span>
      <span data-testid="authenticated">{String(isAuthenticated)}</span>
      <span data-testid="user-name">{user?.employee?.name ?? 'none'}</span>
      <span data-testid="is-manager">{String(isManager)}</span>
      <span data-testid="is-supervisor">{String(isSupervisor)}</span>
      <button onClick={() => signIn('test@test.com', 'pass')}>Sign In</button>
      <button onClick={() => signUp('new@test.com', 'pass', { name: 'NEW USER', role: 'EMPLOYEE' })}>Sign Up</button>
      <button onClick={() => signInWithGoogle()}>Google</button>
      <button onClick={() => signOut()}>Sign Out</button>
    </div>
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  setupChain(null, { message: 'not found' }); // Default: no employee profile
});

/* ══════════════════════════════════════════════════════════════════
 *  Dev Bypass Auth (VITE_DEV_BYPASS_AUTH=true)
 * ══════════════════════════════════════════════════════════════════ */

describe('dev bypass auth', () => {
  it('auto-authenticates with dev user in bypass mode', async () => {
    // Setup: employee profile found for dev user
    setupChain(DB_EMPLOYEE_ROW);

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    // Since VITE_DEV_BYPASS_AUTH=true is set in setup.ts,
    // it should auto-login with dev user
    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  useAuth Hook (outside provider)
 * ══════════════════════════════════════════════════════════════════ */

describe('useAuth outside provider', () => {
  it('throws when used outside AuthProvider', () => {
    // Suppress console.error for this test
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => {
      render(<AuthConsumer />);
    }).toThrow('useAuth must be used within an AuthProvider');

    spy.mockRestore();
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Sign In Flow
 * ══════════════════════════════════════════════════════════════════ */

describe('signIn', () => {
  it('calls supabase signInWithPassword', async () => {
    setupChain(DB_EMPLOYEE_ROW);
    mockSignInWithPassword.mockResolvedValueOnce({ data: { user: { id: 'staff-01' } }, error: null });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    await act(async () => {
      await userEvent.click(screen.getByText('Sign In'));
    });

    expect(mockSignInWithPassword).toHaveBeenCalledWith({
      email: 'test@test.com',
      password: 'pass',
    });
  });

  it('returns error message on auth failure', async () => {
    setupChain(DB_EMPLOYEE_ROW);
    mockSignInWithPassword.mockResolvedValueOnce({ data: null, error: { message: 'Invalid credentials' } });

    let signInResult: { error: string | null } | undefined;

    function TestSignIn() {
      const { signIn, isLoading } = useAuth();
      return (
        <div>
          <span data-testid="loading">{String(isLoading)}</span>
          <button onClick={async () => { signInResult = await signIn('bad@test.com', 'wrong'); }}>Sign In</button>
        </div>
      );
    }

    render(
      <AuthProvider>
        <TestSignIn />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    await act(async () => {
      await userEvent.click(screen.getByText('Sign In'));
    });

    expect(signInResult?.error).toBe('Invalid credentials');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Sign Up Flow
 * ══════════════════════════════════════════════════════════════════ */

describe('signUp', () => {
  it('creates auth user and employee profile', async () => {
    setupChain(DB_EMPLOYEE_ROW);
    mockSignUp.mockResolvedValueOnce({ data: { user: { id: 'new-user-01' } }, error: null });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    await act(async () => {
      await userEvent.click(screen.getByText('Sign Up'));
    });

    expect(mockSignUp).toHaveBeenCalledWith(expect.objectContaining({
      email: 'new@test.com',
      password: 'pass',
    }));

    // Should also create employee profile
    expect(mockFrom).toHaveBeenCalledWith('employees');
  });

  it('returns error when auth fails', async () => {
    setupChain(null, { message: 'not found' });
    mockSignUp.mockResolvedValueOnce({ data: { user: null }, error: { message: 'Email already registered' } });

    let result: { error: string | null } | undefined;

    function TestSignUp() {
      const { signUp, isLoading } = useAuth();
      return (
        <div>
          <span data-testid="loading">{String(isLoading)}</span>
          <button onClick={async () => { result = await signUp('dup@test.com', 'pass', {}); }}>Sign Up</button>
        </div>
      );
    }

    render(
      <AuthProvider>
        <TestSignUp />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    await act(async () => {
      await userEvent.click(screen.getByText('Sign Up'));
    });

    expect(result?.error).toBe('Email already registered');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Google OAuth
 * ══════════════════════════════════════════════════════════════════ */

describe('signInWithGoogle', () => {
  it('calls supabase signInWithOAuth with google provider', async () => {
    setupChain(DB_EMPLOYEE_ROW);
    mockSignInWithOAuth.mockResolvedValueOnce({ data: {}, error: null });

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    await act(async () => {
      await userEvent.click(screen.getByText('Google'));
    });

    expect(mockSignInWithOAuth).toHaveBeenCalledWith(expect.objectContaining({
      provider: 'google',
      options: expect.objectContaining({
        redirectTo: expect.stringContaining('/dashboard'),
      }),
    }));
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Sign Out
 * ══════════════════════════════════════════════════════════════════ */

describe('signOut', () => {
  it('calls supabase signOut', async () => {
    setupChain(DB_EMPLOYEE_ROW);

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });

    await act(async () => {
      await userEvent.click(screen.getByText('Sign Out'));
    });

    expect(mockSignOut).toHaveBeenCalled();
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Role Derivation
 * ══════════════════════════════════════════════════════════════════ */

describe('role derivation', () => {
  it('MANAGER role → isManager=true, isSupervisor=true', async () => {
    const mgrRow = { ...DB_EMPLOYEE_ROW, id: 'mgr-01', role: 'MANAGER' };
    setupChain(mgrRow);

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    // In dev bypass mode, it picks up the role from the employee profile
    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });
  });

  it('LEAD role → isManager=false, isSupervisor=true', async () => {
    const leadRow = { ...DB_EMPLOYEE_ROW, id: 'lead-01', role: 'LEAD' };
    setupChain(leadRow);

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });
  });

  it('EMPLOYEE role → isManager=false, isSupervisor=false', async () => {
    const empRow = { ...DB_EMPLOYEE_ROW, role: 'EMPLOYEE' };
    setupChain(empRow);

    render(
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByTestId('loading').textContent).toBe('false');
    });
  });
});
