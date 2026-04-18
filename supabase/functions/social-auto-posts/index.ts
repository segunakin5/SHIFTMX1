/* ─────────────────────────────────────────────────────────────────────────────
 * Edge Function: social-auto-posts
 *
 * Trigger the daily Social Lounge auto-post engine (birthdays, anniversaries,
 * and welcome posts for new hires). Invokes the `social_run_auto_posts()` SQL
 * function via the service-role client. Idempotent — safe to call multiple
 * times per day; the SQL function dedupes per (room × occasion × user × day).
 *
 * POST /functions/v1/social-auto-posts
 *   Headers: x-cron-secret: <SOCIAL_AUTOPOST_CRON_SECRET>
 *   Returns: { created: number }
 *
 * Scheduling:
 *   Point a daily cron (pg_cron, Vercel Cron, GitHub Actions, etc.) at this
 *   endpoint. Recommended run window: local morning (e.g. 07:00) so birthday
 *   posts land before shift huddle.
 * ───────────────────────────────────────────────────────────────────────────── */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, json, errorResponse } from '../_shared/cors.ts';
import { getAdminClient } from '../_shared/supabase.ts';

serve(async (req: Request) => {
  const cors = handleCors(req);
  if (cors) return cors;

  if (req.method !== 'POST') {
    return errorResponse('Method not allowed', 405);
  }

  // Shared-secret gate so the endpoint can't be spammed by the public
  // internet. The secret must match the SOCIAL_AUTOPOST_CRON_SECRET env var
  // set on the function. Absent secret → 401.
  const expectedSecret = Deno.env.get('SOCIAL_AUTOPOST_CRON_SECRET');
  const providedSecret = req.headers.get('x-cron-secret');
  if (!expectedSecret || providedSecret !== expectedSecret) {
    return errorResponse('Unauthorized', 401);
  }

  try {
    const admin = getAdminClient();
    const { data, error } = await admin.rpc('social_run_auto_posts');
    if (error) {
      return errorResponse(`social_run_auto_posts failed: ${error.message}`, 500);
    }
    const created = typeof data === 'number' ? data : 0;
    return json({ created });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'unknown error';
    return errorResponse(`social-auto-posts: ${message}`, 500);
  }
});
