import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react';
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
  signUp: (email: string, password: string, employeeData: Partial<Employee>) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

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
        // Dev bypass — skip Supabase Auth entirely
        if (import.meta.env.VITE_DEV_BYPASS_AUTH === 'true') {
          const devUserId = (import.meta.env.VITE_DEV_USER_ID as string) || 'lead-01';
          const authUser = await fetchEmployeeProfile(devUserId, `${devUserId}@shiftmx.dev`);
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
        let authUser = await fetchEmployeeProfile(session.user.id, session.user.email || '');

        // If this is an OAuth user with no employee profile yet, auto-create one
        if (!authUser && session.user.app_metadata?.provider !== 'email') {
          const meta = session.user.user_metadata || {};
          const displayName = (meta.full_name || meta.name || session.user.email?.split('@')[0] || 'User').toUpperCase();
          await supabase.from('employees').insert({
            id: session.user.id,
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
    const { data, error } = await supabase.auth.signUp({ email, password });
    if (error) return { error: error.message };
    if (!data.user) return { error: 'Registration failed' };

    // Create employee profile
    const { error: profileError } = await supabase.from('employees').insert({
      id: data.user.id,
      email,
      name: employeeData.name || email.split('@')[0].toUpperCase(),
      role: employeeData.role || 'EMPLOYEE',
      group_name: employeeData.group || 'STAFF',
      department: employeeData.department || 'General',
      avatar_url: employeeData.avatar || null,
      skills: employeeData.skills || [],
      employment_status: employeeData.status || 'FT',
    });

    if (profileError) return { error: profileError.message };
    return { error: null };
  }, []);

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
