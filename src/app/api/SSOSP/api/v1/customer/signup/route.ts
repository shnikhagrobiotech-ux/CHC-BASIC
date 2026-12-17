import { requireDemoModeOrBlock } from "@/lib/demo-guard";
import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/auth";
import { generateId, getDb, saveDb } from "@/lib/store";

export async function POST(request: NextRequest) {
  const demoBlocked = requireDemoModeOrBlock();
  if (demoBlocked) return demoBlocked;
  const body = await request.json().catch(() => null);

  const fullName = String(body?.fullName ?? "").trim();
  const mobileNo = String(body?.mobileNo ?? "").replace(/\D/g, "");
  const emailId = String(body?.emailId ?? "").trim();
  const panCard = String(body?.panCard ?? "")
    .trim()
    .toUpperCase();
  const city = String(body?.city ?? "Gurugram").trim() || "Gurugram";
  const pincode = String(body?.pincode ?? "122002").replace(/\D/g, "") || "122002";
  const employmentTypeId = ["1", "2", "3"].includes(String(body?.employmentTypeId))
    ? (String(body?.employmentTypeId) as "1" | "2" | "3")
    : "1";
  const monthlyIncome = Number(body?.monthlyIncome) || 75000;
  const productInterest =
    String(body?.productInterest ?? "Free Credit Score Check").trim() ||
    "Free Credit Score Check";
  const consent = Boolean(body?.consent);

  if (fullName.length < 2) {
    return fail("Please enter your full name.", 400, "INVALID_NAME");
  }
  if (mobileNo.length !== 10) {
    return fail("Please enter a valid 10-digit mobile number.", 400, "INVALID_MOBILE");
  }
  if (!emailId.includes("@") || !emailId.includes(".")) {
    return fail("Please enter a valid email address.", 400, "INVALID_EMAIL");
  }
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panCard)) {
    return fail("Please enter a valid 10-character PAN (e.g. AAAAA0000A).", 400, "INVALID_PAN");
  }
  if (!consent) {
    return fail("Please accept the credit bureau soft-enquiry consent to continue.", 400, "CONSENT_REQUIRED");
  }

  const parts = fullName.split(/\s+/);
  const firstName = parts[0];
  const lastName = parts.slice(1).join(" ") || "Kumar";

  const db = getDb();
  db.customer = {
    ...db.customer,
    customerId: generateId("cust_chc"),
    firstName,
    lastName,
    mobileNo,
    emailId,
    panCard,
    city,
    pincode: pincode.slice(0, 6),
    employmentTypeId,
    monthlyIncome,
  };

  const todayStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  // Register customer cleanly without duplicating or dropping earlier signups
  const existingCust = db.customers.find((c) => c.mobileNo === mobileNo);
  const empMap: Record<"1" | "2" | "3", "Salaried" | "Self-Employed Business" | "Self-Employed Professional"> = {
    "1": "Salaried",
    "2": "Self-Employed Business",
    "3": "Self-Employed Professional",
  };
  if (existingCust) {
    existingCust.fullName = fullName;
    existingCust.emailId = emailId;
    existingCust.city = city;
    existingCust.employmentType = empMap[employmentTypeId];
  } else {
    db.customers.unshift({
      id: db.customer.customerId,
      fullName,
      mobileNo,
      emailId,
      city,
      employmentType: empMap[employmentTypeId],
      registeredAt: todayStr,
      source: "Sign Up",
      status: "Active",
    });
  }

  // Record inbound customer lead so operations team can follow up if needed
  db.customerLeads.unshift({
    id: `CL-${Math.floor(400 + Math.random() * 599)}`,
    customerName: fullName,
    mobileNo,
    city,
    productInterest,
    cibilScore: db.bureaus.CIBIL?.score ?? 782,
    monthlyIncome,
    source: "Web Organic",
    assignedTo: "Neha Kapoor",
    stage: "New",
    notes: "Self-registered via Customer Sign Up portal.",
    createdAt: todayStr,
  });

  const visitorId = generateId("vis");
  const otp = "1234";
  db.pendingOtps[visitorId] = {
    otp,
    mobileNo,
    role: "USER",
    expiresAt: Date.now() + 5 * 60 * 1000,
  };
  saveDb(db);

  return ok({
    visitorId,
    mobileNo,
    firstName,
    otpPreview: otp,
    message: "Customer registration recorded. Simulated OTP generated.",
  });
}
