import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const targetDir = path.join(root, "backups", `backup-${stamp}`);
fs.mkdirSync(targetDir, { recursive: true });

const dbFile = path.join(root, "prisma", "chc.db");
if (fs.existsSync(dbFile)) {
  fs.copyFileSync(dbFile, path.join(targetDir, "chc.db"));
}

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

console.log(`Backup written to ${targetDir}`);
