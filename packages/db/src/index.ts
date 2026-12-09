// @ga/db: the one PrismaClient both apps use. Import it only from server code (data layers, route handlers,
// server actions); each app adds its own `server-only` guard around it.
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as { gaPrisma?: PrismaClient };

// one client per process (Next.js dev reloads modules, which would otherwise open a new pool each time)
export const prisma: PrismaClient =
  globalForPrisma.gaPrisma ?? new PrismaClient({ log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"] });

if (process.env.NODE_ENV !== "production") globalForPrisma.gaPrisma = prisma;

export * from "@prisma/client";
