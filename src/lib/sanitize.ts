/**
 * Lightweight HTML sanitizer for CMS rich-text pages without external dependencies.
 * Strips script/iframe/object/style tags, inline event handlers, and javascript:/data: URLs.
 */
export function sanitizeRichHtml(input: string): string {
  if (!input) return "";
  let out = String(input);

  // Remove dangerous block tags and their contents
  out = out.replace(/<(script|style|iframe|object|embed|form|svg|math)[^>]*>[\s\S]*?<\/\1>/gi, "");
  out = out.replace(/<(script|style|iframe|object|embed|meta|link|base)[^>]*\/?>/gi, "");

  // Remove inline event handlers like onclick="..." or onload='...'
  out = out.replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, "");

  // Neutralize javascript: or vbscript: or data:text/html URIs in href/src
  out = out.replace(/(href|src)\s*=\s*(["'])\s*(?:javascript|vbscript|data\s*:\s*text\/html):[^"']*\2/gi, '$1=$2#$2');

  return out.trim();
}

/**
 * Neutralize spreadsheet CSV formula injection (=, +, -, @) and RFC-4180 quote escaping.
 */
export function escapeCsvCell(val: unknown): string {
  let str = String(val ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (str.includes(",") || str.includes('"') || str.includes("\n") || str.includes("\r")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
