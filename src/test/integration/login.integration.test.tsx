/**
 * Login Page — Integration Test
 *
 * Tests the full login flow: form rendering, validation, email/password
 * sign-in, Google OAuth, error display, and navigation links.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginPage from '../../pages/LoginPage';
import { renderWithAuth } from './harness';

/* ── Supabase mock ──────────────────────────────────────────────── */

const mockSignIn = vi.fn().mockResolvedValue({ error: null });
const mockSignInWithGoogle = vi.fn().mockResolvedValue({ error: null });
const mockSignUp = vi.fn();
const mockSignOut = vi.fn();

vi.mock('../../lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
      signInWithPassword: (...args: unknown[]) => mockSignIn(...args),
      signUp: (...args: unknown[]) => mockSignUp(...args),
      signInWithOAuth: (...args: unknown[]) => mockSignInWithGoogle(...args),
      signOut: () => mockSignOut(),
      onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
    },
    from: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({
        eq: vi.fn().mockReturnValue({
          single: vi.fn().mockReturnValue({
            then: (fn: (v: unknown) => void) => fn({ data: null, error: { message: 'not found' } }),
          }),
          then: (fn: (v: unknown) => void) => fn({ data: null, error: null }),
        }),
        then: (fn: (v: unknown) => void) => fn({ data: null, error: null }),
      }),
      insert: vi.fn().mockReturnValue({
        select: vi.fn().mockReturnValue({
          single: vi.fn().mockReturnValue({
            then: (fn: (v: unknown) => void) => fn({ data: null, error: null }),
          }),
          then: (fn: (v: unknown) => void) => fn({ data: null, error: null }),
        }),
        then: (fn: (v: unknown) => void) => fn({ data: null, error: null }),
      }),
    }),
  },
}));

beforeEach(() => {
  vi.clearAllMocks();
  mockSignIn.mockResolvedValue({ error: null });
  mockSignInWithGoogle.mockResolvedValue({ error: null });
});

/* ══════════════════════════════════════════════════════════════════
 *  Rendering
 * ══════════════════════════════════════════════════════════════════ */

describe('LoginPage rendering', () => {
  it('renders email and password inputs', async () => {
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });
  });

  it('renders Sign In button', async () => {
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
    });
  });

  it('renders Google sign-in button', async () => {
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    });
  });

  it('renders "Sign up free" link', async () => {
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      const links = screen.getAllByText(/sign up free/i);
      expect(links.length).toBeGreaterThan(0);
    });
  });

  it('renders show/hide password toggle', async () => {
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByLabelText(/show password|hide password/i)).toBeInTheDocument();
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Form Interaction
 * ══════════════════════════════════════════════════════════════════ */

describe('LoginPage form interaction', () => {
  it('accepts email and password input', async () => {
    const user = userEvent.setup();
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    });

    const emailInput = screen.getByLabelText(/email address/i);
    const passwordInput = screen.getByLabelText('Password');

    await user.type(emailInput, 'admin@shiftmx.com');
    await user.type(passwordInput, 'MyP@ssw0rd');

    expect(emailInput).toHaveValue('admin@shiftmx.com');
    expect(passwordInput).toHaveValue('MyP@ssw0rd');
  });

  it('toggles password visibility', async () => {
    const user = userEvent.setup();
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByLabelText('Password')).toBeInTheDocument();
    });

    const passwordInput = screen.getByLabelText('Password');
    const toggleBtn = screen.getByLabelText(/show password/i);

    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(toggleBtn);
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByLabelText(/hide password/i));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('submits form and calls signIn', async () => {
    const user = userEvent.setup();
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/email address/i), 'admin@shiftmx.com');
    await user.type(screen.getByLabelText('Password'), 'secret123');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(mockSignIn).toHaveBeenCalledWith({
        email: 'admin@shiftmx.com',
        password: 'secret123',
      });
    });
  });

  it('displays error message on authentication failure', async () => {
    mockSignIn.mockResolvedValueOnce({ error: { message: 'Invalid login credentials' } });

    const user = userEvent.setup();
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByLabelText(/email address/i)).toBeInTheDocument();
    });

    await user.type(screen.getByLabelText(/email address/i), 'bad@email.com');
    await user.type(screen.getByLabelText('Password'), 'wrong');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/invalid login credentials/i);
    });
  });

  it('calls signInWithGoogle when Google button clicked', async () => {
    const user = userEvent.setup();
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /continue with google/i }));

    await waitFor(() => {
      expect(mockSignInWithGoogle).toHaveBeenCalled();
    });
  });

  it('shows Google OAuth error', async () => {
    mockSignInWithGoogle.mockResolvedValueOnce({ error: { message: 'OAuth popup blocked' } });

    const user = userEvent.setup();
    renderWithAuth(<LoginPage />, { route: '/login' });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /continue with google/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole('button', { name: /continue with google/i }));

    await waitFor(() => {
      expect(screen.getByRole('alert')).toHaveTextContent(/oauth popup blocked/i);
    });
  });
});
