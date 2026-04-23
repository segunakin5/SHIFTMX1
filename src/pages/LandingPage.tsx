/* ─────────────────────────────────────────────────────────────────────────────
 * ShiftMX — High-Converting Landing Page (2026)
 *
 * Sections: Navbar · Hero · Stats · Features · How It Works · Pricing ·
 *           Testimonials · FAQ · CTA Banner · Footer
 * ───────────────────────────────────────────────────────────────────────────── */

import { useState, useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { TIERS } from '../lib/pricing';

/* ═══════════════ Hooks & Utilities ═══════════════ */

function useInView(threshold = 0.12) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);

  return { ref, visible };
}

function Reveal({ children, delay = 0, className = '' }: { children: ReactNode; delay?: number; className?: string }) {
  const { ref, visible } = useInView();
  return (
    <div
      ref={ref}
      className={`transition-all duration-700 ease-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}

/* ═══════════════ Data ═══════════════ */

const FEATURES = [
  { icon: 'fa-table-cells', title: 'Institution-Wide Schedule Grid', desc: 'Every department, every site, every role — in one live view. Multi-dept aware, filterable by week or month, with real-time availability and status badges.' },
  { icon: 'fa-arrow-right-arrow-left', title: 'Policy-Vetted Self-Service Exchange', desc: 'Staff propose trades; the engine checks each one against your institution\'s ruleset; compliant swaps auto-approve — no emails, no phone calls, no bottleneck at the manager\'s desk.' },
  { icon: 'fa-gears', title: 'Institution-Grade Governance Engine', desc: 'Pay-period boundaries, rest-hour minimums, blackout dates, trade caps, approval automation, and a full audit trail — your institution\'s rules, enforced automatically.' },
  { icon: 'fa-umbrella-beach', title: 'Absence & Leave Management', desc: 'PTO, FMLA, sick, bereavement, and discretionary leave with configurable approval chains and live coverage-gap analysis.' },
  { icon: 'fa-bell', title: 'Real-Time Operational Telemetry', desc: 'Instant signal on trades, claims, approvals, auto-dispositions, and schedule changes — surfaced to the right person at the right moment.' },
  { icon: 'fa-chart-line', title: 'Command Dashboard for Administrators', desc: 'Workforce analytics, coverage-gap detection, override audit trail, and policy-compliance metrics — the operational pulse of your institution at a glance.' },
];

const OPS_SURFACE = [
  { icon: 'fa-screwdriver-wrench', title: 'Equipment & Assets', desc: 'Track assignment, rotation, and stock alerts alongside the schedule that consumes them.' },
  { icon: 'fa-bullhorn', title: 'Bulletin & Meetings', desc: 'Institution-wide announcements and meeting coordination that live next to the shift they affect.' },
  { icon: 'fa-clock', title: 'Time Log & Breaks', desc: 'Actuals captured inline — so coverage, compliance, and payroll read from the same source of truth.' },
  { icon: 'fa-building-columns', title: 'Departments & Sites', desc: 'Multi-department, multi-site scoping is built in — not an add-on. Scope access, policies, and views by org structure.' },
];

const STEPS = [
  { n: '01', icon: 'fa-cloud-arrow-up', title: 'Import Your Institution\'s Schedule', desc: 'Bring your existing schedule in via CSV from Kronos, UKG, QGenda, AMiON, or any system — auto-mapped and validated on the way in.' },
  { n: '02', icon: 'fa-gears', title: 'Codify Your Institution\'s Rules', desc: 'Set trade policies, pay periods, rest hours, blackout dates, and approval mode — manual, hybrid, or fully automated. Once, not every week.' },
  { n: '03', icon: 'fa-wand-magic-sparkles', title: 'Your Institution Runs Itself', desc: 'Staff self-coordinate; compliant requests auto-approve; edge cases surface for administrator review. The engine handles the rest.' },
];

// NOTE: Placeholder quotes — replace with real institutional customer quotes before launch.
const TESTIMONIALS = [
  { quote: 'ShiftMX gave our nursing leadership hours back every week. The governance engine encodes our pay-period and rest-hour rules exactly — trades that used to require three approvals now auto-clear overnight.', name: 'Dr. Sarah Chen', role: 'Chief Nursing Officer', company: 'Regional Health System (Placeholder)', initials: 'SC', color: 'bg-indigo-600' },
  { quote: 'Coordinating coverage across thirty-two schools used to mean a spreadsheet per principal. ShiftMX unified it — one grid, our district\'s policies, real audit trail. It\'s operational infrastructure now.', name: 'Marcus Williams', role: 'Director of Operations', company: 'Metro Unified School District (Placeholder)', initials: 'MW', color: 'bg-violet-600' },
  { quote: 'We run eleven sites on one platform. Schedule, trades, leave, equipment, bulletins — all in one place, all audited, all scoped to the right department. That\'s the backbone we were missing.', name: 'Jennifer Park', role: 'VP of Workforce Operations', company: 'Multi-Site Operator (Placeholder)', initials: 'JP', color: 'bg-emerald-600' },
];

const FAQS = [
  { q: 'What kinds of institutions does ShiftMX serve?', a: 'Healthcare systems, school districts, higher-education departments, multi-site operators, and public-sector teams. One platform, configured to your institution\'s policies — healthcare is our primary deployment vertical today, and education and multi-site enterprises run on the same core without forks.' },
  { q: 'Is ShiftMX built for a specific industry?', a: 'No. The core is industry-agnostic by design — that is the distinguishing architectural choice. The same governance engine, schedule grid, and self-service workflows run for a hospital unit, a school district, and a multi-site enterprise. You configure policies; you don\'t fork the product.' },
  { q: 'How does the free plan work?', a: 'The Starter plan is free forever with no credit card required. It supports up to 15 team members and 1 department — useful for a pilot department before institution-wide rollout.' },
  { q: 'Can I import my existing schedule?', a: 'Yes. ShiftMX supports CSV imports from Kronos, UKG, QGenda, AMiON, API Healthcare, and any spreadsheet. The auto-mapping engine recognizes common column names and validates rows on import.' },
  { q: 'How does AI-vetted trade analysis work?', a: 'When staff request a trade, the engine evaluates it against your institution\'s coverage levels, skill requirements, overtime rules, rest-hour minimums, and pay-period boundaries — then either auto-approves, surfaces for review, or denies with reason. Administrators keep override authority; the audit trail captures every decision.' },
  { q: 'Is institutional data secure?', a: 'ShiftMX is built for institutional requirements: row-level data isolation per organization, encryption at rest and in transit, a full override and change audit trail, and SOC 2-aligned operational practices. Your data stays scoped to your institution\'s boundary.' },
  { q: 'Can I change my plan later?', a: 'Yes — upgrade from Starter to Professional anytime, or contact us for Enterprise terms (SSO/SAML, custom SLA, on-premise options). Downgrades are supported at the end of a billing cycle. No lock-in.' },
];

/* ═══════════════ Navbar ═══════════════ */

function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const h = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', h, { passive: true });
    return () => window.removeEventListener('scroll', h);
  }, []);

  const linkCls = scrolled
    ? 'text-slate-600 hover:text-slate-900'
    : 'text-white/70 hover:text-white';

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/80 backdrop-blur-xl shadow-sm border-b border-slate-200/60' : ''}`}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2.5">
            <img src="/shiftmx.jpeg" alt="ShiftMX" className="h-10 w-10 rounded-xl object-cover ring-2 ring-white/30 shadow-lg transition-all duration-300 hover:shadow-[0_0_18px_rgba(99,102,241,0.5)] hover:ring-indigo-400/60 hover:scale-105" />
            <span className={`text-lg font-extrabold tracking-tight ${scrolled ? 'text-slate-900' : 'text-white'}`}>
              Shift<span className="text-indigo-500">MX</span>
            </span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-8">
            {['Features', 'How It Works', 'Pricing', 'FAQ'].map(s => (
              <a key={s} href={`#${s.toLowerCase().replace(/ /g, '-')}`} className={`text-sm font-medium transition-colors ${linkCls}`}>{s}</a>
            ))}
          </div>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-4">
            <Link to="/login" className={`text-sm font-medium transition-colors ${linkCls}`}>Sign In</Link>
            <Link to="/signup" className="px-4 py-2 bg-indigo-600 text-white text-sm font-semibold rounded-lg hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-600/25">
              Start Free
            </Link>
          </div>

          {/* Hamburger */}
          <button onClick={() => setMobileOpen(!mobileOpen)} className="md:hidden p-2" aria-label="Toggle menu">
            <i className={`fa-solid ${mobileOpen ? 'fa-xmark' : 'fa-bars'} text-lg ${scrolled ? 'text-slate-900' : 'text-white'}`} />
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-white shadow-xl border-t border-slate-100 animate-in slide-in-from-top-2 duration-200">
          <div className="px-6 py-6 space-y-4">
            {['Features', 'How It Works', 'Pricing', 'FAQ'].map(s => (
              <a key={s} href={`#${s.toLowerCase().replace(/ /g, '-')}`} onClick={() => setMobileOpen(false)} className="block text-slate-700 font-medium hover:text-indigo-600">{s}</a>
            ))}
            <hr className="border-slate-200" />
            <Link to="/login" className="block text-slate-700 font-medium">Sign In</Link>
            <Link to="/signup" className="block text-center px-4 py-3 bg-indigo-600 text-white font-semibold rounded-lg">Start Free</Link>
          </div>
        </div>
      )}
    </nav>
  );
}

