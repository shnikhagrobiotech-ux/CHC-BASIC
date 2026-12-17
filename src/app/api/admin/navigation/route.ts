import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ navigation: db.navigation });
}

export async function PUT(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const nav = body?.navigation;
  if (!nav || !Array.isArray(nav.headerMenus) || !Array.isArray(nav.footerColumns)) {
    return fail("Valid navigation payload required.", 400);
  }

  const db = getDb();
  db.navigation = {
    headerMenus: nav.headerMenus,
    footerColumns: nav.footerColumns,
    mobileLinks: Array.isArray(nav.mobileLinks) ? nav.mobileLinks : db.navigation.mobileLinks,
  };
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Navigation",
    entityId: "site-nav",
    action: "Updated Navigation",
    summary: `Updated header (${db.navigation.headerMenus.length} menus) and footer (${db.navigation.footerColumns.length} columns).`,
  });
  saveDb(db);
  return ok({ navigation: db.navigation });
}
