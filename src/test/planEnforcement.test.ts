/**
 * Plan Enforcement Tests
 *
 * Tests feature gating, plan limits, and required plan resolution
 * across starter, professional, and enterprise tiers.
 */
import { describe, it, expect } from 'vitest';
import { getPlanLimits, hasFeature, requiredPlan, planDisplayName, type PlanTier, type FeatureKey } from '../lib/planEnforcement';

/* ══════════════════════════════════════════════════════════════════
 *  getPlanLimits
 * ══════════════════════════════════════════════════════════════════ */

describe('getPlanLimits', () => {
  it('returns correct limits for starter plan', () => {
    const limits = getPlanLimits('starter');
    expect(limits.maxMembers).toBe(15);
    expect(limits.aiTradeAnalysis).toBe(false);
    expect(limits.csvImportExport).toBe(false);
    expect(limits.timeOffManagement).toBe(true); // Starter gets basic RTO
  });

  it('returns correct limits for professional plan', () => {
    const limits = getPlanLimits('professional');
    expect(limits.maxMembers).toBe(999999);
    expect(limits.aiTradeAnalysis).toBe(true);
    expect(limits.csvImportExport).toBe(true);
    expect(limits.managerDashboard).toBe(true);
    expect(limits.autoApproval).toBe(true);
    expect(limits.sso).toBe(false);  // Pro doesn't get SSO
  });

  it('returns correct limits for enterprise plan', () => {
    const limits = getPlanLimits('enterprise');
    expect(limits.sso).toBe(true);
    expect(limits.apiAccess).toBe(true);
    expect(limits.auditLogs).toBe(true);
    expect(limits.dedicatedSupport).toBe(true);
    expect(limits.customIntegrations).toBe(true);
  });

  it('falls back to starter for unknown plan', () => {
    const limits = getPlanLimits('unknown-plan' as PlanTier);
    expect(limits.maxMembers).toBe(15);
    expect(limits.aiTradeAnalysis).toBe(false);
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  hasFeature
 * ══════════════════════════════════════════════════════════════════ */

describe('hasFeature', () => {
  // Starter-only features
  it('starter has timeOffManagement', () => {
    expect(hasFeature('starter', 'timeOffManagement')).toBe(true);
  });

  it('starter does NOT have aiTradeAnalysis', () => {
    expect(hasFeature('starter', 'aiTradeAnalysis')).toBe(false);
  });

  it('starter does NOT have csvImportExport', () => {
    expect(hasFeature('starter', 'csvImportExport')).toBe(false);
  });

  // Professional features
  it('professional has aiTradeAnalysis', () => {
    expect(hasFeature('professional', 'aiTradeAnalysis')).toBe(true);
  });

  it('professional has autoApproval', () => {
    expect(hasFeature('professional', 'autoApproval')).toBe(true);
  });

  it('professional does NOT have sso', () => {
    expect(hasFeature('professional', 'sso')).toBe(false);
  });

  it('professional does NOT have apiAccess', () => {
    expect(hasFeature('professional', 'apiAccess')).toBe(false);
  });

  // Enterprise features
  it('enterprise has all features', () => {
    const enterpriseFeatures: FeatureKey[] = [
      'aiTradeAnalysis', 'csvImportExport', 'managerDashboard', 'pickX',
      'customRules', 'timeOffManagement', 'advancedAnalytics', 'autoApproval',
      'holidaySignups', 'overrideAuditTrail', 'sso', 'apiAccess',
      'auditLogs', 'customIntegrations', 'dedicatedSupport',
    ];
    enterpriseFeatures.forEach(feature => {
      expect(hasFeature('enterprise', feature)).toBe(true);
    });
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  requiredPlan
 * ══════════════════════════════════════════════════════════════════ */

describe('requiredPlan', () => {
  it('timeOffManagement requires starter (available on all plans)', () => {
    expect(requiredPlan('timeOffManagement')).toBe('starter');
  });

  it('aiTradeAnalysis requires professional', () => {
    expect(requiredPlan('aiTradeAnalysis')).toBe('professional');
  });

  it('csvImportExport requires professional', () => {
    expect(requiredPlan('csvImportExport')).toBe('professional');
  });

  it('autoApproval requires professional', () => {
    expect(requiredPlan('autoApproval')).toBe('professional');
  });

  it('sso requires enterprise', () => {
    expect(requiredPlan('sso')).toBe('enterprise');
  });

  it('apiAccess requires enterprise', () => {
    expect(requiredPlan('apiAccess')).toBe('enterprise');
  });

  it('auditLogs requires enterprise', () => {
    expect(requiredPlan('auditLogs')).toBe('enterprise');
  });

  it('customIntegrations requires enterprise', () => {
    expect(requiredPlan('customIntegrations')).toBe('enterprise');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  planDisplayName
 * ══════════════════════════════════════════════════════════════════ */

describe('planDisplayName', () => {
  it('returns "Starter" for starter', () => {
    expect(planDisplayName('starter')).toBe('Starter');
  });

  it('returns "Professional" for professional', () => {
    expect(planDisplayName('professional')).toBe('Professional');
  });

  it('returns "Enterprise" for enterprise', () => {
    expect(planDisplayName('enterprise')).toBe('Enterprise');
  });

  it('falls back to "Starter" for unknown plan', () => {
    expect(planDisplayName('free-trial' as PlanTier)).toBe('Starter');
  });
});

/* ══════════════════════════════════════════════════════════════════
 *  Plan Tier Progression (feature superset validation)
 * ══════════════════════════════════════════════════════════════════ */

describe('plan tier progression', () => {
  it('professional is a superset of starter', () => {
    const starterLimits = getPlanLimits('starter');
    const proLimits = getPlanLimits('professional');

    // Every boolean feature that starter has, pro must also have
    const boolKeys = Object.keys(starterLimits).filter(k => typeof (starterLimits as unknown as Record<string, unknown>)[k] === 'boolean') as FeatureKey[];
    boolKeys.forEach(key => {
      if (starterLimits[key]) {
        expect(proLimits[key]).toBe(true);
      }
    });

    // Pro has more members than starter
    expect(proLimits.maxMembers).toBeGreaterThan(starterLimits.maxMembers);
  });

  it('enterprise is a superset of professional', () => {
    const proLimits = getPlanLimits('professional');
    const entLimits = getPlanLimits('enterprise');

    const boolKeys = Object.keys(proLimits).filter(k => typeof (proLimits as unknown as Record<string, unknown>)[k] === 'boolean') as FeatureKey[];
    boolKeys.forEach(key => {
      if (proLimits[key]) {
        expect(entLimits[key]).toBe(true);
      }
    });
  });
});
