import crypto from "node:crypto";
import { NextRequest } from "next/server";
import { fail, getSessionFromCookies, ok, validateCsrfOrigin } from "@/lib/auth";
import { formatDisplayDate } from "@/lib/db-store";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("Authentication required", 401, "CUSTOMER_AUTH_REQUIRED");
  }

  const customer = await prisma.customer.findUnique({
    where: { id: session.customerId },
  });
  if (!customer || customer.status !== "Active") {
    return fail("Customer account not found.", 404);
  }

  // Strict customer-level data isolation: only enquiries & support belonging to this customer
  const [enquiries, supportRequests] = await Promise.all([
    prisma.enquiry.findMany({
      where: {
        OR: [
          { customerId: customer.id },
          ...(customer.emailId && customer.emailVerified ? [{ email: customer.emailId }] : []),
        ],
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.supportRequest.findMany({
      where: { customerId: customer.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  return ok({
    profile: {
      id: customer.id,
      fullName: customer.fullName,
      emailId: customer.emailId ?? "",
      emailVerified: customer.emailVerified,
      mobileNo: customer.mobileNo ?? "",
      mobileVerified: customer.mobileVerified,
      city: customer.city,
      employmentType: customer.employmentType,
      authProvider: customer.authProvider,
      registeredAt: formatDisplayDate(customer.registeredAt),
    },
    preferences: {
      email: customer.prefEmail,
      whatsapp: customer.prefWhatsapp,
      sms: customer.prefSms,
      updates: customer.prefUpdates,
    },
    enquiries: enquiries.map((e) => ({
      id: e.id,
      referenceNo: e.referenceNo,
      interestedService: e.interestedService,
      city: e.city,
      status: e.status,
      followUpDate: e.followUpDate,
      createdAt: formatDisplayDate(e.createdAt),
    })),
    supportRequests: supportRequests.map((s) => ({
      ticketId: s.ticketId,
      category: s.category,
      subject: s.subject,
      message: s.message,
      status: s.status,
      adminReply: s.adminReply || "",
      createdAt: formatDisplayDate(s.createdAt),
    })),
  });
}

export async function PATCH(request: NextRequest) {
  if (!validateCsrfOrigin(request)) {
    return fail("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  }
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("Authentication required", 401, "CUSTOMER_AUTH_REQUIRED");
  }

  const body = await request.json().catch(() => null);
  const current = await prisma.customer.findUnique({ where: { id: session.customerId } });
  if (!current) return fail("Customer account not found.", 404);

  const nextMobile =
    typeof body?.mobileNo === "string"
      ? body.mobileNo.replace(/\D/g, "").slice(0, 10)
      : current.mobileNo;

  const updated = await prisma.customer.update({
    where: { id: current.id },
    data: {
      fullName:
        typeof body?.fullName === "string" && body.fullName.trim().length >= 2
          ? body.fullName.trim().slice(0, 100)
          : current.fullName,
      city:
        typeof body?.city === "string" && body.city.trim()
          ? body.city.trim().slice(0, 60)
          : current.city,
      ...(nextMobile && nextMobile.length === 10 && nextMobile !== current.mobileNo
        ? { mobileNo: nextMobile, mobileVerified: false }
        : {}),
      ...(typeof body?.prefEmail === "boolean" ? { prefEmail: body.prefEmail } : {}),
      ...(typeof body?.prefWhatsapp === "boolean" ? { prefWhatsapp: body.prefWhatsapp } : {}),
      ...(typeof body?.prefSms === "boolean" ? { prefSms: body.prefSms } : {}),
      ...(typeof body?.prefUpdates === "boolean" ? { prefUpdates: body.prefUpdates } : {}),
    },
  });

  return ok({
    profile: {
      id: updated.id,
      fullName: updated.fullName,
      emailId: updated.emailId ?? "",
      emailVerified: updated.emailVerified,
      mobileNo: updated.mobileNo ?? "",
      mobileVerified: updated.mobileVerified,
      city: updated.city,
    },
  });
}

export async function POST(request: NextRequest) {
  if (!validateCsrfOrigin(request)) {
    return fail("Cross-origin request rejected.", 403, "CSRF_ORIGIN_MISMATCH");
  }
  const session = await getSessionFromCookies();
  if (!session) {
    return fail("Authentication required", 401, "CUSTOMER_AUTH_REQUIRED");
  }

  const body = await request.json().catch(() => null);
  const category = String(body?.category ?? "General Enquiry").trim().slice(0, 60);
  const subject = String(body?.subject ?? "").trim().slice(0, 150);
  const message = String(body?.message ?? "").trim().slice(0, 1000);

  if (subject.length < 3 || message.length < 5) {
    return fail("Please enter a subject and detailed support message.", 400);
  }

  const created = await prisma.supportRequest.create({
    data: {
      ticketId: `TKT-${crypto.randomInt(10000, 99999)}`,
      customerId: session.customerId,
      category,
      subject,
      message,
      status: "Open",
    },
  });

  return ok({
    ticket: {
      ticketId: created.ticketId,
      category: created.category,
      subject: created.subject,
      message: created.message,
      status: created.status,
      createdAt: formatDisplayDate(created.createdAt),
    },
  });
}
