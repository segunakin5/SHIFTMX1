import '@testing-library/jest-dom/vitest';
import { vi } from 'vitest';

// Mock Supabase env vars so any future test that transitively imports
// src/lib/supabase.ts doesn't crash during module evaluation.
(globalThis as Record<string, unknown>).__VITE_TEST_ENV__ = true;
vi.stubEnv('VITE_SUPABASE_URL', 'http://localhost:54321');
vi.stubEnv('VITE_SUPABASE_ANON_KEY', 'test-anon-key');
vi.stubEnv('VITE_DEV_BYPASS_AUTH', 'true');
vi.stubEnv('VITE_DEV_USER_ID', 'lead-01');

// Global test setup
