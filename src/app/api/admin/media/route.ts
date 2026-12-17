import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import {
  generatePrefixId,
  readMediaFromDb,
  readSettingsFromDb,
  writeAuditLog,
} from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads");
const ALLOWED_MIME: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/webp": "webp",
};
const MAX_BYTES = 2 * 1024 * 1024; // 2MB safe upload limit

function hasValidImageSignature(buffer: Buffer, ext: string): boolean {
  if (buffer.length < 12) return false;
  if (ext === "png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (ext === "jpg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (ext === "webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const media = await readMediaFromDb();
  return ok({ media });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return fail("Expected multipart/form-data upload.", 400);
  }

  const file = formData.get("file");
  const altText =
    String(formData.get("altText") ?? "").trim() || "Credit Help Center image asset";

  if (!(file instanceof File)) {
    return fail("Please attach an image file.", 400);
  }
  const ext = ALLOWED_MIME[file.type];
  if (!ext) {
    return fail(
      "Only PNG, JPG, and WebP images are permitted.",
      400,
      "UNSUPPORTED_MEDIA_TYPE"
    );
  }
  if (file.size <= 0 || file.size > MAX_BYTES) {
    return fail("Image size must be greater than 0 and under 2 MB.", 400, "FILE_TOO_LARGE");
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  if (!hasValidImageSignature(buffer, ext)) {
    return fail(
      "Uploaded file bytes do not match declared image format.",
      400,
      "INVALID_IMAGE_SIGNATURE"
    );
  }

  const safeBase =
    file.name
      .replace(/\.[^.]+$/, "")
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40) || "upload";
  const filename = `${safeBase}-${crypto.randomBytes(4).toString("hex")}.${ext}`;

  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.writeFileSync(path.join(UPLOAD_DIR, filename), buffer);

  const created = await prisma.mediaAsset.create({
    data: {
      id: generatePrefixId("med"),
      url: `/uploads/${filename}`,
      filename,
      altText,
      mimeType: file.type,
      sizeBytes: file.size,
      uploadedBy: guard.session.displayName,
    },
  });

  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Media",
    entityId: created.id,
    action: "Uploaded Media",
    summary: `Uploaded ${created.filename} (${Math.round(created.sizeBytes / 1024)} KB).`,
  });

  const media = await readMediaFromDb();
  return ok({ asset: media.find((m) => m.id === created.id), media });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const current = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!current) {
    return fail("Media asset not found.", 404);
  }
  if (typeof body?.altText === "string" && body.altText.trim()) {
    await prisma.mediaAsset.update({
      where: { id },
      data: { altText: body.altText.trim() },
    });
  }
  const media = await readMediaFromDb();
  return ok({ asset: media.find((m) => m.id === id), media });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const target = await prisma.mediaAsset.findUnique({ where: { id } });
  if (!target) {
    return fail("Media asset not found.", 404);
  }

  const settings = await readSettingsFromDb();
  if (target.url === "/credit-help-center-logo.jpg" || target.url === settings.logoUrl) {
    return fail("Primary site logo cannot be deleted while active in settings.", 400);
  }

  const [bannerRef, serviceRef, productRef] = await Promise.all([
    prisma.banner.count({
      where: {
        OR: [{ desktopImage: target.url }, { mobileImage: target.url }],
      },
    }),
    prisma.service.count({ where: { featuredImage: target.url } }),
    prisma.financialProduct.count({
      where: {
        OR: [{ productImage: target.url }, { lenderLogo: target.url }],
      },
    }),
  ]);

  if (bannerRef > 0 || serviceRef > 0 || productRef > 0) {
    return fail(
      "Cannot delete media currently referenced by an active service, product, or banner. Update references first.",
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

  await prisma.mediaAsset.delete({ where: { id } });
  await writeAuditLog({
    actor: guard.session.displayName,
    adminUserId: guard.session.adminUserId,
    entityType: "Media",
    entityId: id,
    action: "Deleted Media",
    summary: `Removed ${target.filename}.`,
  });

  const media = await readMediaFromDb();
  return ok({ deletedId: id, media });
}
