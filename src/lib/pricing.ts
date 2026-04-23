/* ─────────────────────────────────────────────────────────────────────────────
 * ShiftMX — Pricing Tiers & Feature Comparison
 * Shared between LandingPage, PricingPage, SignupPage, and CheckoutPage.
 * ───────────────────────────────────────────────────────────────────────────── */

export interface PricingTier {
  id: string;
  name: string;
  badge?: string;
  monthlyPrice: number | null;   // null = custom / contact-sales
  annualPrice: number | null;
  unit: string;
  tagline: string;
  cta: string;
  ctaLink: string;
  highlighted?: boolean;
  features: string[];
}

export const TIERS: PricingTier[] = [
  {
    id: 'starter',
    name: 'Starter',
    monthlyPrice: 0,
    annualPrice: 0,
    unit: 'Free forever',
    tagline: 'For small teams getting started with smart scheduling.',
    cta: 'Get Started',
    ctaLink: '/signup?plan=starter',
    features: [
      'Up to 15 team members',
      '1 department',
      'Live schedule grid',
      'Shift trade requests',
      'Mobile-friendly interface',
      'Email notifications',
      'Community support',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    badge: 'Most Popular',
    monthlyPrice: 5,
    annualPrice: 4,
    unit: 'per user / month',
    tagline: 'For growing teams that need full scheduling power.',
    cta: 'Start Free Trial',
    ctaLink: '/signup?plan=professional',
    highlighted: true,
    features: [
      'Unlimited team members',
      'Unlimited departments',
      'AI-powered trade analysis',
      'CSV import & export',
      'Time-off management (RTO)',
      'Shift claiming & PickX',
      'Pay-period trade enforcement',
      'Auto-approve / hybrid automation',
      'Manager dashboard & analytics',
      'Full governance engine',
      'Holiday shift signups',
      'Manual override with audit trail',
      'Priority email & chat support',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    monthlyPrice: null,
    annualPrice: null,
    unit: 'Custom pricing',
    tagline: 'For institutions needing audit, SSO, and compliance controls.',
    cta: 'Contact Sales',
    ctaLink: '/signup?plan=enterprise',
    features: [
      'Everything in Professional',
      'SSO / SAML authentication',
      'REST API access',
      'Dedicated success manager',
      'Custom SLA guarantee',
      'Audit logs & compliance reporting',
      'Custom integrations (Kronos, UKG, QGenda)',
      'On-premise deployment option',
      'Phone & video support',
      'Volume discounts',
    ],
  },
];

/* ── Feature Comparison Table (used on PricingPage) ── */

export interface ComparisonFeature {
  name: string;
  starter: boolean | string;
  professional: boolean | string;
  enterprise: boolean | string;
}

export interface ComparisonCategory {
  name: string;
  features: ComparisonFeature[];
}

export const COMPARISON: ComparisonCategory[] = [
  {
    name: 'Schedule Management',
    features: [
      { name: 'Live schedule grid', starter: true, professional: true, enterprise: true },
      { name: 'CSV schedule import', starter: false, professional: true, enterprise: true },
      { name: 'Multi-department support', starter: false, professional: true, enterprise: true },
      { name: 'Schedule export', starter: false, professional: true, enterprise: true },
    ],
  },
  {
    name: 'Trading & Coverage',
    features: [
      { name: 'Shift trade requests', starter: true, professional: true, enterprise: true },
      { name: 'AI trade analysis', starter: false, professional: true, enterprise: true },
      { name: 'Shift claiming (PickX)', starter: false, professional: true, enterprise: true },
      { name: 'Pay-period enforcement', starter: true, professional: true, enterprise: true },
      { name: 'Auto-approve / hybrid mode', starter: false, professional: true, enterprise: true },
      { name: 'Holiday shift signups', starter: false, professional: true, enterprise: true },
      { name: 'Governance rule engine', starter: false, professional: true, enterprise: true },
      { name: 'Manual override + audit trail', starter: false, professional: true, enterprise: true },
    ],
  },
  {
    name: 'Management',
    features: [
      { name: 'Time-off requests', starter: true, professional: true, enterprise: true },
      { name: 'Manager dashboard', starter: false, professional: true, enterprise: true },
      { name: 'Team analytics', starter: false, professional: true, enterprise: true },
      { name: 'Audit logs', starter: false, professional: false, enterprise: true },
    ],
  },
  {
    name: 'Integration & Security',
    features: [
      { name: 'Email notifications', starter: true, professional: true, enterprise: true },
      { name: 'REST API', starter: false, professional: false, enterprise: true },
      { name: 'SSO / SAML', starter: false, professional: false, enterprise: true },
      { name: 'Custom integrations', starter: false, professional: false, enterprise: true },
      { name: 'On-premise option', starter: false, professional: false, enterprise: true },
    ],
  },
  {
    name: 'Support',
    features: [
      { name: 'Community forum', starter: true, professional: true, enterprise: true },
      { name: 'Email support', starter: false, professional: true, enterprise: true },
      { name: 'Priority support', starter: false, professional: true, enterprise: true },
      { name: 'Dedicated success manager', starter: false, professional: false, enterprise: true },
      { name: 'Custom SLA', starter: false, professional: false, enterprise: true },
    ],
  },
];
