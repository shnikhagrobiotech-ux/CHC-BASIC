import { getSessionFromCookies, ok } from "@/lib/auth";
import { isGoogleOAuthConfigured, isResendConfigured } from "@/lib/env";

export async function GET() {
  const session = await getSessionFromCookies();
  const emailOtpEnabled =
    isResendConfigured() ||
    (process.env.NODE_ENV !== "production" && process.env.CHC_TEST_EMAIL_ADAPTER === "true") ||
    process.env.CHC_TEST_EMAIL_ADAPTER === "true";
  const googleEnabled = isGoogleOAuthConfigured();
  const authAvailable = emailOtpEnabled || googleEnabled;

  if (!session) {
    return ok({
      authenticated: false,
      authAvailable,
      emailOtpEnabled,
      googleEnabled,
      user: null,
    });
  }

  return ok({
    authenticated: true,
    authAvailable,
    emailOtpEnabled,
    googleEnabled,
    customerId: session.customerId,
    user: {
      customerId: session.customerId,
      fullName: session.displayName,
      emailId: session.emailId,
      emailVerified: session.emailVerified,
      mobileNo: session.mobileNo,
      mobileVerified: session.mobileVerified,
      authProvider: session.authProvider,
    },
  });
}
