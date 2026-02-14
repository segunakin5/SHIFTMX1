/**
 * Pricing Tiers Tests
 *
 * Validates pricing data integrity, tier structure, and feature lists.
 */
import { describe, it, expect } from 'vitest';
import { TIERS, type PricingTier } from '../lib/pricing';

describe('TIERS configuration', () => {
  it('has exactly 3 tiers', () => {
    expect(TIERS).toHaveLength(3);
  });

  it('tiers are in order: starter → professional → enterprise', () => {
    expect(TIERS[0].id).toBe('starter');
    expect(TIERS[1].id).toBe('professional');
    expect(TIERS[2].id).toBe('enterprise');
  });

  it('all tiers have required fields', () => {
    TIERS.forEach(tier => {
      expect(tier.id).toBeTruthy();
      expect(tier.name).toBeTruthy();
      expect(tier.unit).toBeTruthy();
      expect(tier.tagline).toBeTruthy();
      expect(tier.cta).toBeTruthy();
      expect(tier.ctaLink).toBeTruthy();
      expect(tier.features.length).toBeGreaterThan(0);
    });
  });
});

describe('Starter tier', () => {
  let starter: PricingTier;
  beforeAll(() => { starter = TIERS.find(t => t.id === 'starter')!; });

  it('is free', () => {
    expect(starter.monthlyPrice).toBe(0);
    expect(starter.annualPrice).toBe(0);
  });

  it('links to signup with starter plan', () => {
    expect(starter.ctaLink).toContain('plan=starter');
  });

  it('is not highlighted', () => {
    expect(starter.highlighted).toBeFalsy();
  });

  it('has reasonable feature count', () => {
    expect(starter.features.length).toBeGreaterThanOrEqual(5);
  });
});

describe('Professional tier', () => {
  let pro: PricingTier;
  beforeAll(() => { pro = TIERS.find(t => t.id === 'professional')!; });

  it('costs $5/mo or $4/yr', () => {
    expect(pro.monthlyPrice).toBe(5);
    expect(pro.annualPrice).toBe(4);
  });

  it('is highlighted (most popular)', () => {
    expect(pro.highlighted).toBe(true);
  });

  it('has "Most Popular" badge', () => {
    expect(pro.badge).toBe('Most Popular');
  });

  it('annual price is cheaper than monthly', () => {
    expect(pro.annualPrice!).toBeLessThan(pro.monthlyPrice!);
  });

  it('has more features than starter', () => {
    const starter = TIERS.find(t => t.id === 'starter')!;
    expect(pro.features.length).toBeGreaterThan(starter.features.length);
  });
});

describe('Enterprise tier', () => {
  let ent: PricingTier;
  beforeAll(() => { ent = TIERS.find(t => t.id === 'enterprise')!; });

  it('has custom pricing (null)', () => {
    expect(ent.monthlyPrice).toBeNull();
    expect(ent.annualPrice).toBeNull();
  });

  it('includes "Everything in Professional"', () => {
    expect(ent.features.some(f => f.toLowerCase().includes('everything in professional'))).toBe(true);
  });

  it('includes SSO/SAML', () => {
    expect(ent.features.some(f => f.toLowerCase().includes('sso'))).toBe(true);
  });

  it('includes API access', () => {
    expect(ent.features.some(f => f.toLowerCase().includes('api'))).toBe(true);
  });
});

describe('pricing consistency', () => {
  it('only one tier is highlighted', () => {
    const highlighted = TIERS.filter(t => t.highlighted);
    expect(highlighted).toHaveLength(1);
  });

  it('all ctaLinks point to valid routes', () => {
    TIERS.forEach(tier => {
      expect(tier.ctaLink).toMatch(/^\//);
    });
  });

  it('no duplicate tier IDs', () => {
    const ids = TIERS.map(t => t.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
