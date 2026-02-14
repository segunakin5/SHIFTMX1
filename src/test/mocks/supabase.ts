/**
 * Supabase Client Mock — shared across all test files.
 *
 * Provides a fully chainable mock of the Supabase client that can be
 * configured per-test to return specific data or errors.
 */
import { vi, type Mock } from 'vitest';

/* ── Chainable query builder mock ───────────────────────────────────────── */

export interface MockQueryBuilder {
  select: Mock;
  insert: Mock;
  update: Mock;
  upsert: Mock;
  delete: Mock;
  eq: Mock;
  gte: Mock;
  lte: Mock;
  order: Mock;
  single: Mock;
  // Terminal — resolves to { data, error }
  then: never; // not used; we mock return values
}

/** Create a fresh chainable query builder that resolves to { data, error } */
export function createMockQueryBuilder(resolvedData: unknown = [], resolvedError: null | { message: string } = null) {
  const result = { data: resolvedData, error: resolvedError };
  const builder: Record<string, Mock> = {};

  // Every method returns the builder itself (chainable), except `single`
  // which still returns the builder (Supabase resolves via await / .then).
  const chainable = ['select', 'insert', 'update', 'upsert', 'delete', 'eq', 'gte', 'lte', 'order', 'single'];
  for (const method of chainable) {
    builder[method] = vi.fn().mockReturnValue(builder);
  }

  // Make the builder thenable so `await supabase.from(...).select(...)` works
  builder.then = vi.fn((resolve: (v: unknown) => void) => resolve(result)) as unknown as Mock;

  return builder;
}

/* ── Mock Supabase client ────────────────────────────────────────────── */

let _currentBuilder: ReturnType<typeof createMockQueryBuilder> | null = null;

export const mockSupabase = {
  from: vi.fn((_table: string) => {
    if (!_currentBuilder) _currentBuilder = createMockQueryBuilder();
    return _currentBuilder;
  }),
  functions: {
    invoke: vi.fn().mockResolvedValue({ data: {}, error: null }),
  },
  auth: {
    getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    getUser: vi.fn().mockResolvedValue({ data: { user: null }, error: null }),
    signInWithPassword: vi.fn().mockResolvedValue({ data: { user: { id: 'test-user' } }, error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { user: { id: 'test-user' } }, error: null }),
    signInWithOAuth: vi.fn().mockResolvedValue({ data: {}, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe: vi.fn() } } }),
  },
};

/**
 * Configure what the next `supabase.from(table)` chain will resolve to.
 * Call this *before* the function under test.
 */
export function mockSupabaseResponse(data: unknown, error: null | { message: string } = null) {
  _currentBuilder = createMockQueryBuilder(data, error);
  return _currentBuilder;
}

/**
 * Configure what a Supabase Edge Function invocation will resolve to.
 */
export function mockFunctionInvoke(data: unknown, error: null | { message: string } = null) {
  mockSupabase.functions.invoke.mockResolvedValueOnce({ data, error });
}

/** Reset all mocks between tests */
export function resetSupabaseMocks() {
  _currentBuilder = null;
  mockSupabase.from.mockClear();
  mockSupabase.functions.invoke.mockClear();
  Object.values(mockSupabase.auth).forEach(fn => {
    if (typeof fn === 'function' && 'mockClear' in fn) (fn as Mock).mockClear();
  });
}

/* ── Module mock registration ────────────────────────────────────────── */

// This is imported by setup.ts or individual test files via:
//   vi.mock('../lib/supabase', () => ({ supabase: mockSupabase }))
export default mockSupabase;
