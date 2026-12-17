import { isResendConfigured, validateEnv } from "./env";

export interface SentEmailRecord {
  to: string;
  subject: string;
  otp: string;
  sentAt: string;
  provider: "resend" | "test_adapter";
}

declare global {
  var __chcTestEmailOutbox: SentEmailRecord[] | undefined;
}

export function getTestEmailOutbox(): SentEmailRecord[] {
  return globalThis.__chcTestEmailOutbox ?? [];
}

export function clearTestEmailOutbox(): void {
  globalThis.__chcTestEmailOutbox = [];
}

export function buildChcOtpEmailHtml(otp: string): string {
  return `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background:#F5F7FA; padding:32px 16px; color:#111827;">
    <div style="max-width:480px; margin:0 auto; background:#FFFFFF; border:1px solid #E5E7EB; border-radius:16px; overflow:hidden;">
      <div style="background:#11141C; color:#FFFFFF; padding:20px 24px;">
        <div style="font-size:12px; color:#A3A9B8; letter-spacing:0.04em;">CREDIT HELP CENTER</div>
        <div style="font-size:18px; font-weight:600; margin-top:4px;">Your verification code</div>
      </div>
      <div style="padding:24px;">
        <p style="font-size:14px; line-height:1.6; color:#4B5565; margin:0 0 16px;">
          Use this 6-digit one-time code to sign in to your Credit Help Center customer portal. This code expires in <strong>5 minutes</strong> and can only be used once.
        </p>
        <div style="background:#F5F7FA; border:1px solid #E5E7EB; border-radius:12px; padding:16px; text-align:center; margin:20px 0;">
          <span style="font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size:28px; font-weight:700; letter-spacing:0.25em; color:#0968D5;">${otp}</span>
        </div>
        <p style="font-size:12px; color:#6B7280; margin:16px 0 0;">
          If you did not request this code, you can safely ignore this email. Never share your verification code with anyone.
        </p>
      </div>
    </div>
  </div>`;
}

export async function sendOtpEmail(params: {
  to: string;
  otp: string;
}): Promise<{ delivered: boolean; provider: "resend" | "test_adapter" }> {
  const env = validateEnv({ strict: false });
  const subject = "Your Credit Help Center verification code";

  if (isResendConfigured()) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.emailFrom,
        to: [params.to],
        subject,
        html: buildChcOtpEmailHtml(params.otp),
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "Resend API error");
      throw new Error(`Email delivery failed: ${errText}`);
    }
    return { delivered: true, provider: "resend" };
  }

  // Isolated non-production test/dev adapter (never active silently in production without test flag)
  if (process.env.NODE_ENV === "production" && process.env.CHC_TEST_EMAIL_ADAPTER !== "true") {
    throw new Error("RESEND_API_KEY is not configured in production.");
  }

  if (!globalThis.__chcTestEmailOutbox) {
    globalThis.__chcTestEmailOutbox = [];
  }
  globalThis.__chcTestEmailOutbox.push({
    to: params.to,
    subject,
    otp: params.otp,
    sentAt: new Date().toISOString(),
    provider: "test_adapter",
  });
  return { delivered: true, provider: "test_adapter" };
}
