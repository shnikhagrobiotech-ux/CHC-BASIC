const BLOCKED_PII_KEYS = new Set([
  "name",
  "fullName",
  "email",
  "emailId",
  "mobile",
  "mobileNo",
  "phone",
  "message",
  "pan",
  "panCard",
  "aadhaar",
  "income",
  "monthlyIncome",
]);

export type ChcAnalyticsEvent =
  | "service_viewed"
  | "enquiry_form_opened"
  | "enquiry_submitted"
  | "whatsapp_clicked"
  | "call_clicked"
  | "calculator_used"
  | "blog_article_viewed";

/**
 * Strips any potential PII keys and forwards non-sensitive event names only when
 * an analytics provider (GA4 / GTM / Meta Pixel) is explicitly configured.
 */
export function sanitizeAnalyticsParams(
  params: Record<string, string | number | boolean | undefined> = {}
): Record<string, string | number | boolean> {
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined) continue;
    if (BLOCKED_PII_KEYS.has(k) || /email|phone|mobile|name|pan|aadhaar|message/i.test(k)) {
      continue;
    }
    clean[k] = v;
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
