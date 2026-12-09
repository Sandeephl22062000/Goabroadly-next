import "server-only";
import { createHash } from "node:crypto";
import bcrypt from "bcryptjs";
import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { isRateLimited, pruneRateLimits, rateLimit, resetRateLimit } from "@ga/db/rate-limit";
import { authConfig } from "./auth.config";
import { prisma } from "./db";
import { env } from "./env";

const credentials = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
  password: z.string().min(1).max(200),
});

// a real hash of a random string, so a sign-in for an unknown email takes as long as one for a real account
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password-" + Math.random(), 12);

class TooManyAttempts extends CredentialsSignin {
  override code = "too_many_attempts";
}

const ipOf = (req: Request) => req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
const hash = (s: string) => createHash("sha256").update(`${env().IP_HASH_SALT}:${s}`).digest("hex").slice(0, 32);

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: { label: "Email", type: "email" }, password: { label: "Password", type: "password" } },
      async authorize(raw, request) {
        const parsed = credentials.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        const ip = hash(ipOf(request));

        // failed sign-ins only: 5 per account and connection, and 30 per connection, every 15 minutes
        // (successful ones don't count, so colleagues sharing an office connection can't lock each other out)
        const limits = [[`login:${hash(email)}:${ip}`, 5], [`login-ip:${ip}`, 30]] as const;
        if ((await Promise.all(limits.map(([k, n]) => isRateLimited(k, n)))).some(Boolean)) throw new TooManyAttempts();

        const user = await prisma.user.findUnique({ where: { email } });
        const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
        if (!user || !ok || !user.isActive) {
          await Promise.all(limits.map(([k, n]) => rateLimit(k, n, 15 * 60_000)));
          return null;
        }

        await resetRateLimit(limits[0][0]);
        void pruneRateLimits().catch(() => undefined); // tidy up expired counters now and then
        await prisma.$transaction([
          prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } }),
          prisma.auditLog.create({ data: { userId: user.id, action: "login", entityType: "User", entityId: user.id, summary: `${user.name} signed in`, ip } }),
        ]);
        return { id: user.id, name: user.name, email: user.email, role: user.role, tokenVersion: user.tokenVersion };
      },
    }),
  ],
});
