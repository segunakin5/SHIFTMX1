/* ─────────────────────────────────────────────────────────────────────────────
 * OrgContext — Organization & Subscription State
 *
 * Provides org details, subscription status, and plan enforcement
 * to the entire app. Fetches from Supabase on auth change.
 * ───────────────────────────────────────────────────────────────────────────── */

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';
import {
  type PlanTier,
  type FeatureKey,
  hasFeature,
  getPlanLimits,
  planDisplayName,
} from '../lib/planEnforcement';

/* ── Types ──────────────────────────────────────────────────────────────── */

export interface Organization {
  id: string;
  name: string;
  slug: string;
  plan: PlanTier;
  maxMembers: number;
  ownerId: string;
}

export interface Subscription {
  status: 'trialing' | 'active' | 'past_due' | 'canceled' | 'unpaid';
  plan: PlanTier;
  seats: number;
  currentPeriodEnd: string | null;
  trialEnd: string | null;
  cancelAt: string | null;
  stripeCustomerId: string | null;
}

interface OrgContextValue {
  org: Organization | null;
  subscription: Subscription | null;
  isLoading: boolean;
  memberCount: number;

  // Plan enforcement helpers
  plan: PlanTier;
  canUse: (feature: FeatureKey) => boolean;
  isTrialing: boolean;
  isPastDue: boolean;
  isCanceled: boolean;
  planName: string;
  atMemberLimit: boolean;

  // Actions
  openBillingPortal: () => Promise<void>;
  refreshOrg: () => Promise<void>;
}

const OrgContext = createContext<OrgContextValue | null>(null);

/* ── Provider ───────────────────────────────────────────────────────────── */

export function OrgProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const [org, setOrg] = useState<Organization | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [memberCount, setMemberCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);

  const fetchOrg = useCallback(async () => {
    if (!isAuthenticated || !user) {
      setOrg(null);
      setSubscription(null);
      setMemberCount(0);
      setIsLoading(false);
      return;
    }

    try {
      // 1. Get employee's org_id
      const { data: employee } = await supabase
        .from('employees')
        .select('org_id')
        .eq('id', user.employee.id)
        .single();

      if (!employee?.org_id) {
        setIsLoading(false);
        return;
      }

      // 2. Fetch org + subscription + member count in parallel
      const [orgRes, subRes, countRes] = await Promise.all([
        supabase
          .from('organizations')
          .select('*')
          .eq('id', employee.org_id)
          .single(),
        supabase
          .from('subscriptions')
          .select('*')
          .eq('org_id', employee.org_id)
          .single(),
        supabase
          .from('employees')
          .select('*', { count: 'exact', head: true })
          .eq('org_id', employee.org_id),
      ]);

      if (orgRes.data) {
        setOrg({
          id: orgRes.data.id,
          name: orgRes.data.name,
          slug: orgRes.data.slug,
          plan: orgRes.data.plan as PlanTier,
          maxMembers: orgRes.data.max_members,
          ownerId: orgRes.data.owner_id,
        });
      }

      if (subRes.data) {
        setSubscription({
          status: subRes.data.status,
          plan: subRes.data.plan as PlanTier,
          seats: subRes.data.seats,
          currentPeriodEnd: subRes.data.current_period_end,
          trialEnd: subRes.data.trial_end,
          cancelAt: subRes.data.cancel_at,
          stripeCustomerId: subRes.data.stripe_customer_id,
        });
      }

      setMemberCount(countRes.count || 0);
    } catch (err) {
      console.error('Failed to fetch org data:', err);
    } finally {
      setIsLoading(false);
    }
  }, [isAuthenticated, user]);

  useEffect(() => {
    fetchOrg();
  }, [fetchOrg]);

  // Derived state
  const plan: PlanTier = org?.plan || 'starter';
  const canUse = useCallback(
    (feature: FeatureKey) => hasFeature(plan, feature),
    [plan]
  );
  const isTrialing = subscription?.status === 'trialing';
  const isPastDue = subscription?.status === 'past_due';
  const isCanceled = subscription?.status === 'canceled';
  const planName = planDisplayName(plan);
  const limits = getPlanLimits(plan);
  const atMemberLimit = memberCount >= limits.maxMembers;

  const openBillingPortal = useCallback(async () => {
    try {
      const { data, error } = await supabase.functions.invoke('billing-portal');
      if (error) throw error;
      if (data?.url) {
        window.location.href = data.url;
      }
    } catch (err) {
      console.error('Failed to open billing portal:', err);
    }
  }, []);

  return (
    <OrgContext.Provider
      value={{
        org,
        subscription,
        isLoading,
        memberCount,
        plan,
        canUse,
        isTrialing,
        isPastDue,
        isCanceled,
        planName,
        atMemberLimit,
        openBillingPortal,
        refreshOrg: fetchOrg,
      }}
    >
      {children}
    </OrgContext.Provider>
  );
}

/* ── Hook ───────────────────────────────────────────────────────────────── */

export function useOrg(): OrgContextValue {
  const context = useContext(OrgContext);
  if (!context) {
    throw new Error('useOrg must be used within an OrgProvider');
  }
  return context;
}
