import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ cmsHomepage: db.cmsHomepage });
}

export async function PUT(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const draft = body?.draft;
  if (!draft || typeof draft !== "object" || !String(draft.heroTitle ?? "").trim()) {
    return fail("Valid draft homepage payload with a hero title is required.", 400);
  }

  const db = getDb();
  const nowStr = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  db.cmsHomepage.draft = {
    ...db.cmsHomepage.draft,
    ...draft,
    updatedAt: nowStr,
  };

  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "CMS",
    entityId: "homepage-draft",
    action: "Saved CMS Draft",
    summary: `Updated homepage draft ("${String(db.cmsHomepage.draft.heroTitle).slice(0, 48)}").`,
  });
  saveDb(db);
  return ok({ cmsHomepage: db.cmsHomepage });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? "");
  const db = getDb();
  const actor = guard.session.displayName ?? "Admin";
  const nowStr = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  if (action === "publish") {
    const nextContent = body?.draft
      ? { ...db.cmsHomepage.draft, ...body.draft, updatedAt: nowStr }
      : { ...db.cmsHomepage.draft, updatedAt: nowStr };

    db.cmsHomepage.draft = structuredClone(nextContent);
    db.cmsHomepage.published = structuredClone(nextContent);
    db.cmsHomepage.revisions.unshift({
      id: `REV-${Math.floor(1000 + Math.random() * 8999)}`,
      savedAt: nowStr,
      actor,
      summary: String(body?.summary ?? "Published homepage updates").trim(),
      snapshot: structuredClone(nextContent),
    });
    db.cmsHomepage.revisions = db.cmsHomepage.revisions.slice(0, 20);

    appendAuditLog(db, {
      actor,
      entityType: "CMS",
      entityId: "homepage",
      action: "Published Homepage",
      summary: `Published live homepage ("${nextContent.heroTitle.slice(0, 48)}").`,
    });
    saveDb(db);
    return ok({ cmsHomepage: db.cmsHomepage });
  }

  if (action === "rollback") {
    const revisionId = String(body?.revisionId ?? "");
    const rev = db.cmsHomepage.revisions.find((r) => r.id === revisionId);
    if (!rev) {
      return fail("Revision not found.", 404);
    }
    db.cmsHomepage.draft = structuredClone(rev.snapshot);
    db.cmsHomepage.published = structuredClone(rev.snapshot);
    appendAuditLog(db, {
      actor,
      entityType: "CMS",
      entityId: revisionId,
      action: "Rolled Back Homepage",
      summary: `Restored homepage revision ${revisionId} (${rev.savedAt}).`,
    });
    saveDb(db);
    return ok({ cmsHomepage: db.cmsHomepage });
  }

  return fail("Unsupported CMS action. Use 'publish' or 'rollback'.", 400);
}
