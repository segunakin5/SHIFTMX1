/**
 * Input sanitization utilities to prevent XSS and injection.
 * React's JSX auto-escaping handles most XSS vectors, but these
 * are needed for values stored in the database or used in logic.
 */

/**
 * Strips HTML tags and dangerous protocols from text input.
 */
export function sanitizeText(input: string): string {
  if (!input) return '';

  const sanitized = input
    // Remove HTML tags
    .replace(/<[^>]*>/g, '')
    // Remove dangerous protocols
    .replace(/javascript:/gi, '')
    .replace(/data:/gi, '')
    .replace(/vbscript:/gi, '')
    // Remove event handlers
    .replace(/on\w+\s*=/gi, '')
    .trim();

  // Cap length to prevent abuse
  return sanitized.substring(0, 5000);
}

/**
 * Validates that a string is a valid ISO date (YYYY-MM-DD).
 */
export function sanitizeDate(input: string): string {
  if (!input) return '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input)) return '';
  const d = new Date(input);
  if (isNaN(d.getTime())) return '';
  return input;
}

/**
 * Escapes special regex characters in search queries.
 */
export function sanitizeSearchQuery(input: string): string {
  if (!input) return '';
  return input
    .replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
    .trim()
    .substring(0, 100);
}
