/**
 * Heuristic PHI (Protected Health Information) detection.
 * Used to warn (Bulletin Board) or hard-block (Social Lounge) posts
 * that likely contain patient identifiers.
 *
 * Shared by `components/ComposeBulletinModal.tsx` and the Social Lounge
 * composer so governance rules stay in one place.
 */
export function detectPhi(text: string): string[] {
  const hits: string[] = [];
  if (/\bMRN\b|medical record #/i.test(text)) hits.push('MRN');
  if (/\bDOB\b|date of birth/i.test(text)) hits.push('DOB');
  if (/\bSSN\b/i.test(text)) hits.push('SSN');
  if (/\bpatient [A-Z][a-z]+/.test(text)) hits.push('patient name');
  if (/\bRoom \d{3,4}[A-Z]?\b.*\bpatient\b/i.test(text)) hits.push('room + patient');
  return hits;
}
