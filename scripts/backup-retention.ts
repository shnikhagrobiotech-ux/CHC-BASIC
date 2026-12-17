import fs from "node:fs";
import path from "node:path";
import { prisma } from "../src/lib/prisma";

const DAILY_KEEP = Math.max(1, Number(process.env.BACKUP_DAILY_KEEP ?? 7));
const WEEKLY_KEEP = Math.max(0, Number(process.env.BACKUP_WEEKLY_KEEP ?? 4));
const MONTHLY_KEEP = Math.max(0, Number(process.env.BACKUP_MONTHLY_KEEP ?? 3));

async function runBackup() {
  const root = process.cwd();
  const backupsRoot = path.join(root, "backups");
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const now = new Date();
  const tier =
    now.getUTCDate() === 1 && MONTHLY_KEEP > 0
      ? "monthly"
      : now.getUTCDay() === 0 && WEEKLY_KEEP > 0
        ? "weekly"
        : "daily";

  const tierDir = path.join(backupsRoot, tier);
  const targetDir = path.join(tierDir, `backup-${stamp}`);
  fs.mkdirSync(targetDir, { recursive: true });

  // Use SQLite VACUUM INTO for a transactionally consistent online backup snapshot
  const destDb = path.join(targetDir, "chc.db");
  const escapedDest = destDb.replace(/'/g, "''");
  try {
    await prisma.$executeRawUnsafe(`VACUUM INTO '${escapedDest}';`);
  } catch {
    // Fallback to file copy if VACUUM INTO is unsupported in current environment
    const srcDb = path.join(root, "prisma", "chc.db");
    if (fs.existsSync(srcDb)) {
      fs.copyFileSync(srcDb, destDb);
    }
  }

  // Backup uploaded media
  const uploadsDir = path.join(root, "public", "uploads");
  if (fs.existsSync(uploadsDir)) {
    const destUploads = path.join(targetDir, "uploads");
    fs.mkdirSync(destUploads, { recursive: true });
    for (const entry of fs.readdirSync(uploadsDir)) {
      if (entry === ".gitkeep") continue;
      const src = path.join(uploadsDir, entry);
      if (fs.statSync(src).isFile()) {
        fs.copyFileSync(src, path.join(destUploads, entry));
      }
    }
  }

  // Enforce configurable retention per tier
  const keepMap: Record<string, number> = {
    daily: DAILY_KEEP,
    weekly: WEEKLY_KEEP,
    monthly: MONTHLY_KEEP,
  };
  const limit = keepMap[tier] ?? DAILY_KEEP;
  const entries = fs
    .readdirSync(tierDir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name.startsWith("backup-"))
    .map((d) => d.name)
    .sort()
    .reverse();

  for (const oldDir of entries.slice(limit)) {
    fs.rmSync(path.join(tierDir, oldDir), { recursive: true, force: true });
  }

  console.log(
    JSON.stringify({
      status: "ok",
      tier,
      path: targetDir,
      retainedCount: Math.min(entries.length, limit),
    })
  );
}

runBackup()
  .catch((err) => {
    const logDir = path.join(process.cwd(), "logs");
    fs.mkdirSync(logDir, { recursive: true });
    fs.appendFileSync(
      path.join(logDir, "backup-failures.log"),
      `[${new Date().toISOString()}] Backup failed: ${err instanceof Error ? err.message : String(err)}\n`
    );
    console.error("Backup failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
