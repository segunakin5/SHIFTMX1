/* ─────────────────────────────────────────────────────────────────────────────
 * ShiftMX — Login Page
 *
 * Split-panel layout: branded left panel with value prop + right login form.
 * Consistent header with Signup/Landing pages.
 * ───────────────────────────────────────────────────────────────────────────── */

import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export default function LoginPage() {
  const { signIn, signInWithGoogle, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const result = await signIn(email, password);
    if (result.error) {
      setError(result.error);
    }
    setIsSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header — matches Signup page */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/shiftmx.jpeg" alt="ShiftMX" className="h-10 w-10 rounded-xl object-cover ring-2 ring-indigo-500/20 shadow-md transition-all duration-300 hover:shadow-[0_0_18px_rgba(99,102,241,0.5)] hover:ring-indigo-400/60 hover:scale-105" />
            <span className="text-lg font-extrabold text-slate-900 tracking-tight">
              Shift<span className="text-indigo-500">MX</span>
            </span>
          </Link>
          <p className="text-sm text-slate-500">
            Don&apos;t have an account? <Link to="/signup" className="text-indigo-600 font-semibold hover:underline">Sign up free</Link>
          </p>
        </div>
      </header>

      {/* Main content — split panel on desktop */}
      <main className="flex-1 flex">
        {/* Left branded panel — hidden on mobile */}
        <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 relative overflow-hidden">
          {/* Background glow */}
          <div className="absolute inset-0">
            <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-indigo-600/20 rounded-full blur-3xl" />
            <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-violet-600/15 rounded-full blur-3xl" />
          </div>

          <div className="relative z-10 flex flex-col justify-center px-16 py-12">
            <h2 className="text-4xl font-extrabold text-white leading-tight mb-4">
              Welcome back.
            </h2>
            <p className="text-lg text-indigo-200/80 leading-relaxed mb-12 max-w-md">
              Your team is waiting. Pick up right where you left off — trades, coverage, and governance, all in one place.
            </p>

            {/* Feature highlights */}
            <div className="space-y-6">
              {[
                { icon: 'fa-bolt', label: 'Instant trade decisions', desc: 'Auto-approve compliant swaps in real time' },
                { icon: 'fa-shield-halved', label: 'Policy enforcement', desc: 'Pay-period, rest-hour & blackout rules built in' },
                { icon: 'fa-users-gear', label: 'Team self-service', desc: 'Employees trade shifts without manager bottlenecks' },
              ].map(f => (
                <div key={f.label} className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
                    <i className={`fa-solid ${f.icon} text-indigo-400`} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{f.label}</p>
                    <p className="text-xs text-slate-400 mt-0.5">{f.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Social proof */}
            <div className="mt-16 pt-8 border-t border-white/10">
              <div className="flex items-center gap-3 mb-3">
                <div className="flex -space-x-2">
                  {['SC', 'MW', 'JP', 'AK'].map((initials, i) => (
                    <div key={initials} className={`w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold text-white border-2 border-slate-900 ${['bg-indigo-600', 'bg-violet-600', 'bg-emerald-600', 'bg-amber-600'][i]}`}>
                      {initials}
                    </div>
                  ))}
                </div>
                <p className="text-xs text-slate-400">Trusted by operations teams everywhere</p>
              </div>
              <div className="flex items-center gap-1">
                {[...Array(5)].map((_, i) => (
                  <i key={i} className="fa-solid fa-star text-amber-400 text-xs" />
                ))}
                <span className="text-xs text-slate-500 ml-1">"Cut our scheduling overhead by 80%"</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right form panel */}
        <div className="flex-1 flex items-center justify-center py-12 px-4">
          <div className="w-full max-w-md">
            {/* Mobile-only brand block */}
            <div className="text-center mb-8 lg:hidden">
              <img src="/shiftmx.jpeg" alt="ShiftMX" className="w-16 h-16 rounded-2xl object-cover mx-auto mb-4 ring-2 ring-indigo-500/30 shadow-xl shadow-indigo-300/30" />
              <h1 className="text-2xl font-extrabold text-slate-900">Welcome back</h1>
              <p className="text-sm text-slate-500 mt-1">Sign in to your account</p>
            </div>

            {/* Desktop heading */}
            <div className="hidden lg:block mb-8">
              <h1 className="text-2xl font-extrabold text-slate-900">Sign in to your account</h1>
              <p className="text-sm text-slate-500 mt-1">Enter your credentials to access your workspace</p>
            </div>

            <form onSubmit={handleSubmit} className="bg-white rounded-2xl shadow-xl border border-slate-200 p-8 space-y-5">
              {/* Email */}
              <div>
                <label htmlFor="email" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">
                  Email Address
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
                <div className="flex items-center justify-between mb-2">
                  <label htmlFor="password" className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    Password
                  </label>
                  <button
                    type="button"
                    className="text-[10px] font-semibold text-indigo-600 hover:text-indigo-700 transition-colors"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <i className="fa-solid fa-lock text-slate-400 text-xs" />
                  </div>
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    className="w-full pl-10 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all"
                    placeholder="••••••••"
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
                disabled={isSubmitting || isLoading}
                className="w-full py-3 bg-indigo-600 text-white rounded-xl text-sm font-bold uppercase tracking-widest hover:bg-indigo-500 shadow-lg shadow-indigo-200 transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
              >
                {isSubmitting ? (
                  <>
                    <i className="fa-solid fa-spinner fa-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign In'
                )}
              </button>

              {/* Divider */}
              <div className="relative">
                <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-slate-200" /></div>
                <div className="relative flex justify-center"><span className="bg-white px-3 text-[10px] font-bold text-slate-400 uppercase tracking-widest">Or continue with</span></div>
              </div>

              {/* Google Sign-In */}
              <button
                type="button"
                onClick={async () => {
                  setError(null);
                  const result = await signInWithGoogle();
                  if (result.error) setError(result.error);
                }}
                disabled={isSubmitting || isLoading}
                className="w-full py-3 bg-white text-slate-700 rounded-xl text-sm font-semibold hover:bg-slate-50 border border-slate-200 transition-all flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
                  <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                  <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                  <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                </svg>
                Continue with Google
              </button>

              {/* Signup CTA */}
              <p className="text-center text-sm text-slate-500">
                Don&apos;t have an account?{' '}
                <Link to="/signup" className="text-indigo-600 font-semibold hover:underline">Sign up free</Link>
              </p>
            </form>

            {/* Security badge */}
            <p className="text-center text-xs text-slate-400 mt-6">
              <i className="fa-solid fa-lock mr-1" />
              256-bit encryption · SOC 2 aligned · GDPR ready
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
