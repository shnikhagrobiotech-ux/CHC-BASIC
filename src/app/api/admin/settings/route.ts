import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ settings: db.settings });
}

export async function PUT(request: NextRequest) {
  // General site settings & brand controls restricted to SUPER_ADMIN
  const guard = await requireAdminFromCookies("SUPER_ADMIN");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const nextSettings = body?.settings;
  if (!nextSettings || typeof nextSettings !== "object" || !String(nextSettings.websiteName ?? "").trim()) {
    return fail("Valid settings payload with websiteName is required.", 400);
  }

  const db = getDb();
  db.settings = {
    ...db.settings,
    ...nextSettings,
    socialLinks: {
      ...db.settings.socialLinks,
      ...(nextSettings.socialLinks ?? {}),
    },
  };

  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Super Admin",
    entityType: "Settings",
    entityId: "general",
    action: "Updated General Settings",
    summary: `Updated website settings (${db.settings.websiteName}).`,
  });
  saveDb(db);
  return ok({ settings: db.settings });
}
