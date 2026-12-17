import fs from "node:fs";
import path from "node:path";

const backupFolder = process.argv[2];
if (!backupFolder) {
  console.error("Usage: npx tsx scripts/restore-db.ts <backup-folder-path>");
  process.exit(1);
}

const root = process.cwd();
const resolved = path.isAbsolute(backupFolder)
  ? backupFolder
  : path.join(root, backupFolder);

if (!fs.existsSync(resolved)) {
  console.error(`Backup folder not found: ${resolved}`);
  process.exit(1);
}

const dbBackup = path.join(resolved, "chc.db");
if (fs.existsSync(dbBackup)) {
  fs.copyFileSync(dbBackup, path.join(root, "prisma", "chc.db"));
  console.log("Restored prisma/chc.db");
}

const uploadsBackup = path.join(resolved, "uploads");
if (fs.existsSync(uploadsBackup)) {
  const targetUploads = path.join(root, "public", "uploads");
  fs.mkdirSync(targetUploads, { recursive: true });
  for (const file of fs.readdirSync(uploadsBackup)) {
    fs.copyFileSync(path.join(uploadsBackup, file), path.join(targetUploads, file));
  }
  console.log("Restored public/uploads media files");
}
