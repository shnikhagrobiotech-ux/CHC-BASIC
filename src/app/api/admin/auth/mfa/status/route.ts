import { ok, requireAdminFromCookies } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdminFromCookies(undefined, { allowWithoutMfa: true });
  if (!guard.ok) return guard.response;

  const user = await prisma.adminUser.findUnique({
    where: { id: guard.session.adminUserId },
    select: {
      mfaEnabled: true,
      mfaPendingSecretEncrypted: true,
      recoveryCodes: {
        where: { usedAt: null },
        select: { id: true },
      },
    },
  });

  return ok({
    mfaEnabled: Boolean(user?.mfaEnabled),
    hasPendingEnrollment: Boolean(user?.mfaPendingSecretEncrypted),
    remainingRecoveryCodes: user?.recoveryCodes.length ?? 0,
  });
}
