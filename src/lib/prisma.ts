import { PrismaClient } from "@prisma/client";
import { validateEnv } from "./env";

declare global {
  var __chcPrisma: PrismaClient | undefined;
  var __chcSqliteWalConfigured: boolean | undefined;
}

function createPrismaClient(): PrismaClient {
  validateEnv();
  const client = new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

  if (!globalThis.__chcSqliteWalConfigured) {
    globalThis.__chcSqliteWalConfigured = true;
    // Configure SQLite WAL mode & 5s busy timeout asynchronously on startup
    Promise.all([
      client.$queryRawUnsafe("PRAGMA journal_mode = WAL;"),
      client.$queryRawUnsafe("PRAGMA busy_timeout = 5000;"),
    ]).catch(() => {});
  }

  return client;
}

export const prisma: PrismaClient =
  globalThis.__chcPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__chcPrisma = prisma;
}
