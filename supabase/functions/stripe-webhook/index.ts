/* ─────────────────────────────────────────────────────────────────────────────
 * Edge Function: stripe-webhook
 *
 * Handles Stripe webhook events to keep subscription state in sync.
 *
 * POST /functions/v1/stripe-webhook
 * (Called by Stripe — no auth header, uses webhook signing secret)
 *
 * Events handled:
 *   • checkout.session.completed  → activate subscription
 *   • customer.subscription.updated → sync plan/status changes
 *   • customer.subscription.deleted → cancel subscription
 *   • invoice.payment_failed      → mark past_due
 * ───────────────────────────────────────────────────────────────────────────── */

import { serve } from 'https://deno.land/std@0.177.0/http/server.ts';
import { json, errorResponse, corsHeaders } from '../_shared/cors.ts';
import { getAdminClient } from '../_shared/supabase.ts';
import { getStripe } from '../_shared/stripe.ts';
import type Stripe from 'https://esm.sh/stripe@14?target=deno';

/** Map Stripe status → our subscription_status enum */
function mapStatus(stripeStatus: string): string {
  const map: Record<string, string> = {
    trialing: 'trialing',
    active: 'active',
    past_due: 'past_due',
    canceled: 'canceled',
    unpaid: 'unpaid',
    incomplete: 'unpaid',
    incomplete_expired: 'canceled',
    paused: 'active',
  };
  return map[stripeStatus] || 'active';
}

/** Map Stripe plan metadata → our plan_tier enum */
function mapPlan(metadata: Record<string, string>): string {
  return metadata?.plan || 'professional';
}

/** Update max_members based on plan */
function planMaxMembers(plan: string): number {
  switch (plan) {
    case 'starter': return 15;
    case 'professional': return 999999; // unlimited
    case 'enterprise': return 999999;
    default: return 15;
  }
}

serve(async (req) => {
  // Webhook doesn't use CORS, but OPTIONS should still work
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const stripe = getStripe();
    const admin = getAdminClient();

    // 1. Verify webhook signature
    const body = await req.text();
    const sig = req.headers.get('stripe-signature');
    const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET');

    if (!sig || !webhookSecret) {
      return errorResponse('Missing webhook signature', 400);
    }

    let event: Stripe.Event;
    try {
      event = await stripe.webhooks.constructEventAsync(body, sig, webhookSecret);
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return errorResponse('Invalid signature', 400);
    }

    console.warn(`Stripe event: ${event.type} [${event.id}]`);

    // 2. Handle events
    switch (event.type) {
      // ── Checkout completed → activate subscription ──
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session;
        const orgId = session.metadata?.org_id;

        if (orgId && session.subscription) {
          const subscription = await stripe.subscriptions.retrieve(
            session.subscription as string
          );

          const plan = mapPlan(subscription.metadata);

          await admin.from('subscriptions').upsert({
            org_id: orgId,
            stripe_customer_id: session.customer as string,
            stripe_subscription_id: subscription.id,
            status: mapStatus(subscription.status),
            plan,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            trial_end: subscription.trial_end
              ? new Date(subscription.trial_end * 1000).toISOString()
              : null,
            seats: subscription.items.data[0]?.quantity || 1,
          }, { onConflict: 'org_id' });

          // Update org plan + limits
          await admin.from('organizations').update({
            plan,
            max_members: planMaxMembers(plan),
          }).eq('id', orgId);
        }
        break;
      }

      // ── Subscription updated → sync changes ──
      case 'customer.subscription.updated': {
        const subscription = event.data.object as Stripe.Subscription;
        const orgId = subscription.metadata?.org_id;

        if (orgId) {
          const plan = mapPlan(subscription.metadata);

          await admin.from('subscriptions').update({
            status: mapStatus(subscription.status),
            plan,
            current_period_start: new Date(subscription.current_period_start * 1000).toISOString(),
            current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
            cancel_at: subscription.cancel_at
              ? new Date(subscription.cancel_at * 1000).toISOString()
              : null,
            trial_end: subscription.trial_end
              ? new Date(subscription.trial_end * 1000).toISOString()
              : null,
            seats: subscription.items.data[0]?.quantity || 1,
          }).eq('org_id', orgId);

          await admin.from('organizations').update({
            plan,
            max_members: planMaxMembers(plan),
          }).eq('id', orgId);
        }
        break;
      }

      // ── Subscription deleted → cancel ──
      case 'customer.subscription.deleted': {
        const subscription = event.data.object as Stripe.Subscription;
        const orgId = subscription.metadata?.org_id;

        if (orgId) {
          await admin.from('subscriptions').update({
            status: 'canceled',
            cancel_at: new Date().toISOString(),
          }).eq('org_id', orgId);

          // Downgrade to starter
          await admin.from('organizations').update({
            plan: 'starter',
            max_members: 15,
          }).eq('id', orgId);
        }
        break;
      }

      // ── Payment failed → past_due ──
      case 'invoice.payment_failed': {
        const invoice = event.data.object as Stripe.Invoice;
        const customerId = invoice.customer as string;

        if (customerId) {
          await admin.from('subscriptions').update({
            status: 'past_due',
          }).eq('stripe_customer_id', customerId);
        }
        break;
      }

      default:
        console.warn(`Unhandled event: ${event.type}`);
    }

    return json({ received: true });

  } catch (err) {
    console.error('stripe-webhook error:', err);
    return errorResponse('Webhook handler failed', 500);
  }
});
