import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { NextRequest } from "next/server";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/store";

export async function GET() {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const db = getDb();
  return ok({ preferences: db.preferences });
}

export async function POST(request: NextRequest) {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return fail("Invalid preferences payload", 400);
  }
  const db = getDb();
  db.preferences = {
    whatsapp: Boolean(body.whatsapp ?? db.preferences.whatsapp),
    sms: Boolean(body.sms ?? db.preferences.sms),
    email: Boolean(body.email ?? db.preferences.email),
    push: Boolean(body.push ?? db.preferences.push),
    creditAlerts: Boolean(body.creditAlerts ?? db.preferences.creditAlerts),
  };
  saveDb(db);
  return ok({ preferences: db.preferences });
}
