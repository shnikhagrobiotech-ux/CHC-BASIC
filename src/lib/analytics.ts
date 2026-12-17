/**
 * Explicit allowlist of permitted non-sensitive analytics parameters.
 * No PII (names, phones, emails, credit info, messages, tokens) can ever pass.
 */
const ALLOWED_ANALYTICS_KEYS = new Set([
  "service",
  "source",
  "category",
  "calculator_type",
  "article_slug",
  "cta_location",
]);

export type ChcAnalyticsEvent =
  | "service_viewed"
  | "enquiry_form_opened"
  | "enquiry_submitted"
  | "whatsapp_clicked"
  | "call_clicked"
  | "calculator_used"
  | "blog_article_viewed";

export function sanitizeAnalyticsParams(
  params: Record<string, string | number | boolean | undefined> = {}
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    if (!ALLOWED_ANALYTICS_KEYS.has(k)) {
      continue;
    }
    clean[k] = typeof v === "string" ? v.slice(0, 100) : v;
  }
  return clean;
}

export function trackChcEvent(
  event: ChcAnalyticsEvent,
  params: Record<string, string | number | boolean | undefined> = {}
): void {
  if (typeof window === "undefined") return;
  const safeParams = sanitizeAnalyticsParams(params);
  const w = window as unknown as {
    gtag?: (cmd: string, event: string, params?: Record<string, unknown>) => void;
    dataLayer?: Record<string, unknown>[];
    fbq?: (cmd: string, event: string, params?: Record<string, unknown>) => void;
  };

  if (typeof w.gtag === "function") {
    w.gtag("event", event, safeParams);
  }
  if (Array.isArray(w.dataLayer)) {
    w.dataLayer.push({ event, ...safeParams });
  }
  if (typeof w.fbq === "function") {
    w.fbq("trackCustom", event, safeParams);
  }
}
