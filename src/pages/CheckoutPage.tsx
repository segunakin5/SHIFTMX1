/* ─────────────────────────────────────────────────────────────────────────────
 * ShiftMX — Checkout / Payment Page
 *
 * Redirects to Stripe Checkout for payment.
 * Displays plan summary + team size selector, then calls the
 * `create-checkout` Edge Function which returns a Stripe session URL.
 *
 * Flow: User signs up → selects paid plan → lands here → Stripe → /onboarding
 * ───────────────────────────────────────────────────────────────────────────── */

import { useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { TIERS } from '../lib/pricing';
import { createCheckoutSession } from '../services/api';

export default function CheckoutPage() {
  const [params] = useSearchParams();
  const planId = params.get('plan') || 'professional';
  const tier = TIERS.find(t => t.id === planId) || TIERS[1];

  const [teamSize, setTeamSize] = useState(10);
  const [annual, setAnnual] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unitPrice = annual ? (tier.annualPrice ?? 0) : (tier.monthlyPrice ?? 0);
  const subtotal = unitPrice * teamSize;
  const annualTotal = annual ? subtotal * 12 : subtotal;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setProcessing(true);
    setError(null);

    try {
      const { url } = await createCheckoutSession(planId, annual, teamSize);
      // Redirect to Stripe Checkout
      window.location.href = url;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to start checkout. Please try again.');
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <i className="fa-solid fa-calendar-check text-white text-sm" />
            </div>
            <span className="text-lg font-extrabold text-slate-900 tracking-tight">
              Shift<span className="text-indigo-500">MX</span>
            </span>
          </Link>
          <div className="flex items-center gap-2 text-sm text-slate-500">
            <i className="fa-solid fa-lock text-emerald-500" />
            Secure checkout
          </div>
        </div>
      </header>

      <main className="flex-1 py-12 px-4">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl font-extrabold text-slate-900 text-center mb-2">Complete your subscription</h1>
          <p className="text-sm text-slate-500 text-center mb-10">14-day money-back guarantee · Cancel anytime</p>

          {/* Error banner */}
          {error && (
            <div className="max-w-3xl mx-auto mb-8 p-4 bg-red-50 border border-red-200 rounded-xl flex items-start gap-3">
              <i className="fa-solid fa-circle-exclamation text-red-600 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-800">Payment Error</p>
                <p className="text-xs text-red-700 mt-0.5">{error}</p>
              </div>
            </div>
          )}

          <div className="max-w-3xl mx-auto grid md:grid-cols-5 gap-8">
            {/* Payment info — 3 cols */}
            <form onSubmit={handleSubmit} className="md:col-span-3 space-y-6">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-5">Payment Details</h2>

                <div className="flex flex-col items-center text-center gap-4 py-6">
                  <div className="w-16 h-16 rounded-full bg-indigo-50 flex items-center justify-center">
                    <i className="fa-solid fa-credit-card text-indigo-600 text-xl" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-slate-900 mb-1">Secure Payment via Stripe</p>
                    <p className="text-xs text-slate-500 max-w-xs">
                      You'll be redirected to Stripe's secure checkout page to enter your payment details.
                      Your card information is never stored on our servers.
                    </p>
                  </div>
                  <div className="flex gap-2 text-slate-300">
                    <i className="fa-brands fa-cc-visa text-2xl" />
                    <i className="fa-brands fa-cc-mastercard text-2xl" />
                    <i className="fa-brands fa-cc-amex text-2xl" />
                    <i className="fa-brands fa-cc-discover text-2xl" />
                  </div>
                </div>

                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-3 text-xs text-emerald-700">
                  <i className="fa-solid fa-shield-halved text-emerald-600" />
                  <div>
                    <span className="font-semibold">14-day free trial</span> — You won't be charged until your trial ends.
                    Cancel anytime before that.
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={processing}
                className="w-full py-4 bg-indigo-600 text-white rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-indigo-500 shadow-lg shadow-indigo-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processing ? (
                  <span className="flex items-center justify-center gap-2">
                    <i className="fa-solid fa-spinner fa-spin" /> Redirecting to Stripe...
                  </span>
                ) : (
                  <>
                    <i className="fa-solid fa-lock mr-2" />
                    Continue to Payment · ${annual ? annualTotal : subtotal}/{annual ? 'year' : 'month'}
                  </>
                )}
              </button>

              <p className="text-center text-xs text-slate-400">
                <i className="fa-solid fa-shield-halved mr-1" />
                Payments secured by Stripe. We never store your card details.
              </p>
            </form>

            {/* Order summary — 2 cols */}
            <div className="md:col-span-2">
              <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm sticky top-24">
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-widest mb-5">Order Summary</h2>

                {/* Plan */}
                <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100">
                  <div>
                    <span className="text-sm font-bold text-slate-900">{tier.name}</span>
                    <p className="text-xs text-slate-500 mt-0.5">${unitPrice}/{tier.unit}</p>
                  </div>
                  <span className="px-2 py-0.5 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-full">
                    {annual ? 'Annual' : 'Monthly'}
                  </span>
                </div>

                {/* Team size */}
                <div className="mb-4 pb-4 border-b border-slate-100">
                  <label htmlFor="team" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Team Size</label>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setTeamSize(Math.max(1, teamSize - 1))}
                      className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center transition-colors"
                    >
                      <i className="fa-solid fa-minus text-xs" />
                    </button>
                    <input
                      id="team"
                      type="number"
                      min={1}
                      max={999}
                      value={teamSize}
                      onChange={e => setTeamSize(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-16 text-center py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                    />
                    <button
                      type="button"
                      onClick={() => setTeamSize(teamSize + 1)}
                      className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center transition-colors"
                    >
                      <i className="fa-solid fa-plus text-xs" />
                    </button>
                    <span className="text-xs text-slate-500">users</span>
                  </div>
                </div>

                {/* Billing toggle */}
                <div className="flex items-center justify-between mb-4 pb-4 border-b border-slate-100">
                  <span className="text-xs font-medium text-slate-600">Annual billing</span>
                  <button
                    type="button"
                    onClick={() => setAnnual(!annual)}
                    className={`relative w-10 h-5 rounded-full transition-colors ${annual ? 'bg-indigo-600' : 'bg-slate-300'}`}
                  >
                    <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${annual ? 'left-[22px]' : 'left-0.5'}`} />
                  </button>
                </div>

                {/* Line items */}
                <div className="space-y-2 mb-4 pb-4 border-b border-slate-100 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>{teamSize} users × ${unitPrice}</span>
                    <span>${subtotal}/mo</span>
                  </div>
                  {annual && (
                    <div className="flex justify-between text-emerald-600 font-medium">
                      <span>Annual discount (20%)</span>
                      <span>-${((tier.monthlyPrice ?? 0) * teamSize - subtotal) * 12}/yr</span>
                    </div>
                  )}
                </div>

                {/* Total */}
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold text-slate-900">Total</span>
                  <div className="text-right">
                    <span className="text-xl font-extrabold text-slate-900">${annual ? annualTotal : subtotal}</span>
                    <span className="text-xs text-slate-500">/{annual ? 'year' : 'month'}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
