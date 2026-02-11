/**
 * @deprecated Use src/services/api.ts → analyzeTradeConflictViaApi() instead.
 * This module is kept only for local development / offline fallback.
 * The Gemini API key should NEVER be shipped in the client bundle.
 * In production, AI analysis runs via a Supabase Edge Function.
 */
import { Shift, Employee, SwapConfig } from "../types";

export const analyzeTradeConflict = async (
  initiator: Employee,
  target: Employee,
  initiatorShift: Shift,
  targetShift: Shift,
  _allShifts: Shift[],
  config: SwapConfig
): Promise<{ status: string; reasoning: string }> => {
  // In production, this call goes through the API layer (Supabase Edge Function).
  // This client-side fallback provides a basic rule-check without AI.

  const warnings: string[] = [];

  // Check non-tradable locations
  if (config.nonTradableLocations.includes(initiatorShift.location) ||
      config.nonTradableLocations.includes(targetShift.location)) {
    return { status: 'BLOCKED', reasoning: 'One of the shift locations is non-tradable per department policy.' };
  }

  // Check holiday swaps
  if (!config.allowHolidaySwaps &&
      (initiatorShift.status === 'HOLIDAY' || targetShift.status === 'HOLIDAY')) {
    return { status: 'BLOCKED', reasoning: 'Holiday shift trades are not allowed per department policy.' };
  }

  // Check cross-group swaps
  if (!config.allowCrossGroupSwaps && initiator.group !== target.group) {
    return { status: 'BLOCKED', reasoning: 'Cross-group trades are not allowed per department policy.' };
  }

  // Check lead time
  const hoursUntilShift = (new Date(targetShift.date).getTime() - Date.now()) / (1000 * 60 * 60);
  if (hoursUntilShift < config.minLeadTimeHours) {
    warnings.push(`Less than ${config.minLeadTimeHours}h lead time before the target shift.`);
  }

  // Check availability preference
  if (targetShift.availabilityStatus === 'BUSY') {
    warnings.push(`${target.name} has marked this shift as BUSY — likely to decline.`);
  }

  if (warnings.length > 0) {
    return { status: 'WARNING', reasoning: warnings.join(' ') };
  }

  return { status: 'SAFE', reasoning: `Trade between ${initiator.name} and ${target.name} appears compliant with department rules.` };
};
