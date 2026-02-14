/* ─────────────────────────────────────────────────────────────────────────────
 * Edge Function: billing-portal
 *
 * Creates a Stripe Billing Portal session for the current org.
 * Allows users to manage subscriptions, update payment, cancel, etc.
 *
 * POST /functions/v1/billing-portal
 * Returns: { url: string }
 * ───────────────────────────────────────────────────────────────────────────── */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, json, errorResponse } from '../_shared/cors.ts';
import { getAdminClient, getUser } from '../_shared/supabase.ts';
import { getStripe } from '../_shared/stripe.ts';

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    const user = await getUser(req.headers.get('Authorization'));
    if (!user) return errorResponse('Unauthorized', 401);

    const admin = getAdminClient();

    // Get employee + org
    const { data: employee } = await admin
      .from('employees')
      .select('org_id')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee) return errorResponse('Employee not found', 404);

    // Get Stripe customer ID
    const { data: sub } = await admin
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('org_id', employee.org_id)
      .single();

    if (!sub?.stripe_customer_id) {
      return errorResponse('No billing account found. Subscribe to a plan first.', 404);
    }

    const stripe = getStripe();
    const appUrl = Deno.env.get('APP_URL') || 'http://localhost:5173';

    const session = await stripe.billingPortal.sessions.create({
      customer: sub.stripe_customer_id,
      return_url: `${appUrl}/settings`,
    });

    return json({ url: session.url });

  } catch (err) {
    console.error('billing-portal error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Internal error', 500);
  }
});
