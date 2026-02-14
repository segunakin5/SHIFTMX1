/* ─────────────────────────────────────────────────────────────────────────────
 * Shared Stripe client for Edge Functions
 * ───────────────────────────────────────────────────────────────────────────── */

import Stripe from 'https://esm.sh/stripe@14?target=deno';

let _stripe: Stripe | null = null;

export function getStripe(): Stripe {
  if (_stripe) return _stripe;

  const key = Deno.env.get('STRIPE_SECRET_KEY');
  if (!key) throw new Error('Missing STRIPE_SECRET_KEY');

  _stripe = new Stripe(key, {
    apiVersion: '2024-12-18.acacia',
    httpClient: Stripe.createFetchHttpClient(),
  });

  return _stripe;
}

/** Plan → Stripe Price ID mapping (set in Supabase dashboard secrets) */
export function getPriceId(plan: string, annual: boolean): string {
  const suffix = annual ? '_ANNUAL' : '_MONTHLY';
  const envKey = `STRIPE_PRICE_${plan.toUpperCase()}${suffix}`;
  const priceId = Deno.env.get(envKey);
  if (!priceId) throw new Error(`Missing env var: ${envKey}`);
  return priceId;
}
