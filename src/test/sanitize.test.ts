import { describe, it, expect } from 'vitest';
import { sanitizeText, sanitizeDate, sanitizeSearchQuery } from '../utils/sanitize';

describe('sanitizeText', () => {
  it('strips HTML tags', () => {
    expect(sanitizeText('<script>alert("xss")</script>Hello')).toBe('alert("xss")Hello');
  });

  it('removes javascript: protocol', () => {
    expect(sanitizeText('javascript:alert(1)')).toBe('alert(1)');
  });

  it('removes event handlers', () => {
    expect(sanitizeText('onclick=doSomething')).toBe('doSomething');
  });

  it('handles empty input', () => {
    expect(sanitizeText('')).toBe('');
  });

  it('trims and preserves normal text', () => {
    expect(sanitizeText('  Hello World  ')).toBe('Hello World');
  });

  it('caps length at 5000 characters', () => {
    const long = 'a'.repeat(6000);
    expect(sanitizeText(long).length).toBe(5000);
  });
});

describe('sanitizeDate', () => {
  it('accepts valid ISO date', () => {
    expect(sanitizeDate('2025-06-15')).toBe('2025-06-15');
  });

  it('rejects invalid format', () => {
    expect(sanitizeDate('06/15/2025')).toBe('');
  });

  it('rejects invalid date', () => {
    expect(sanitizeDate('2025-13-40')).toBe('');
  });

  it('handles empty input', () => {
    expect(sanitizeDate('')).toBe('');
  });
});

describe('sanitizeSearchQuery', () => {
  it('escapes regex chars', () => {
    expect(sanitizeSearchQuery('hello.*world')).toBe('hello\\.\\*world');
  });

  it('caps at 100 chars', () => {
    expect(sanitizeSearchQuery('a'.repeat(200)).length).toBe(100);
  });
});
