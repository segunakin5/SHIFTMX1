/* ─────────────────────────────────────────────────────────────────────────────
 * Shared Supabase admin client for Edge Functions
 * Uses the service-role key for full DB access (bypasses RLS).
 * ───────────────────────────────────────────────────────────────────────────── */

import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';

let _adminClient: SupabaseClient | null = null;

/** Service-role client — use only in Edge Functions, never expose to frontend */
export function getAdminClient(): SupabaseClient {
  if (_adminClient) return _adminClient;

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
  }

  _adminClient = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  return _adminClient;
}

/** Create a Supabase client scoped to the calling user's JWT */
export function getUserClient(authHeader: string): SupabaseClient {
  const url = Deno.env.get('SUPABASE_URL')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;

  return createClient(url, anonKey, {
    global: { headers: { Authorization: authHeader } },
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

/** Extract and validate user from JWT */
export async function getUser(authHeader: string | null) {
  if (!authHeader) return null;

  const client = getUserClient(authHeader);
  const { data: { user }, error } = await client.auth.getUser();

  if (error || !user) return null;
  return user;
}
