import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from 'react';
import { supabase } from '../lib/supabase';
import type { Employee } from '../../types';

interface AuthUser {
  id: string;
  email: string;
  employee: Employee;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isManager: boolean;     // MANAGER role only
  isSupervisor: boolean;  // MANAGER or LEAD
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signInWithGoogle: () => Promise<{ error: string | null }>;
  signUp: (email: string, password: string, employeeData: Partial<Employee>) => Promise<{ error: string | null; confirmationRequired?: boolean }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Guard: when signUp is in progress, the auth listener should NOT
  // try to fetch the employee profile (it doesn't exist yet).
  const signUpInProgress = useRef(false);

  const fetchEmployeeProfile = useCallback(async (userId: string, email: string): Promise<AuthUser | null> => {
    const { data, error } = await supabase
      .from('employees')
      .select('*')
      .eq('id', userId)
      .single();

    if (error || !data) return null;

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const row = data as any;
    return {
      id: userId,
      email,
      employee: {
        id: row.id,
        name: row.name,
        role: row.role,
        group: row.group_name,
        department: row.department,
        avatar: row.avatar_url || '',
        skills: row.skills,
        status: row.employment_status,
      },
    };
  }, []);

  useEffect(() => {
    // Check for existing session on mount
    const initAuth = async () => {
      try {
        // Dev bypass — still authenticate against Supabase when a dev
        // password is supplied, so RLS policies (which require an
        // authenticated session) work against the cloud DB.
        if (import.meta.env.VITE_DEV_BYPASS_AUTH === 'true') {
          const devUserId = (import.meta.env.VITE_DEV_USER_ID as string) || 'lead-01';
          const devEmail = (import.meta.env.VITE_DEV_EMAIL as string) || `${devUserId}@shiftmx.dev`;
          const devPassword = import.meta.env.VITE_DEV_PASSWORD as string | undefined;

          // Try Supabase sign-in first when credentials are provided.
          if (devPassword) {
            try {
              const existing = await supabase.auth.getSession();
              if (!existing.data.session) {
                await supabase.auth.signInWithPassword({ email: devEmail, password: devPassword });
              }
            } catch {
              // fall through — we'll still set a local user so the UI boots
            }
          }

          // Try DB first; fall back to hardcoded mock so bypass works without a local DB
          let authUser = await fetchEmployeeProfile(devUserId, devEmail);
          if (!authUser) {
            const devUsers: Record<string, AuthUser> = {
              'mgr-01':   { id: 'mgr-01',   email: 'thompson@shiftmx.dev',  employee: { id: 'mgr-01',   name: 'THOMPSON', role: 'MANAGER',  group: 'MANAGEMENT', department: 'Radiology', avatar: '', skills: ['Management','Administration'], status: 'FT' } },
              'lead-01':  { id: 'lead-01',   email: 'estrada@shiftmx.dev',   employee: { id: 'lead-01',  name: 'ESTRADA',  role: 'LEAD',     group: 'LEAD',       department: 'Radiology', avatar: '', skills: ['Management','X-Ray'],        status: 'FT' } },
              'lead-02':  { id: 'lead-02',   email: 'sepulveda@shiftmx.dev', employee: { id: 'lead-02',  name: 'SEPULVEDA',role: 'LEAD',     group: 'LEAD',       department: 'Radiology', avatar: '', skills: ['Management','X-Ray'],        status: 'FT' } },
              'staff-01': { id: 'staff-01',  email: 'barela@shiftmx.dev',    employee: { id: 'staff-01', name: 'BARELA',   role: 'EMPLOYEE', group: 'STAFF',      department: 'Radiology', avatar: '', skills: ['X-Ray'],                     status: 'FT' } },
              'trav-01':  { id: 'trav-01',   email: 'delois@shiftmx.dev',    employee: { id: 'trav-01',  name: 'DELOIS',   role: 'TRAVELER', group: 'TRAVELER',   department: 'Radiology', avatar: '', skills: ['X-Ray'],                     status: 'CONTRACT' } },
              'pd-01':    { id: 'pd-01',     email: 'jang@shiftmx.dev',      employee: { id: 'pd-01',    name: 'JANG',     role: 'PER_DIEM', group: 'PER DIEM',   department: 'Radiology', avatar: '', skills: ['X-Ray'],                     status: 'PT' } },
            };
            authUser = devUsers[devUserId] || devUsers['mgr-01']!;
          }
          setUser(authUser);
          setIsLoading(false);
          return;
        }

        const { data: { session } } = await supabase.auth.getSession();
        if (session?.user) {
          const authUser = await fetchEmployeeProfile(session.user.id, session.user.email || '');
          setUser(authUser);
        }
      } catch {
        // Session retrieval failed — user stays logged out
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();

    // Skip auth listener when using dev bypass
    if (import.meta.env.VITE_DEV_BYPASS_AUTH === 'true') return;

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (event === 'SIGNED_IN' && session?.user) {
        // During signUp the employee record doesn't exist yet — the signUp
        // function will set the user directly after inserting the profile.
        if (signUpInProgress.current) return;

        let authUser = await fetchEmployeeProfile(session.user.id, session.user.email || '');

        // If this is an OAuth user with no employee profile yet, auto-create one
        if (!authUser && session.user.app_metadata?.provider !== 'email') {
          const meta = session.user.user_metadata || {};
          const displayName = (meta.full_name || meta.name || session.user.email?.split('@')[0] || 'User').toUpperCase();
          await supabase.from('employees').insert({
            id: session.user.id,
            auth_user_id: session.user.id,
            email: session.user.email,
            name: displayName,
            role: 'MANAGER',
            group_name: 'STAFF',
            department: 'General',
            avatar_url: meta.avatar_url || null,
            skills: [],
            employment_status: 'FT',
          });
          authUser = await fetchEmployeeProfile(session.user.id, session.user.email || '');
        }

        setUser(authUser);
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [fetchEmployeeProfile]);

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: error.message };
    // onAuthStateChange handles setting the user
    return { error: null };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
        queryParams: { access_type: 'offline', prompt: 'consent' },
      },
    });
    if (error) return { error: error.message };
    return { error: null };
  }, []);

  const signUp = useCallback(async (email: string, password: string, employeeData: Partial<Employee>) => {
    // Prevent the auth listener from racing us
    signUpInProgress.current = true;

    try {
      // Pass employee metadata through signUp options so the DB trigger
      // (handle_new_user) can create the employee profile automatically.
      // This works even when email confirmation is required on the cloud
      // project because the trigger fires on auth.users INSERT, not on
      // session creation.
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            name: employeeData.name || email.split('@')[0].toUpperCase(),
            role: employeeData.role || 'EMPLOYEE',
            group: employeeData.group || 'STAFF',
            department: employeeData.department || 'General',
          },
        },
      });
      if (error) {
        // Provide user-friendly message for rate-limiting (429)
        if (error.message.toLowerCase().includes('rate') || error.status === 429) {
          return { error: 'Too many signup attempts. Please wait a minute and try again.' };
        }
        return { error: error.message };
      }
      if (!data.user) return { error: 'Registration failed' };

      // If a session was returned (email confirmation disabled / auto-confirm),
      // hydrate the user state now. Otherwise the onAuthStateChange listener
      // will hydrate once the user confirms their email.
      if (data.session) {
        const authUser = await fetchEmployeeProfile(data.user.id, email);
        setUser(authUser);
        return { error: null, confirmationRequired: false };
      }

      // No session → email confirmation is required
      return { error: null, confirmationRequired: true };
    } finally {
      signUpInProgress.current = false;
    }
  }, [fetchEmployeeProfile]);

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setUser(null);
  }, []);

  const isManager = user?.employee.role === 'MANAGER';
  const isSupervisor = user?.employee.role === 'MANAGER' || user?.employee.role === 'LEAD';

  return (
    <AuthContext.Provider value={{ user, isLoading, isAuthenticated: !!user, isManager, isSupervisor, signIn, signInWithGoogle, signUp, signOut }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
