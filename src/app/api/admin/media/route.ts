import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, generateId, getDb, saveDb } from "@/lib/store";
import type { MediaAsset } from "@/lib/types";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const ALLOWED_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
};
const MAX_BYTES = 2 * 1024 * 1024; // 2MB safe upload limit

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ media: db.media });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return fail("Expected multipart/form-data upload.", 400);
  }

  const file = formData.get("file");
  const altText = String(formData.get("altText") ?? "").trim() || "Credit Help Center image asset";

  if (!(file instanceof File)) {
    return fail("Please attach an image file.", 400);
  }
  const ext = ALLOWED_MIME[file.type];
  if (!ext) {
    return fail("Only PNG, JPG, and WebP images are permitted.", 400, "UNSUPPORTED_MEDIA_TYPE");
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return fail("Image size must be greater than 0 and under 2 MB.", 400, "FILE_TOO_LARGE");
  }

  const safeBase = file.name
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "upload";
  const filename = `${safeBase}-${crypto.randomBytes(4).toString("hex")}.${ext}`;

  const buffer = Buffer.from(await file.arrayBuffer());
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);

  const db = getDb();
  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const asset: MediaAsset = {
    id: generateId("med"),
    url: `/uploads/${filename}`,
    filename,
    altText,
    mimeType: file.type,
    sizeBytes: file.size,
    uploadedBy: guard.session.displayName ?? "Admin",
    createdAt: todayStr,
  };

  db.media.unshift(asset);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Media",
    entityId: asset.id,
    action: "Uploaded Media",
    summary: `Uploaded ${asset.filename} (${Math.round(asset.sizeBytes / 1024)} KB).`,
  });
  saveDb(db);
  return ok({ asset, media: db.media });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.media.findIndex((m) => m.id === id);
  if (idx === -1) {
    return fail("Media asset not found.", 404);
  }
  if (typeof body?.altText === "string" && body.altText.trim()) {
    db.media[idx].altText = body.altText.trim();
  }
  saveDb(db);
  return ok({ asset: db.media[idx], media: db.media });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const db = getDb();
  const target = db.media.find((m) => m.id === id);
  if (!target) {
    return fail("Media asset not found.", 404);
  }
  if (target.url === "/credit-help-center-logo.jpg" || target.url === db.settings.logoUrl) {
    return fail("Primary site logo cannot be deleted while active in settings.", 400);
  }

  // Safe reference check across active banners/services
  const inUse =
    db.banners.some((b) => b.desktopImage === target.url || b.mobileImage === target.url) ||
    db.services.some((s) => s.featuredImage === target.url);
  if (inUse) {
    return fail(
      "Cannot delete media currently referenced by an active service or banner. Update references first.",
      409,
      "MEDIA_IN_USE"
    );
  }

  if (target.url.startsWith("/uploads/")) {
    const filePath = path.join(UPLOAD_DIR, path.basename(target.url));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }

  db.media = db.media.filter((m) => m.id !== id);
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "Admin",
    entityType: "Media",
    entityId: id,
    action: "Deleted Media",
    summary: `Removed ${target.filename}.`,
  });
  saveDb(db);
  return ok({ deletedId: id, media: db.media });
}