/* ═══════════════ Hero ═══════════════ */

function AppMockup() {
  const days = ['Mon 19', 'Tue 20', 'Wed 21', 'Thu 22', 'Fri 23', 'Sat 24', 'Sun 25'];
  const rows = [
    { name: 'A. Johnson', shifts: ['7A-3P', '7A-3P', 'OFF', '7A-3P', '7A-3P', 'OFF', 'OFF'], bg: 'bg-indigo-500/20', text: 'text-indigo-300', border: 'border-indigo-500/30' },
    { name: 'M. Chen', shifts: ['3P-11P', 'OFF', '3P-11P', '3P-11P', 'OFF', '3P-11P', '3P-11P'], bg: 'bg-emerald-500/20', text: 'text-emerald-300', border: 'border-emerald-500/30' },
    { name: 'R. Patel', shifts: ['OFF', '11P-7A', '11P-7A', 'OFF', '11P-7A', '11P-7A', 'OFF'], bg: 'bg-amber-500/20', text: 'text-amber-300', border: 'border-amber-500/30' },
    { name: 'S. Williams', shifts: ['7A-3P', '7A-3P', '7A-3P', 'OFF', 'OFF', '7A-3P', '7A-3P'], bg: 'bg-sky-500/20', text: 'text-sky-300', border: 'border-sky-500/30' },
  ];

  return (
    <div className="relative mx-auto max-w-4xl mt-12 hidden sm:block">
      <div className="absolute -inset-4 bg-gradient-to-r from-indigo-500/20 via-violet-500/20 to-purple-500/20 rounded-3xl blur-2xl opacity-60" />
      <div className="relative rounded-2xl border border-white/10 bg-slate-900/80 backdrop-blur-xl shadow-2xl overflow-hidden">
        {/* Title bar */}
        <div className="px-6 py-3 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex gap-1.5">
              <span className="w-3 h-3 rounded-full bg-rose-500" />
              <span className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="w-3 h-3 rounded-full bg-emerald-500" />
            </div>
            <span className="text-sm font-semibold text-white/50">ShiftMX — Schedule View</span>
          </div>
          <div className="flex items-center gap-2 text-white/40 text-xs">
            <i className="fa-regular fa-calendar" /> May 2026
          </div>
        </div>
        {/* Grid */}
        <div className="p-4 md:p-6">
          <div className="grid grid-cols-8 gap-2 mb-3">
            <div className="text-[11px] font-semibold text-white/30">Team</div>
            {days.map(d => <div key={d} className="text-[11px] font-medium text-white/30 text-center">{d}</div>)}
          </div>
          {rows.map(r => (
            <div key={r.name} className="grid grid-cols-8 gap-2 mb-2">
              <div className="text-xs text-white/70 font-medium flex items-center truncate">{r.name}</div>
              {r.shifts.map((s, i) => (
                <div key={i} className={`text-[10px] text-center py-2 rounded-lg ${s === 'OFF' ? 'bg-white/5 text-white/20' : `${r.bg} ${r.text} font-semibold border ${r.border}`}`}>
                  {s}
                </div>
              ))}
            </div>
          ))}
          {/* Trade notification */}
          <div className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 flex flex-wrap items-center gap-3">
            <i className="fa-solid fa-arrow-right-arrow-left text-amber-400 text-sm" />
            <span className="text-xs text-amber-300 flex-1 min-w-0">
              <strong>Trade Request:</strong> M. Chen wants to swap Wed 3P-11P with A. Johnson&apos;s Thu 7A-3P
            </span>
            <div className="flex gap-2">
              <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 rounded text-[10px] font-bold cursor-default">Approve</span>
              <span className="px-2.5 py-1 bg-white/5 text-white/40 rounded text-[10px] font-bold cursor-default">Deny</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center overflow-hidden bg-slate-950 pt-20 pb-32">
      {/* Background effects */}
      <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
        <div className="absolute top-1/4 left-[15%] w-[500px] h-[500px] bg-indigo-600/20 rounded-full blur-[128px] animate-pulse-glow" />
        <div className="absolute bottom-1/4 right-[15%] w-[400px] h-[400px] bg-violet-600/15 rounded-full blur-[128px] animate-pulse-glow" style={{ animationDelay: '2.5s' }} />
        <div className="absolute inset-0 landing-grid" />
      </div>

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 mb-8">
          <span className="text-sm text-indigo-300 font-medium">Industry-agnostic core · Institution-grade governance · Real-time coordination</span>
        </div>

        {/* Headline */}
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-white tracking-tight leading-[1.1] mb-6">
          The operational infrastructure
          <br />
          <span className="bg-gradient-to-r from-indigo-400 via-violet-400 to-purple-400 bg-clip-text text-transparent">
            institutions run their workforce on.
          </span>
        </h1>

        {/* Subheadline */}
        <p className="text-lg md:text-xl text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
          From hospital floors to campus departments, ShiftMX is the
          industry-agnostic backbone for workforce logistics.
          <br className="hidden md:block" />
          <span className="text-white font-semibold">Your institution&rsquo;s rules, enforced automatically.</span>
        </p>

        {/* CTAs */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-4">
          <Link
            to="/signup"
            className="w-full sm:w-auto px-8 py-4 bg-indigo-600 text-white font-semibold rounded-xl hover:bg-indigo-500 transition-all shadow-lg shadow-indigo-600/30 text-base"
          >
            Start Free <i className="fa-solid fa-arrow-right ml-2" />
          </Link>
          <Link
            to="/dashboard"
            className="w-full sm:w-auto px-8 py-4 bg-white/10 text-white font-semibold rounded-xl hover:bg-white/20 transition-all text-base backdrop-blur-sm border border-white/20"
          >
            <i className="fa-solid fa-play mr-2" /> View Live Demo
          </Link>
          <a
            href="#how-it-works"
            className="w-full sm:w-auto px-8 py-4 border border-white/20 text-white font-semibold rounded-xl hover:bg-white/5 transition-all text-base backdrop-blur-sm"
          >
            See How It Works
          </a>
        </div>
        <p className="text-xs text-slate-500 mb-8">Built for institutions · Deployable in an afternoon · Free plan available</p>

        {/* App preview mockup */}
        <AppMockup />
      </div>
    </section>
  );
}

/* ═══════════════ Stats Bar ═══════════════ */

function StatsBar() {
  return (
    <section className="relative z-20 -mt-16">
      <div className="max-w-5xl mx-auto px-4">
        <Reveal>
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200/80 p-6 md:p-8 grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-8">
            {[
              { value: 'Multi-Dept', label: 'Built-in, Not Bolted On', icon: 'fa-building-columns' },
              { value: '10 hrs', label: 'Admin Time Returned / Week', icon: 'fa-clock' },
              { value: '1 Layer', label: 'Schedule · Trades · RTO · Ops', icon: 'fa-layer-group' },
              { value: '< 2 min', label: 'From CSV Import to Live Grid', icon: 'fa-bolt' },
            ].map(s => (
              <div key={s.label} className="text-center">
                <i className={`fa-solid ${s.icon} text-indigo-600 text-lg mb-2`} />
                <div className="text-2xl md:text-3xl font-extrabold text-slate-900">{s.value}</div>
                <div className="text-sm text-slate-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ═══════════════ Features ═══════════════ */

function Features() {
  return (
    <section id="features" className="py-24 md:py-32 bg-white scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center mb-16">
            <p className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-3">Features</p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900">The backbone your institution already needed</h2>
            <p className="mt-4 text-lg text-slate-500 max-w-2xl mx-auto">One industry-agnostic core &mdash; configured to your institution&rsquo;s policies, scoped to your org structure.</p>
          </div>
        </Reveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {FEATURES.map((f, i) => (
            <Reveal key={f.title} delay={i * 80}>
              <div className="group p-6 rounded-2xl border border-slate-200 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-50 transition-all duration-300">
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center mb-5 group-hover:bg-indigo-100 transition-colors">
                  <i className={`fa-solid ${f.icon} text-indigo-600 text-lg`} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{f.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════ Beyond Scheduling (Ops Surface) ═══════════════ */

function OpsSurface() {
  return (
    <section className="py-20 md:py-24 bg-slate-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center mb-12">
            <p className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-3">Beyond Scheduling</p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900">A full operational surface, not a single tool</h2>
            <p className="mt-4 text-lg text-slate-500 max-w-2xl mx-auto">Most shift tools stop at the swap. ShiftMX carries the rest of the operational day &mdash; because your institution does too.</p>
          </div>
        </Reveal>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {OPS_SURFACE.map((o, i) => (
            <Reveal key={o.title} delay={i * 80}>
              <div className="p-6 rounded-2xl bg-white border border-slate-200 hover:border-indigo-200 hover:shadow-lg hover:shadow-indigo-50 transition-all duration-300 h-full">
                <div className="w-11 h-11 bg-indigo-50 rounded-xl flex items-center justify-center mb-4">
                  <i className={`fa-solid ${o.icon} text-indigo-600`} />
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-2">{o.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed">{o.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════ How It Works ═══════════════ */

function HowItWorks() {
  return (
    <section id="how-it-works" className="py-24 md:py-32 bg-slate-50 scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center mb-16">
            <p className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-3">How It Works</p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900">From spreadsheet chaos to institutional backbone</h2>
            <p className="mt-4 text-lg text-slate-500 max-w-2xl mx-auto">Three steps to turn your institution&rsquo;s scheduling policy into enforced, audited, self-running workflow.</p>
          </div>
        </Reveal>

        <div className="grid md:grid-cols-3 gap-8 md:gap-12">
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 120}>
              <div className="relative text-center">
                {/* Connector line (hidden on mobile, hidden on last) */}
                {i < STEPS.length - 1 && (
                  <div className="hidden md:block absolute top-10 left-[60%] w-[80%] border-t-2 border-dashed border-slate-300" />
                )}
                <div className="relative z-10 w-20 h-20 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-lg shadow-indigo-600/25">
                  <i className={`fa-solid ${s.icon} text-white text-2xl`} />
                </div>
                <span className="inline-block text-xs font-extrabold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full mb-3">Step {s.n}</span>
                <h3 className="text-xl font-bold text-slate-900 mb-2">{s.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed max-w-xs mx-auto">{s.desc}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════ Pricing ═══════════════ */

function PricingSection() {
  const [annual, setAnnual] = useState(true);

  return (
    <section id="pricing" className="py-24 md:py-32 bg-white scroll-mt-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center mb-12">
            <p className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-3">Pricing</p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900">Simple, transparent pricing</h2>
            <p className="mt-4 text-lg text-slate-500 max-w-2xl mx-auto">Start free and scale as your team grows. No hidden fees.</p>

            {/* Billing toggle */}
            <div className="flex items-center justify-center gap-3 mt-8">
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
        </Reveal>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {TIERS.map((tier, i) => (
            <Reveal key={tier.id} delay={i * 100}>
              <div className={`relative rounded-2xl p-8 flex flex-col h-full transition-all duration-300 ${
                tier.highlighted
                  ? 'bg-white ring-2 ring-indigo-600 shadow-xl shadow-indigo-100 scale-[1.02]'
                  : 'bg-white border border-slate-200 hover:shadow-lg'
              }`}>
                {tier.badge && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-indigo-600 text-white text-xs font-bold rounded-full shadow-lg">
                    {tier.badge}
                  </span>
                )}

                <h3 className="text-xl font-bold text-slate-900">{tier.name}</h3>
                <p className="text-sm text-slate-500 mt-1 mb-6">{tier.tagline}</p>

                {/* Price */}
                <div className="mb-6">
                  {tier.monthlyPrice !== null ? (
                    <>
                      <span className="text-4xl font-extrabold text-slate-900">
                        ${annual ? tier.annualPrice : tier.monthlyPrice}
                      </span>
                      {tier.monthlyPrice > 0 && (
                        <span className="text-slate-500 text-sm ml-1">/ {tier.unit}</span>
                      )}
                      {annual && tier.monthlyPrice > 0 && (
                        <p className="text-xs text-emerald-600 font-medium mt-1">
                          Billed ${(tier.annualPrice ?? 0) * 12}/user/year
                        </p>
                      )}
                    </>
                  ) : (
                    <span className="text-4xl font-extrabold text-slate-900">Custom</span>
                  )}
                  {tier.monthlyPrice === 0 && <p className="text-sm text-slate-500 mt-1">{tier.unit}</p>}
                </div>

                {/* CTA */}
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

                {/* Features */}
                <ul className="space-y-3 flex-1">
                  {tier.features.map(f => (
                    <li key={f} className="flex items-start gap-3 text-sm text-slate-600">
                      <i className="fa-solid fa-check text-indigo-600 mt-0.5 text-xs" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </Reveal>
          ))}
        </div>

        <Reveal>
          <p className="text-center mt-10 text-sm text-slate-500">
            All plans include a 14-day money-back guarantee. <Link to="/pricing" className="text-indigo-600 font-medium hover:underline">Compare all features →</Link>
          </p>
        </Reveal>
      </div>
    </section>
  );
}

/* ═══════════════ Testimonials ═══════════════ */

function Testimonials() {
  return (
    <section className="py-24 md:py-32 bg-slate-950">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center mb-16">
            <p className="text-sm font-bold text-indigo-400 uppercase tracking-widest mb-3">Testimonials</p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-white">Trusted across institutional settings</h2>
          </div>
        </Reveal>

        <div className="grid md:grid-cols-3 gap-8">
          {TESTIMONIALS.map((t, i) => (
            <Reveal key={t.name} delay={i * 100}>
              <div className="bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl p-8 flex flex-col h-full">
                <div className="flex mb-3">
                  {[...Array(5)].map((_, j) => (
                    <i key={j} className="fa-solid fa-star text-amber-400 text-sm" />
                  ))}
                </div>
                <blockquote className="text-slate-300 text-sm leading-relaxed flex-1 mb-6">
                  &ldquo;{t.quote}&rdquo;
                </blockquote>
                <div className="flex items-center gap-3">
                  <div className={`w-10 h-10 ${t.color} rounded-full flex items-center justify-center text-white text-xs font-bold`}>
                    {t.initials}
                  </div>
                  <div>
                    <div className="text-sm font-semibold text-white">{t.name}</div>
                    <div className="text-xs text-slate-400">{t.role}, {t.company}</div>
                  </div>
                </div>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ═══════════════ FAQ ═══════════════ */

function FAQItem({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-b border-slate-200">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center justify-between py-5 text-left group"
      >
        <span className="text-base font-semibold text-slate-900 group-hover:text-indigo-600 transition-colors pr-4">{q}</span>
        <i className={`fa-solid fa-chevron-down text-slate-400 transition-transform duration-300 ${open ? 'rotate-180' : ''}`} />
      </button>
      <div className={`overflow-hidden transition-all duration-300 ${open ? 'max-h-48 pb-5' : 'max-h-0'}`}>
        <p className="text-sm text-slate-500 leading-relaxed">{a}</p>
      </div>
    </div>
  );
}

function FAQSection() {
  return (
    <section id="faq" className="py-24 md:py-32 bg-white scroll-mt-16">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="text-center mb-12">
            <p className="text-sm font-bold text-indigo-600 uppercase tracking-widest mb-3">FAQ</p>
            <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900">Frequently asked questions</h2>
          </div>
        </Reveal>
        <Reveal>
          <div>
            {FAQS.map(f => <FAQItem key={f.q} q={f.q} a={f.a} />)}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ═══════════════ CTA Banner ═══════════════ */

function CTABanner() {
  return (
    <section className="py-24 md:py-32 bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700">
      <div className="max-w-4xl mx-auto px-4 text-center">
        <Reveal>
          <h2 className="text-3xl md:text-4xl font-extrabold text-white mb-4">Ready to give your institution its operational backbone?</h2>
          <p className="text-lg text-indigo-200 mb-10 max-w-xl mx-auto">
            From a 200-bed hospital unit to a multi-campus district &mdash; one platform, your rules. Live in under an afternoon.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/signup" className="w-full sm:w-auto px-8 py-4 bg-white text-indigo-700 font-bold rounded-xl hover:bg-indigo-50 transition-all shadow-lg text-base">
              Start Free Today <i className="fa-solid fa-arrow-right ml-2" />
            </Link>
            <Link to="/pricing" className="w-full sm:w-auto px-8 py-4 border border-white/30 text-white font-semibold rounded-xl hover:bg-white/10 transition-all text-base">
              View Pricing
            </Link>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

/* ═══════════════ Footer ═══════════════ */

function Footer() {
  const cols = [
    { title: 'Product', links: ['Features', 'Pricing', 'Changelog', 'Roadmap'] },
    { title: 'Company', links: ['About', 'Careers', 'Blog', 'Press'] },
    { title: 'Resources', links: ['Documentation', 'API Reference', 'Status', 'Community'] },
    { title: 'Legal', links: ['Privacy Policy', 'Terms of Service', 'Cookie Policy', 'Security'] },
  ];

  return (
    <footer className="bg-slate-950 border-t border-white/5">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1 mb-4 md:mb-0">
            <div className="flex items-center gap-2 mb-4">
              <img src="/shiftmx.jpeg" alt="ShiftMX" className="h-10 w-10 rounded-xl object-cover ring-2 ring-indigo-500/30 shadow-lg transition-all duration-300 hover:shadow-[0_0_18px_rgba(99,102,241,0.5)] hover:ring-indigo-400/60 hover:scale-105" />
              <span className="text-lg font-extrabold text-white tracking-tight">
                Shift<span className="text-indigo-400">MX</span>
              </span>
            </div>
            <p className="text-sm text-slate-500 leading-relaxed">
              Operational infrastructure for institutions. Industry-agnostic by design.
            </p>
          </div>

          {/* Link columns */}
          {cols.map(col => (
            <div key={col.title}>
              <h4 className="text-xs font-bold text-white uppercase tracking-widest mb-4">{col.title}</h4>
              <ul className="space-y-3">
                {col.links.map(link => (
                  <li key={link}>
                    <a href="#" className="text-sm text-slate-400 hover:text-white transition-colors">{link}</a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="border-t border-white/5 mt-12 pt-8 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs text-slate-500">&copy; {new Date().getFullYear()} ShiftMX. All rights reserved.</p>
          <div className="flex items-center gap-4">
            {['fa-twitter', 'fa-linkedin-in', 'fa-github'].map(icon => (
              <a key={icon} href="#" className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all">
                <i className={`fa-brands ${icon} text-sm`} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ═══════════════ Main Export ═══════════════ */

export default function LandingPage() {
  return (
    <div className="bg-white">
      <Navbar />
      <Hero />
      <StatsBar />
      <Features />
      <OpsSurface />
      <HowItWorks />
      <PricingSection />
      <Testimonials />
      <FAQSection />
      <CTABanner />
      <Footer />
    </div>
  );
}
