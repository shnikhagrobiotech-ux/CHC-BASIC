import { getSessionFromCookies, ok } from "@/lib/auth";
import { isGoogleOAuthConfigured } from "@/lib/env";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return ok({
      authenticated: false,
      googleEnabled: isGoogleOAuthConfigured(),
      user: null,
    });
  }

  return ok({
    authenticated: true,
    googleEnabled: isGoogleOAuthConfigured(),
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
