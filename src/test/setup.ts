import '@testing-library/jest-dom/vitest';

// Mock Supabase env vars so any future test that transitively imports
// src/lib/supabase.ts doesn't crash during module evaluation.
(globalThis as Record<string, unknown>).__VITE_TEST_ENV__ = true;
Object.defineProperty(import.meta, 'env', {
  value: {
    ...import.meta.env,
    VITE_SUPABASE_URL: 'http://localhost:54321',
    VITE_SUPABASE_ANON_KEY: 'test-anon-key',
    VITE_DEV_BYPASS_AUTH: 'true',
    VITE_DEV_USER_ID: 'lead-01',
  },
});

// Global test setup
