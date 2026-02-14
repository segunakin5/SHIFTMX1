/* ─────────────────────────────────────────────────────────────────────────────
 * Edge Function: create-checkout
 *
 * Creates a Stripe Checkout Session for the authenticated user.
 * Called by the frontend CheckoutPage when a user selects a paid plan.
 *
 * POST /functions/v1/create-checkout
 * Body: { planId: 'professional' | 'enterprise', annual: boolean, seats: number }
 * Returns: { url: string }  (Stripe Checkout redirect URL)
 * ───────────────────────────────────────────────────────────────────────────── */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { handleCors, json, errorResponse } from '../_shared/cors.ts';
import { getAdminClient, getUser } from '../_shared/supabase.ts';
import { getStripe, getPriceId } from '../_shared/stripe.ts';

serve(async (req) => {
  const cors = handleCors(req);
  if (cors) return cors;

  try {
    // 1. Authenticate
    const user = await getUser(req.headers.get('Authorization'));
    if (!user) return errorResponse('Unauthorized', 401);

    // 2. Parse body
    const { planId, annual = true, seats = 1 } = await req.json();
    if (!planId || !['professional', 'enterprise'].includes(planId)) {
      return errorResponse('Invalid plan');
    }

    const stripe = getStripe();
    const admin = getAdminClient();

    // 3. Look up employee + org
    const { data: employee } = await admin
      .from('employees')
      .select('id, org_id, email')
      .eq('auth_user_id', user.id)
      .single();

    if (!employee) return errorResponse('Employee profile not found', 404);

    // 4. Find or create Stripe customer
    const { data: sub } = await admin
      .from('subscriptions')
      .select('stripe_customer_id')
      .eq('org_id', employee.org_id)
      .single();

    let customerId = sub?.stripe_customer_id;

    if (!customerId) {
      const customer = await stripe.customers.create({
        email: employee.email,
        metadata: {
          org_id: employee.org_id,
          employee_id: employee.id,
        },
      });
      customerId = customer.id;

      // Upsert subscription record with customer ID
      await admin.from('subscriptions').upsert({
        org_id: employee.org_id,
        stripe_customer_id: customerId,
        plan: planId,
        seats,
        status: 'trialing',
      });
    }

    // 5. Create Checkout Session
    const priceId = getPriceId(planId, annual);
    const appUrl = Deno.env.get('APP_URL') || 'http://localhost:5173';

    const session = await stripe.checkout.sessions.create({
      customer: customerId,
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: seats }],
      success_url: `${appUrl}/onboarding?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${appUrl}/pricing`,
      subscription_data: {
        trial_period_days: 14,
        metadata: {
          org_id: employee.org_id,
          plan: planId,
        },
      },
      metadata: {
        org_id: employee.org_id,
        plan: planId,
      },
    });

    return json({ url: session.url });

  } catch (err) {
    console.error('create-checkout error:', err);
    return errorResponse(err instanceof Error ? err.message : 'Internal error', 500);
  }
});
