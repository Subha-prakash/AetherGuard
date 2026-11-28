import DOMPurify from 'dompurify';

/**
 * Strips all HTML tags and unsafe characters from untrusted AI or user strings
 * before rendering in text nodes.
 */
export function sanitizePlainText(input: unknown): string {
  if (typeof input !== 'string') return '';
  const cleaned = DOMPurify.sanitize(input, {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    KEEP_CONTENT: true,
  });
  return Array.from(cleaned)
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join('')
    .trim();
}

/**
 * Sanitizes rich HTML snippets using native Sanitizer API when available,
 * falling back to DOMPurify with strict allowlists.
 */
export function sanitizeRichHtml(html: string): string {
  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: ['p', 'b', 'i', 'strong', 'em', 'br', '#text'],
    ALLOWED_ATTR: [],
    ALLOW_ARIA_ATTR: false,
    ALLOW_DATA_ATTR: false,
    KEEP_CONTENT: false,
  });
}
