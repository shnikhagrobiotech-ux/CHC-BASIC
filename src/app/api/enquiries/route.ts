import { NextRequest } from "next/server";
import { checkRateLimit, fail, ok } from "@/lib/auth";
import { appendAuditLog, getDb, saveDb } from "@/lib/store";
import type { EnquiryRecord } from "@/lib/types";

export async function POST(request: NextRequest) {
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(`public-enquiry:${clientIp}`, 20, 60_000)) {
    return fail(
      "Too many enquiry submissions. Please wait a minute and try again.",
      429,
      "RATE_LIMITED"
    );
  }

  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") {
    return fail("Invalid enquiry request.", 400);
  }

  // Enforce V1 privacy restriction: reject sensitive document fields in public enquiry payloads
  if (
    body.panCard !== undefined ||
    body.aadhaar !== undefined ||
    body.aadhaarNumber !== undefined ||
    body.bankStatement !== undefined
  ) {
    return fail(
      "Do not submit PAN, Aadhaar, or bank statements on public enquiry forms.",
      400,
      "SENSITIVE_FIELD_DISALLOWED"
    );
  }

  const fullName = String(body.fullName ?? "").trim();
  const mobileNo = String(body.mobileNo ?? "").replace(/\D/g, "");
  const email = String(body.email ?? "").trim();
  const city = String(body.city ?? "").trim() || "Gurugram";
  const interestedService =
    String(body.interestedService ?? "General Enquiry").trim() || "General Enquiry";
  const message = String(body.message ?? "").trim().slice(0, 600);
  const consent = Boolean(body.consent);
  const source = String(body.source ?? "Website Enquiry Form").trim().slice(0, 80);

  if (fullName.length < 2) {
    return fail("Please enter your full name.", 400, "INVALID_NAME");
  }
  if (mobileNo.length !== 10) {
    return fail("Please enter a valid 10-digit mobile number.", 400, "INVALID_MOBILE");
  }
  if (!email.includes("@") || !email.includes(".")) {
    return fail("Please enter a valid email address.", 400, "INVALID_EMAIL");
  }
  if (!consent) {
    return fail("Consent to contact you regarding your enquiry is required.", 400, "CONSENT_REQUIRED");
  }

  const db = getDb();
  const nowStr = new Date().toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const referenceNo = `CHCENQ-${Math.floor(1000 + Math.random() * 8999)}`;

  const enquiry: EnquiryRecord = {
    id: `ENQ-${Math.floor(600 + Math.random() * 399)}`,
    referenceNo,
    fullName,
    mobileNo,
    email,
    city,
    interestedService,
    message,
    consent: true,
    source,
    status: "New",
    followUpDate: "",
    internalNotes: "",
    assignedStaff: "Unassigned",
    createdAt: nowStr,
    updatedAt: nowStr,
  };

  db.enquiries.unshift(enquiry);

  // Also ensure customer appears in Registered / Known Customers if not already present
  if (!db.customers.some((c) => c.mobileNo === mobileNo)) {
    db.customers.unshift({
      id: `cust_enq_${Math.floor(1000 + Math.random() * 8999)}`,
      fullName,
      mobileNo,
      emailId: email,
      city,
      employmentType: "Salaried",
      registeredAt: nowStr,
      source: "Enquiry",
      status: "Active",
    });
  }

  appendAuditLog(db, {
    actor: "Public Visitor",
    entityType: "Enquiry",
    entityId: enquiry.referenceNo,
    action: "Enquiry Submitted",
    summary: `${fullName} (${city}) enquired about ${interestedService} via ${source}.`,
  });
  saveDb(db);

  return ok({
    enquiry,
    message: "Your callback enquiry has been submitted.",
  });
}
