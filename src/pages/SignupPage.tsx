/* ─────────────────────────────────────────────────────────────────────────────
 * ShiftMX — Signup / Registration Page
 *
 * Reads ?plan= query param to pre-select a tier. After successful signup:
 *   • Free plan  → /onboarding
 *   • Paid plan  → /checkout?plan=<id>
 *   • Enterprise → /onboarding (sales-assisted)
 * ───────────────────────────────────────────────────────────────────────────── */

import { useState, type FormEvent } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { TIERS } from '../lib/pricing';

export default function SignupPage() {
  const { signUp } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const planId = params.get('plan') || 'starter';
  const selectedTier = TIERS.find(t => t.id === planId) || TIERS[0];

  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!agreed) { setError('Please agree to the Terms of Service.'); return; }
    setError(null);
    setSubmitting(true);

    const result = await signUp(email, password, {
      name: name.toUpperCase(),
      role: 'MANAGER',
      group: 'STAFF',
      department: orgName || 'General',
    });

    if (result.error) {
      setError(result.error);
      setSubmitting(false);
      return;
    }

    // Route based on plan
    if (selectedTier.monthlyPrice && selectedTier.monthlyPrice > 0) {
      navigate(`/checkout?plan=${selectedTier.id}`);
    } else {
      navigate('/onboarding');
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
          <p className="text-sm text-slate-500">
            Already have an account? <Link to="/login" className="text-indigo-600 font-semibold hover:underline">Sign in</Link>
          </p>
        </div>
      </header>

      {/* Form */}
      <main className="flex-1 flex items-center justify-center py-12 px-4">
        <div className="w-full max-w-md">
          {/* Plan badge */}
          <div className="text-center mb-8">
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-sm font-semibold text-indigo-700 mb-4">
              <i className="fa-solid fa-check-circle" />
              {selectedTier.name} Plan {selectedTier.monthlyPrice === 0 ? '— Free' : selectedTier.monthlyPrice !== null ? `— $${selectedTier.monthlyPrice}/user/mo` : '— Custom'}
            </span>
            <h1 className="text-2xl font-extrabold text-slate-900">Create your account</h1>
            <p className="text-sm text-slate-500 mt-1">Get started in under 2 minutes. No credit card required.</p>
          </div>

          <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-5">
            {/* Full name */}
            <div>
              <label htmlFor="name" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Full Name
              </label>
              <input
                id="name"
                type="text"
                required
                value={name}
                onChange={e => setName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="Jane Smith"
              />
            </div>

            {/* Organization name */}
            <div>
              <label htmlFor="org" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Organization / Team Name
              </label>
              <input
                id="org"
                type="text"
                value={orgName}
                onChange={e => setOrgName(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="Acme Operations"
              />
            </div>

            {/* Email */}
            <div>
              <label htmlFor="email" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Work Email
              </label>
              <input
                id="email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={e => setEmail(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="you@company.com"
              />
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                placeholder="Minimum 8 characters"
              />
            </div>

            {/* Terms */}
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={agreed}
                onChange={e => setAgreed(e.target.checked)}
                className="mt-1 w-4 h-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-xs text-slate-500 leading-relaxed">
                I agree to the <a href="#" className="text-indigo-600 hover:underline">Terms of Service</a> and <a href="#" className="text-indigo-600 hover:underline">Privacy Policy</a>
              </span>
            </label>

            {/* Error */}
            {error && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl" role="alert">
                <p className="text-xs font-bold text-rose-600">{error}</p>
              </div>
            )}

            {/* Submit */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-indigo-500 shadow-lg shadow-indigo-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <span className="flex items-center justify-center gap-2">
                  <i className="fa-solid fa-spinner fa-spin" /> Creating account...
                </span>
              ) : (
                'Create Account'
              )}
            </button>
          </form>

          {/* Social proof */}
          <p className="text-center text-xs text-slate-400 mt-6">
            <i className="fa-solid fa-lock mr-1" />
            256-bit encryption · SOC 2 aligned · GDPR ready
          </p>
        </div>
      </main>
    </div>
  );
}
