import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { checkPersistentRateLimit, fail, getClientIp, ok, validateCsrfOrigin } from "@/lib/auth";
import { sha256Hex } from "@/lib/crypto-mfa";
import { ensureDatabaseReady, formatDisplayDate, writeAuditLog } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

function stripHtmlAndControl(raw: string): string {
  return raw
    .replace(/<[^>]*>/g, "")
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) {
    return fail("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  }
  const clientIp = getClientIp(request);
  if (!(await checkPersistentRateLimit(`public-enquiry:${clientIp}`, 20, 60_000))) {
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

  // Honeypot spam protection: real users never fill hidden "website" / "companyUrl" trap fields
  if (
    (typeof body.website === "string" && body.website.trim().length > 0) ||
    (typeof body.honeypot === "string" && body.honeypot.trim().length > 0)
  ) {
    return fail("Spam submission rejected.", 400, "SPAM_REJECTED");
  }

  // Reject unrelated document upload payloads on public enquiry forms
  if (
    body.bankStatement !== undefined ||
    body.creditReport !== undefined
  ) {
    return fail(
      "Do not submit bank statements or credit reports on public enquiry forms.",
      400,
      "SENSITIVE_FIELD_DISALLOWED"
    );
  }

  const fullName = stripHtmlAndControl(String(body.fullName ?? "")).slice(0, 100);
  const mobileNo = String(body.mobileNo ?? "").replace(/\D/g, "");
  const email = stripHtmlAndControl(String(body.email ?? "")).slice(0, 120);
  const city = stripHtmlAndControl(String(body.city ?? "")).slice(0, 60);
  const panNumber = String(body.panNumber ?? body.panCard ?? "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 10);
  const aadhaarNumber = String(body.aadhaarNumber ?? body.aadhaar ?? "")
    .replace(/\D/g, "")
    .slice(0, 12);
  const interestedService =
    stripHtmlAndControl(String(body.interestedService ?? "General Enquiry")).slice(0, 100) ||
    "General Enquiry";
  const message = stripHtmlAndControl(String(body.message ?? "")).slice(0, 600);
  const consent = Boolean(body.consent);
  const promoConsent = Boolean(body.promoConsent);
  const consentPolicyVersion =
    stripHtmlAndControl(String(body.consentPolicyVersion ?? "v1.0-2026-12")).slice(0, 32) ||
    "v1.0-2026-12";
  const sourcePage = stripHtmlAndControl(String(body.source ?? "Website Enquiry Form")).slice(0, 120);
  const referrer = stripHtmlAndControl(
    String(body.referrer ?? request.headers.get("referer") ?? "")
  ).slice(0, 200);
  const utmSource = stripHtmlAndControl(String(body.utmSource ?? "")).slice(0, 80);
  const utmMedium = stripHtmlAndControl(String(body.utmMedium ?? "")).slice(0, 80);
  const utmCampaign = stripHtmlAndControl(String(body.utmCampaign ?? "")).slice(0, 80);
  const utmTerm = stripHtmlAndControl(String(body.utmTerm ?? "")).slice(0, 80);
  const utmContent = stripHtmlAndControl(String(body.utmContent ?? "")).slice(0, 80);

  if (fullName.length < 2) {
    return fail("Please enter your full name.", 400, "INVALID_NAME");
  }
  if (mobileNo.length !== 10) {
    return fail("Please enter a valid 10-digit mobile number.", 400, "INVALID_MOBILE");
  }
  if (city.length < 2) {
    return fail("Please enter your city.", 400, "INVALID_CITY");
  }
  if (!/^[A-Z]{5}[0-9]{4}[A-Z]$/.test(panNumber)) {
    return fail(
      "Please enter a valid 10-character PAN number (e.g. ABCDE1234F).",
      400,
      "INVALID_PAN"
    );
  }
  if (!/^[0-9]{12}$/.test(aadhaarNumber)) {
    return fail(
      "Please enter a valid 12-digit Aadhaar number.",
      400,
      "INVALID_AADHAAR"
    );
  }
  if (email && (!email.includes("@") || !email.includes("."))) {
    return fail("Please enter a valid email address.", 400, "INVALID_EMAIL");
  }
  if (!consent) {
    return fail("Consent to contact you regarding your enquiry is required.", 400, "CONSENT_REQUIRED");
  }

  await ensureDatabaseReady();

  // Duplicate submission protection: reject identical mobile + service within 10 minutes
  const submissionHash = sha256Hex(`${mobileNo}:${interestedService.toLowerCase()}`);
  const tenMinutesAgo = new Date(Date.now() - 10 * 60 * 1000);
  const duplicate = await prisma.enquiry.findFirst({
    where: {
      mobileNo,
      submissionHash,
      createdAt: { gte: tenMinutesAgo },
    },
  });
  if (duplicate) {
    return fail(
      `An enquiry for ${interestedService} with reference ${duplicate.referenceNo} was already submitted recently.`,
      409,
      "DUPLICATE_ENQUIRY"
    );
  }

  const referenceNo = `CHCENQ-${crypto.randomInt(10000, 99999)}`;

  const result = await prisma.$transaction(async (tx) => {
    const customer = await tx.customer.upsert({
      where: { mobileNo },
      create: {
        fullName,
        mobileNo,
        emailId: email,
        city,
        source: "Enquiry",
        status: "Active",
      },
      update: {
        fullName,
        ...(email ? { emailId: email } : {}),
        city,
      },
    });

    const enquiry = await tx.enquiry.create({
      data: {
        referenceNo,
        customerId: customer.id,
        fullName,
        mobileNo,
        email,
        city,
        panNumber,
        aadhaarNumber,
        interestedService,
        message,
        consent: true,
        consentAt: new Date(),
        consentPolicyVersion,
        promoConsent,
        sourcePage,
        referrer,
        utmSource,
        utmMedium,
        utmCampaign,
        utmTerm,
        utmContent,
        status: "New",
        assignedStaff: "Unassigned",
        submissionHash,
      },
    });

    return enquiry;
  });

  await writeAuditLog({
    actor: "Public Visitor",
    entityType: "Enquiry",
    entityId: result.referenceNo,
    action: "Enquiry Submitted",
    summary: `${fullName} (${city}) enquired about ${interestedService} via ${sourcePage}.`,
    ipAddress: clientIp,
  });

  return ok({
    enquiry: {
      id: result.id,
      referenceNo: result.referenceNo,
      fullName: result.fullName,
      mobileNo: result.mobileNo,
      email: result.email,
      city: result.city,
      panNumber: result.panNumber
        ? `${result.panNumber.slice(0, 2)}******${result.panNumber.slice(-2)}`
        : "",
      aadhaarNumber: result.aadhaarNumber
        ? `********${result.aadhaarNumber.slice(-4)}`
        : "",
      interestedService: result.interestedService,
      message: result.message,
      consent: result.consent,
      source: result.sourcePage,
      status: result.status,
      followUpDate: result.followUpDate,
      internalNotes: result.internalNotes,
      assignedStaff: result.assignedStaff,
      createdAt: formatDisplayDate(result.createdAt),
      updatedAt: formatDisplayDate(result.updatedAt),
    },
    message: "Your callback enquiry has been submitted.",
  });
}
