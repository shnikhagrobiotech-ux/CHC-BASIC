import { PrismaClient } from "@prisma/client";
import { validateEnv } from "./env";

declare global {
  var __chcPrisma: PrismaClient | undefined;
}

function createPrismaClient(): PrismaClient {
  validateEnv();
  return new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });
}

export const prisma: PrismaClient =
  globalThis.__chcPrisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalThis.__chcPrisma = prisma;
}
