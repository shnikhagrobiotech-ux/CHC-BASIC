import { NextRequest } from "next/server";
import { getAdminSessionFromCookies, ok } from "@/lib/auth";
import { getPublicSitePayload } from "@/lib/public-site";

export async function GET(request: NextRequest) {
  const wantsPreview = request.nextUrl.searchParams.get("preview") === "1";
  let allowPreview = false;
  if (wantsPreview) {
    const adminSession = await getAdminSessionFromCookies();
    allowPreview = Boolean(adminSession);
  }
  return ok(await getPublicSitePayload(allowPreview));
}
