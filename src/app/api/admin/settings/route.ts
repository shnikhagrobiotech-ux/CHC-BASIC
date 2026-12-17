import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission } from "@/lib/auth";
import { readSettingsFromDb, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const guard = await requireAdminPermission("settings.manage");
  if (!guard.ok) return guard.response;
  const settings = await readSettingsFromDb();
  return ok({ settings });
}

export async function PUT(request: NextRequest) {
  // General site settings & brand controls restricted to SUPER_ADMIN
  const guard = await requireAdminPermission("settings.manage");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const nextSettings = body?.settings;
  if (!nextSettings || typeof nextSettings !== "object" || !String(nextSettings.websiteName ?? "").trim()) {
    return fail("Valid settings payload with websiteName is required.", 400);
  }

  const current = await readSettingsFromDb();
  await prisma.websiteSetting.update({
    where: { id: "default" },
    data: {
      websiteName: String(nextSettings.websiteName).trim(),
      tagline: String(nextSettings.tagline ?? current.tagline).trim(),
      logoUrl: String(nextSettings.logoUrl ?? current.logoUrl).trim(),
      faviconUrl: String(nextSettings.faviconUrl ?? current.faviconUrl).trim(),
      businessAddress: String(nextSettings.businessAddress ?? current.businessAddress).trim(),
      contactNumber: String(nextSettings.contactNumber ?? current.contactNumber).trim(),
      whatsappNumber: String(nextSettings.whatsappNumber ?? current.whatsappNumber).trim(),
      supportEmail: String(nextSettings.supportEmail ?? current.supportEmail).trim(),
      businessHours: String(nextSettings.businessHours ?? current.businessHours).trim(),
      linkedinUrl: String(nextSettings.socialLinks?.linkedin ?? current.socialLinks.linkedin).trim(),
      twitterUrl: String(nextSettings.socialLinks?.twitter ?? current.socialLinks.twitter).trim(),
      instagramUrl: String(nextSettings.socialLinks?.instagram ?? current.socialLinks.instagram).trim(),
      footerCopyright: String(nextSettings.footerCopyright ?? current.footerCopyright).trim(),
      brandPrimaryColor: String(nextSettings.brandPrimaryColor ?? current.brandPrimaryColor).trim(),
      darkSurfaceColor: String(nextSettings.darkSurfaceColor ?? current.darkSurfaceColor).trim(),
    },
  });

  const updated = await readSettingsFromDb();
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Settings",
    entityId: "general",
    action: "Updated General Settings",
    summary: `Updated website settings (${updated.websiteName}).`,
  });

  return ok({ settings: updated });
}
