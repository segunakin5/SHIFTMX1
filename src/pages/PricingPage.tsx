/* ─────────────────────────────────────────────────────────────────────────────
 * ShiftMX — Standalone Pricing Page with Full Feature Comparison
 * ───────────────────────────────────────────────────────────────────────────── */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TIERS, COMPARISON } from '../lib/pricing';

/* ═══════════════ Header ═══════════════ */

function Header() {
  return (
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center">
            <i className="fa-solid fa-calendar-check text-white text-sm" />
          </div>
          <span className="text-lg font-extrabold text-slate-900 tracking-tight">
            Shift<span className="text-indigo-500">MX</span>
          </span>
        </Link>
        <div className="flex items-center gap-4">
          <Link to="/login" className="text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors">Sign In</Link>
          <Link to="/signup" className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-500 transition-colors">Start Free</Link>
        </div>
      </div>
    </header>
  );
}

/* ═══════════════ Page ═══════════════ */

export default function PricingPage() {
  const [annual, setAnnual] = useState(true);

  return (
    <div className="min-h-screen bg-slate-50">
      <Header />

      {/* Hero */}
      <section className="py-16 md:py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-3xl md:text-5xl font-extrabold text-slate-900 mb-4">
            Plans that scale with your team
          </h1>
          <p className="text-lg text-slate-500 max-w-2xl mx-auto mb-10">
            Start free, upgrade when you&apos;re ready. No hidden fees, no lock-in.
          </p>

          {/* Billing toggle */}
          <div className="flex items-center justify-center gap-3">
            <span className={`text-sm font-medium ${!annual ? 'text-slate-900' : 'text-slate-400'}`}>Monthly</span>
            <button
              onClick={() => setAnnual(!annual)}
              className={`relative w-12 h-6 rounded-full transition-colors ${annual ? 'bg-indigo-600' : 'bg-slate-300'}`}
              aria-label="Toggle annual billing"
            >
              <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${annual ? 'left-[26px]' : 'left-0.5'}`} />
            </button>
            <span className={`text-sm font-medium ${annual ? 'text-slate-900' : 'text-slate-400'}`}>Annual</span>
            {annual && <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">Save 20%</span>}
          </div>
        </div>
      </section>

      {/* Tier Cards */}
      <section className="-mt-4 pb-20">
        <div className="max-w-5xl mx-auto px-4 grid md:grid-cols-3 gap-8">
          {TIERS.map(tier => (
            <div
              key={tier.id}
              className={`relative rounded-2xl p-8 flex flex-col bg-white transition-all ${
                tier.highlighted
                  ? 'ring-2 ring-indigo-600 shadow-xl shadow-indigo-100 scale-[1.02]'
                  : 'border border-slate-200 hover:shadow-lg'
              }`}
            >
              {tier.badge && (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-indigo-600 text-white text-xs font-bold rounded-full shadow-lg">
                  {tier.badge}
                </span>
              )}

              <h3 className="text-xl font-bold text-slate-900">{tier.name}</h3>
              <p className="text-sm text-slate-500 mt-1 mb-6">{tier.tagline}</p>

              <div className="mb-6">
                {tier.monthlyPrice !== null ? (
                  <>
                    <span className="text-4xl font-extrabold text-slate-900">
                      ${annual ? tier.annualPrice : tier.monthlyPrice}
                    </span>
                    {tier.monthlyPrice > 0 && <span className="text-slate-500 text-sm ml-1">/ {tier.unit}</span>}
                    {annual && tier.monthlyPrice > 0 && (
                      <p className="text-xs text-emerald-600 font-medium mt-1">Billed ${(tier.annualPrice ?? 0) * 12}/user/year</p>
                    )}
                    {tier.monthlyPrice === 0 && <p className="text-sm text-slate-500 mt-1">{tier.unit}</p>}
                  </>
                ) : (
                  <span className="text-4xl font-extrabold text-slate-900">Custom</span>
                )}
              </div>

              <Link
                to={tier.ctaLink}
                className={`block text-center py-3 rounded-xl font-semibold text-sm transition-all mb-8 ${
                  tier.highlighted
                    ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-lg shadow-indigo-600/25'
                    : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                }`}
              >
                {tier.cta}
              </Link>

              <ul className="space-y-3 flex-1">
                {tier.features.map(f => (
                  <li key={f} className="flex items-start gap-3 text-sm text-slate-600">
                    <i className="fa-solid fa-check text-indigo-600 mt-0.5 text-xs" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* Full Comparison */}
      <section className="pb-24 md:pb-32">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl md:text-3xl font-extrabold text-slate-900 text-center mb-12">
            Full feature comparison
          </h2>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
            {/* Header row */}
            <div className="grid grid-cols-4 bg-slate-50 border-b border-slate-200 sticky top-0 z-10">
              <div className="p-4 text-sm font-semibold text-slate-500">Feature</div>
              {TIERS.map(t => (
                <div key={t.id} className="p-4 text-center">
                  <span className={`text-sm font-bold ${t.highlighted ? 'text-indigo-600' : 'text-slate-900'}`}>{t.name}</span>
                </div>
              ))}
            </div>

            {/* Categories */}
            {COMPARISON.map(cat => (
              <div key={cat.name}>
                <div className="px-4 py-3 bg-slate-50/50 border-b border-t border-slate-200">
                  <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{cat.name}</span>
                </div>
                {cat.features.map((feat, fi) => (
                  <div key={feat.name} className={`grid grid-cols-4 ${fi < cat.features.length - 1 ? 'border-b border-slate-100' : ''}`}>
                    <div className="p-4 text-sm text-slate-700">{feat.name}</div>
                    {(['starter', 'professional', 'enterprise'] as const).map(planKey => {
                      const val = feat[planKey];
                      return (
                        <div key={planKey} className="p-4 flex items-center justify-center">
                          {typeof val === 'string' ? (
                            <span className="text-sm text-slate-700 font-medium">{val}</span>
                          ) : val ? (
                            <i className="fa-solid fa-check text-indigo-600" />
                          ) : (
                            <i className="fa-solid fa-minus text-slate-300" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-16 bg-gradient-to-br from-indigo-600 to-violet-700">
        <div className="max-w-3xl mx-auto px-4 text-center">
          <h2 className="text-2xl md:text-3xl font-extrabold text-white mb-4">Still have questions?</h2>
          <p className="text-indigo-200 mb-8">Our team is here to help you find the perfect plan for your organization.</p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/signup" className="px-6 py-3 bg-white text-indigo-700 font-bold rounded-xl hover:bg-indigo-50 transition-all shadow-lg">
              Start Free Today
            </Link>
            <a href="mailto:sales@shiftmx.com" className="px-6 py-3 border border-white/30 text-white font-semibold rounded-xl hover:bg-white/10 transition-all">
              Contact Sales
            </a>
          </div>
        </div>
      </section>

      {/* Simple footer */}
      <footer className="bg-slate-950 py-8">
        <div className="max-w-7xl mx-auto px-4 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">&copy; {new Date().getFullYear()} ShiftMX. All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/" className="text-xs text-slate-500 hover:text-white transition-colors">Home</Link>
            <a href="#" className="text-xs text-slate-500 hover:text-white transition-colors">Privacy</a>
            <a href="#" className="text-xs text-slate-500 hover:text-white transition-colors">Terms</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
