import { NextRequest } from "next/server";
import { fail, ok, requireAdminFromCookies } from "@/lib/auth";
import { appendAuditLog, computeScoreBand, getDb, saveDb } from "@/lib/store";
import type { BureauType, DisputeFixItem } from "@/lib/types";

function syncDisputeCount(items: DisputeFixItem[]) {
  return items.filter((i) => i.status !== "Fixed").length;
}

export async function GET() {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;
  const db = getDb();
  return ok({ disputeIssues: db.disputeIssues });
}

export async function POST(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const account = String(body?.account ?? "").trim();
  const issue = String(body?.issue ?? "").trim();
  if (!account || !issue) {
    return fail("Account name and issue description are required.", 400);
  }

  const db = getDb();
  const bureau: BureauType = ["CIBIL", "EXPERIAN", "EQUIFAX", "HIGHMARK"].includes(body?.bureau)
    ? body.bureau
    : "CIBIL";

  const fix: DisputeFixItem = {
    id: `disp_${Math.floor(10 + Math.random() * 89)}`,
    bureau,
    customerName: String(body?.customerName ?? "Aarav Sharma").trim() || "Aarav Sharma",
    account,
    issue,
    impact: String(body?.impact ?? "Resolving could add +10 to +15 points").trim(),
    priority: body?.priority || "High",
    status: body?.status || "Open",
    adminNote: String(body?.adminNote ?? "Logged by Admin CreditOps.").trim(),
    updatedAt: "16 Dec 2026",
  };

  db.disputeIssues.items.unshift(fix);
  db.disputeIssues.count = syncDisputeCount(db.disputeIssues.items);
  db.disputeIssues.eligible = db.disputeIssues.count > 0;
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "ScoreFix",
    entityId: fix.id,
    action: "Logged ScoreFix",
    summary: `${fix.bureau} issue on ${fix.account} (${fix.priority} priority).`,
  });
  saveDb(db);

  return ok({ fix, disputeIssues: db.disputeIssues });
}

export async function PATCH(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const body = await request.json().catch(() => null);
  const id = String(body?.id ?? "");
  const db = getDb();
  const idx = db.disputeIssues.items.findIndex((i) => i.id === id);
  if (idx === -1) {
    return fail("Fix item not found.", 404);
  }

  const current = db.disputeIssues.items[idx];
  const nextStatus = body?.status ?? current.status;
  db.disputeIssues.items[idx] = {
    ...current,
    status: nextStatus,
    priority: body?.priority ?? current.priority,
    bureau: body?.bureau ?? current.bureau,
    adminNote: typeof body?.adminNote === "string" ? body.adminNote : current.adminNote,
    updatedAt: "16 Dec 2026",
  };

  // Optionally boost bureau score when resolving a ScoreFix dispute
  if (body?.applyScoreBoost && nextStatus === "Fixed" && current.status !== "Fixed") {
    const b = db.bureaus[db.disputeIssues.items[idx].bureau];
    if (b) {
      b.previousScore = b.score;
      b.score = Math.min(900, b.score + 12);
      b.scoreBand = computeScoreBand(b.score);
      b.reportRefreshDate = "Just now (ScoreFix Applied)";
      b.history[b.history.length - 1] = {
        month: b.history[b.history.length - 1].month,
        score: b.score,
      };
    }
  }

  db.disputeIssues.count = syncDisputeCount(db.disputeIssues.items);
  db.disputeIssues.eligible = db.disputeIssues.count > 0;
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "ScoreFix",
    entityId: id,
    action: body?.applyScoreBoost ? "Resolved ScoreFix (+12 pts)" : "Updated ScoreFix",
    summary: `${current.account}: ${current.status} -> ${nextStatus}.`,
  });
  saveDb(db);

  return ok({ fix: db.disputeIssues.items[idx], disputeIssues: db.disputeIssues });
}

export async function DELETE(request: NextRequest) {
  const guard = await requireAdminFromCookies();
  if (!guard.ok) return guard.response;

  const id = request.nextUrl.searchParams.get("id") ?? "";
  const db = getDb();
  const next = db.disputeIssues.items.filter((i) => i.id !== id);
  if (next.length === db.disputeIssues.items.length) {
    return fail("Fix item not found.", 404);
  }
  db.disputeIssues.items = next;
  db.disputeIssues.count = syncDisputeCount(db.disputeIssues.items);
  db.disputeIssues.eligible = db.disputeIssues.count > 0;
  appendAuditLog(db, {
    actor: guard.session.displayName ?? "CreditOps Admin",
    entityType: "ScoreFix",
    entityId: id,
    action: "Deleted ScoreFix",
    summary: `Removed dispute item ${id}.`,
  });
  saveDb(db);

  return ok({ deletedId: id, disputeIssues: db.disputeIssues });
}
