import { describe, expect, it } from 'vitest';
import { sanitizePlainText, sanitizeRichHtml } from '../utils/sanitize';

describe('XSS sanitization utilities', () => {
  it('strips script tags and HTML from untrusted AI plain text and handles non-strings', () => {
    const malicious = 'Use HEPA filter <script>alert("xss")</script><b>now</b>';
    expect(sanitizePlainText(malicious)).toBe('Use HEPA filter now');
    expect(sanitizePlainText(null)).toBe('');
    expect(sanitizePlainText(42)).toBe('');
  });

  it('strips event handlers and disallowed tags from rich HTML', () => {
    const dirty = '<p>Safe <strong>tip</strong></p><img src="x" onerror="alert(1)" />';
    const clean = sanitizeRichHtml(dirty);
    expect(clean).toContain('<p>Safe <strong>tip</strong></p>');
    expect(clean).not.toContain('<img');
    expect(clean).not.toContain('onerror');
  });
});
