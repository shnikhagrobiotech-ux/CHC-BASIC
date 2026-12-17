import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission } from "@/lib/auth";
import { readNavigationFromDb, replaceNavigationInDb, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import type { NavigationConfig } from "@/lib/types";

export async function GET() {
  const guard = await requireAdminPermission("navigation.edit");
  if (!guard.ok) return guard.response;
  const navigation = await readNavigationFromDb();
  return ok({ navigation });
}

export async function PUT(request: NextRequest) {
  const guard = await requireAdminPermission("navigation.edit");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const nav = body?.navigation;
  if (!nav || !Array.isArray(nav.headerMenus) || !Array.isArray(nav.footerColumns)) {
    return fail("Valid navigation payload required.", 400);
  }

  const current = await readNavigationFromDb();
  const nextNav: NavigationConfig = {
    headerMenus: nav.headerMenus,
    footerColumns: nav.footerColumns,
    mobileLinks: Array.isArray(nav.mobileLinks) ? nav.mobileLinks : current.mobileLinks,
  };

  await prisma.$transaction(async (tx) => {
    await replaceNavigationInDb(nextNav, tx);
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Navigation",
    entityId: "site-nav",
    action: "Updated Navigation",
    summary: `Updated header (${nextNav.headerMenus.length} menus) and footer (${nextNav.footerColumns.length} columns).`,
  });

  const navigation = await readNavigationFromDb();
  return ok({ navigation });
}
