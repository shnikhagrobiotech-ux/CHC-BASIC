import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { NextRequest } from "next/server";
import { fail, getSessionFromCookies, ok } from "@/lib/auth";
import { getDb, saveDb } from "@/lib/store";

export async function POST(request: NextRequest) {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("pb-access-token is required", 401, "passAuthenticationException");
  }
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return fail("Invalid profile update payload", 400);
  }
  const db = getDb();
  db.customer = {
    ...db.customer,
    firstName: String(body.firstName ?? db.customer.firstName).trim() || db.customer.firstName,
    lastName: String(body.lastName ?? db.customer.lastName).trim() || db.customer.lastName,
    emailId: String(body.emailId ?? db.customer.emailId).trim() || db.customer.emailId,
    city: String(body.city ?? db.customer.city).trim() || db.customer.city,
    pincode: String(body.pincode ?? db.customer.pincode).trim() || db.customer.pincode,
    employerName: String(body.employerName ?? db.customer.employerName).trim() || db.customer.employerName,
    monthlyIncome: Number(body.monthlyIncome ?? db.customer.monthlyIncome) || db.customer.monthlyIncome,
    employmentTypeId:
      body.employmentTypeId === "1" || body.employmentTypeId === "2" || body.employmentTypeId === "3"
        ? body.employmentTypeId
        : db.customer.employmentTypeId,
  };
  saveDb(db);
  return ok({ customer: db.customer });
}
