import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, generateId, getDb, saveDb } from "@/lib/store";
import type { BannerItem } from "@/lib/types";

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({
    banners: [...db.banners].sort((a, b) => a.displayOrder - b.displayOrder),
  });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const title = String(body?.title ?? "").trim();
  if (!title) {
    return fail("Banner title is required.", 400);
  }

  const db = getDb();
  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const banner: BannerItem = {
    id: generateId("ban"),
    eyebrow: String(body?.eyebrow ?? "Featured Announcement").trim(),
    title,
    description: String(body?.description ?? "").trim(),
    desktopImage: String(body?.desktopImage ?? "/credit-help-center-logo.jpg").trim(),
    mobileImage: String(body?.mobileImage ?? body?.desktopImage ?? "/credit-help-center-logo.jpg").trim(),
    ctaLabel: String(body?.ctaLabel ?? "Learn More").trim(),
    destinationUrl: String(body?.destinationUrl ?? "/enquiry").trim(),
    highlights: Array.isArray(body?.highlights)
      ? body.highlights.map((h: unknown) => String(h).trim()).filter(Boolean)
      : ["Transparent terms", "Callback support"],
    displayOrder: Number(body?.displayOrder) || db.banners.length + 1,
    active: body?.active !== false,
    updatedAt: todayStr,
  };

  db.banners.push(banner);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Banner",
    entityId: banner.id,
    action: "Created Banner",
    summary: `Added banner "${banner.title}" (active=${banner.active}).`,
  });
  saveDb(db);
  return ok({ banner, banners: db.banners });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.banners.findIndex((b) => b.id === id);
  if (idx === -1) {
    return fail("Banner not found.", 404);
  }

  const current = db.banners[idx];
  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  db.banners[idx] = {
    ...current,
    eyebrow: typeof body?.eyebrow === "string" ? body.eyebrow.trim() : current.eyebrow,
    title: typeof body?.title === "string" && body.title.trim() ? body.title.trim() : current.title,
    description: typeof body?.description === "string" ? body.description.trim() : current.description,
    desktopImage: typeof body?.desktopImage === "string" ? body.desktopImage.trim() : current.desktopImage,
    mobileImage: typeof body?.mobileImage === "string" ? body.mobileImage.trim() : current.mobileImage,
    ctaLabel: typeof body?.ctaLabel === "string" ? body.ctaLabel.trim() : current.ctaLabel,
    destinationUrl: typeof body?.destinationUrl === "string" ? body.destinationUrl.trim() : current.destinationUrl,
    highlights: Array.isArray(body?.highlights) ? body.highlights : current.highlights,
    displayOrder:
      body?.displayOrder !== undefined ? Number(body.displayOrder) || current.displayOrder : current.displayOrder,
    active: typeof body?.active === "boolean" ? body.active : current.active,
    updatedAt: todayStr,
  };

  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Banner",
    entityId: id,
    action: "Updated Banner",
    summary: `Updated banner "${db.banners[idx].title}" (active=${db.banners[idx].active}).`,
  });
  saveDb(db);
  return ok({ banner: db.banners[idx], banners: db.banners });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const db = getDb();
  const target = db.banners.find((b) => b.id === id);
  if (!target) {
    return fail("Banner not found.", 404);
  }
  db.banners = db.banners.filter((b) => b.id !== id);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Banner",
    entityId: id,
    action: "Deleted Banner",
    summary: `Deleted banner "${target.title}".`,
  });
  saveDb(db);
  return ok({ deletedId: id, banners: db.banners });
}
