import { fail } from "@/lib/auth";

export async function POST() {
  return fail("TOTP MFA authentication is disabled.", 410, "MFA_DISABLED");
}
