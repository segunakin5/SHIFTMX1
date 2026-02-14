/* ─────────────────────────────────────────────────────────────────────────────
 * UpgradeGate — Feature gating wrapper component
 *
 * Wraps any feature that requires a higher plan tier.
 * Shows children if the org has the required feature;
 * otherwise, shows an inline upgrade prompt.
 *
 * Usage:
 *   <UpgradeGate feature="aiTradeAnalysis">
 *     <AiAnalysisPanel />
 *   </UpgradeGate>
 * ───────────────────────────────────────────────────────────────────────────── */

import { type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useOrg } from '../contexts/OrgContext';
import { type FeatureKey, requiredPlan, planDisplayName } from '../lib/planEnforcement';

interface UpgradeGateProps {
  feature: FeatureKey;
  children: ReactNode;
  /** If true, hides the component entirely instead of showing upgrade prompt */
  hideIfLocked?: boolean;
  /** Custom message */
  message?: string;
}

export default function UpgradeGate({ feature, children, hideIfLocked, message }: UpgradeGateProps) {
  const { canUse } = useOrg();

  if (canUse(feature)) {
    return <>{children}</>;
  }

  if (hideIfLocked) return null;

  const required = requiredPlan(feature);
  const requiredName = planDisplayName(required);

  return (
    <div className="relative rounded-xl border border-slate-200 bg-gradient-to-br from-slate-50 to-indigo-50/30 p-6 text-center">
      <div className="flex flex-col items-center gap-3">
        <div className="w-12 h-12 rounded-full bg-indigo-100 flex items-center justify-center">
          <i className="fa-solid fa-lock text-indigo-500 text-lg" />
        </div>
        <h3 className="text-sm font-bold text-slate-800">
          {requiredName} Feature
        </h3>
        <p className="text-xs text-slate-500 max-w-xs">
          {message || `This feature requires the ${requiredName} plan or higher. Upgrade to unlock it.`}
        </p>
        <Link
          to="/pricing"
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <i className="fa-solid fa-arrow-up" />
          Upgrade to {requiredName}
        </Link>
      </div>
    </div>
  );
}
