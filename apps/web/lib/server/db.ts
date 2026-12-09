import "server-only";
// the shared Prisma client; importing it through here keeps it out of client bundles
export { prisma } from "@ga/db";
