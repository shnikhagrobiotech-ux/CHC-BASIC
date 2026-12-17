import { NextRequest } from "next/server";
import { fail, ok, requireAdminPermission } from "@/lib/auth";
import {
  publishHomepageContentToDb,
  readHomepageStateFromDb,
  saveHomepageDraftToDb,
  writeAuditLog,
} from "@/lib/db-store";
import { prisma } from "@/lib/prisma";
import type { HomepageContent } from "@/lib/types";

export async function GET() {
  const guard = await requireAdminPermission([
    "homepage.edit",
    "homepage.publish",
    "homepage.rollback",
  ]);
  if (!guard.ok) return guard.response;
  const cmsHomepage = await readHomepageStateFromDb();
  return ok({ cmsHomepage });
}

export async function PUT(request: NextRequest) {
  const guard = await requireAdminPermission("homepage.edit");
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const draft = body?.draft;
  if (!draft || typeof draft !== "object" || !String(draft.heroTitle ?? "").trim()) {
    return fail("Valid draft homepage payload with a hero title is required.", 400);
  }

  const current = await readHomepageStateFromDb();
  const nextDraft: HomepageContent = {
    ...current.draft,
    ...draft,
    updatedAt: new Date().toLocaleString("en-IN"),
  };

  await saveHomepageDraftToDb(nextDraft);
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "CMS",
    entityId: "homepage-draft",
    action: "Saved CMS Draft",
    summary: `Updated homepage draft ("${String(nextDraft.heroTitle).slice(0, 48)}").`,
  });

  const cmsHomepage = await readHomepageStateFromDb();
  return ok({ cmsHomepage });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminPermission(["homepage.publish", "homepage.rollback"]);
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? "");
  const has = (p: string) => guard.session.isSuperAdmin || guard.session.permissions.includes(p);
  if (action === "publish" && !has("homepage.publish")) {
    return fail("Forbidden: Missing homepage.publish permission.", 403, "FORBIDDEN_PERMISSION");
  }
  if (action === "rollback" && !has("homepage.rollback")) {
    return fail("Forbidden: Missing homepage.rollback permission.", 403, "FORBIDDEN_PERMISSION");
  }
  const actor = guard.session.displayName;
  const current = await readHomepageStateFromDb();

  if (action === "publish") {
    const nextContent: HomepageContent = body?.draft
      ? { ...current.draft, ...body.draft, updatedAt: new Date().toLocaleString("en-IN") }
      : { ...current.draft, updatedAt: new Date().toLocaleString("en-IN") };

    await publishHomepageContentToDb(
      nextContent,
      actor,
      String(body?.summary ?? "Published homepage updates").trim()
    );

    await writeAuditLog({
      actor,
      adminUserId: guard.session.adminUserId,
      entityType: "CMS",
      entityId: "homepage",
      action: "Published Homepage",
      summary: `Published live homepage ("${nextContent.heroTitle.slice(0, 48)}").`,
    });

    const cmsHomepage = await readHomepageStateFromDb();
    return ok({ cmsHomepage });
  }

  if (action === "rollback") {
    const revisionId = String(body?.revisionId ?? "");
    const rev = await prisma.homepageRevision.findUnique({ where: { id: revisionId } });
    if (!rev) {
      return fail("Revision not found.", 404);
    }

    const snapshot = JSON.parse(rev.snapshotJson) as HomepageContent;
    await publishHomepageContentToDb(snapshot, actor, `Rollback to ${revisionId}`);

    await writeAuditLog({
      actor,
      adminUserId: guard.session.adminUserId,
      entityType: "CMS",
      entityId: revisionId,
      action: "Rolled Back Homepage",
      summary: `Restored homepage revision ${revisionId}.`,
    });

    const cmsHomepage = await readHomepageStateFromDb();
    return ok({ cmsHomepage });
  }

  return fail("Unsupported CMS action. Use 'publish' or 'rollback'.", 400);
}
