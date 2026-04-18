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
import { provisionOrg } from '../services/api';

/* ── Inline Google "G" logo (official brand colours) ── */
function GoogleLogo({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
    </svg>
  );
}

export default function SignupPage() {
  const { signUp, signInWithGoogle } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const planId = params.get('plan') || 'starter';
  const selectedTier = TIERS.find(t => t.id === planId) || TIERS[0];

  const [name, setName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmationSent, setConfirmationSent] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!agreed) { setError('Please agree to the Terms of Service.'); return; }
    setError(null);
    setSubmitting(true);

    try {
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

      // If email confirmation is required, show a confirmation message
      if (result.confirmationRequired) {
        setConfirmationSent(true);
        setSubmitting(false);
        return;
      }

      // Provision the organization (only when session is available)
      try {
        await provisionOrg(orgName || 'My Team', selectedTier.id);
      } catch (orgErr) {
        console.warn('Org provisioning deferred:', orgErr);
        // Non-fatal — org can be provisioned during onboarding
      }

      // Route based on plan
      if (selectedTier.monthlyPrice && selectedTier.monthlyPrice > 0) {
        navigate(`/checkout?plan=${selectedTier.id}`);
      } else {
        navigate('/onboarding');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An unexpected error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/shiftmx.jpeg" alt="ShiftMX" className="h-10 w-10 rounded-xl object-cover ring-2 ring-indigo-500/20 shadow-md transition-all duration-300 hover:shadow-[0_0_18px_rgba(99,102,241,0.5)] hover:ring-indigo-400/60 hover:scale-105" />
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

          {/* Email confirmation sent */}
          {confirmationSent ? (
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 text-center space-y-4">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                <i className="fa-solid fa-envelope-circle-check text-green-600 text-2xl" />
              </div>
              <h2 className="text-xl font-extrabold text-slate-900">Check your email</h2>
              <p className="text-sm text-slate-600">
                We sent a confirmation link to <span className="font-semibold text-slate-800">{email}</span>.
                Click the link to activate your account and get started.
              </p>
              <p className="text-xs text-slate-400">
                Didn&apos;t receive it? Check your spam folder or{' '}
                <button
                  type="button"
                  onClick={() => setConfirmationSent(false)}
                  className="text-indigo-600 font-semibold hover:underline"
                >
                  try again
                </button>.
              </p>
            </div>
          ) : (
          <>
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
            {/* Google OAuth */}
            <button
              type="button"
              onClick={async () => {
                setError(null);
                const result = await signInWithGoogle();
                if (result.error) setError(result.error);
              }}
              disabled={submitting}
              className="w-full py-3 bg-white text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 border border-slate-200 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
            >
              <GoogleLogo />
              Sign up with Google
            </button>

            {/* Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
              <div className="relative flex justify-center"><span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Or with email</span></div>
            </div>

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
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <i className="fa-solid fa-envelope text-slate-400 text-xs" />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="you@company.com"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label htmlFor="password" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                Password
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <i className="fa-solid fa-lock text-slate-400 text-xs" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={password}
                  onChange={e => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                  placeholder="Minimum 8 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-4 flex items-center text-slate-400 hover:text-slate-600 transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  <i className={`fa-solid ${showPassword ? 'fa-eye-slash' : 'fa-eye'} text-xs`} />
                </button>
              </div>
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
              <div className="flex items-start gap-3 p-3 bg-rose-50 border border-rose-200 rounded-xl" role="alert">
                <i className="fa-solid fa-circle-exclamation text-rose-500 mt-0.5" />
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
          </>
          )}
        </div>
      </main>
    </div>
  );
}
