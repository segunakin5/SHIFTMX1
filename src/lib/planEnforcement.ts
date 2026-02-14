/* ─────────────────────────────────────────────────────────────────────────────
 * Plan Enforcement — feature gating by subscription plan
 *
 * Used across the frontend to conditionally show/hide features,
 * display upgrade prompts, and enforce plan limits.
 * ───────────────────────────────────────────────────────────────────────────── */

export type PlanTier = 'starter' | 'professional' | 'enterprise';

export interface PlanLimits {
  maxMembers: number;
  aiTradeAnalysis: boolean;
  csvImportExport: boolean;
  managerDashboard: boolean;
  pickX: boolean;
  customRules: boolean;
  timeOffManagement: boolean;
  advancedAnalytics: boolean;
  autoApproval: boolean;
  holidaySignups: boolean;
  overrideAuditTrail: boolean;
  sso: boolean;
  apiAccess: boolean;
  auditLogs: boolean;
  customIntegrations: boolean;
  dedicatedSupport: boolean;
}

const PLAN_LIMITS: Record<PlanTier, PlanLimits> = {
  starter: {
    maxMembers: 15,
    aiTradeAnalysis: false,
    csvImportExport: false,
    managerDashboard: false,
    pickX: false,
    customRules: false,
    timeOffManagement: true,
    advancedAnalytics: false,
    autoApproval: false,
    holidaySignups: false,
    overrideAuditTrail: false,
    sso: false,
    apiAccess: false,
    auditLogs: false,
    customIntegrations: false,
    dedicatedSupport: false,
  },
  professional: {
    maxMembers: 999999,
    aiTradeAnalysis: true,
    csvImportExport: true,
    managerDashboard: true,
    pickX: true,
    customRules: true,
    timeOffManagement: true,
    advancedAnalytics: true,
    autoApproval: true,
    holidaySignups: true,
    overrideAuditTrail: true,
    sso: false,
    apiAccess: false,
    auditLogs: false,
    customIntegrations: false,
    dedicatedSupport: false,
  },
  enterprise: {
    maxMembers: 999999,
    aiTradeAnalysis: true,
    csvImportExport: true,
    managerDashboard: true,
    pickX: true,
    customRules: true,
    timeOffManagement: true,
    advancedAnalytics: true,
    autoApproval: true,
    holidaySignups: true,
    overrideAuditTrail: true,
    sso: true,
    apiAccess: true,
    auditLogs: true,
    customIntegrations: true,
    dedicatedSupport: true,
  },
};

export function getPlanLimits(plan: PlanTier): PlanLimits {
  return PLAN_LIMITS[plan] || PLAN_LIMITS.starter;
}

export type FeatureKey = keyof Omit<PlanLimits, 'maxMembers'>;

/** Check if a feature is available on the given plan */
export function hasFeature(plan: PlanTier, feature: FeatureKey): boolean {
  return getPlanLimits(plan)[feature] as boolean;
}

/** Get the minimum plan required for a feature */
export function requiredPlan(feature: FeatureKey): PlanTier {
  if (PLAN_LIMITS.starter[feature]) return 'starter';
  if (PLAN_LIMITS.professional[feature]) return 'professional';
  return 'enterprise';
}

/** Human-readable plan name */
export function planDisplayName(plan: PlanTier): string {
  const names: Record<PlanTier, string> = {
    starter: 'Starter',
    professional: 'Professional',
    enterprise: 'Enterprise',
  };
  return names[plan] || 'Starter';
}
