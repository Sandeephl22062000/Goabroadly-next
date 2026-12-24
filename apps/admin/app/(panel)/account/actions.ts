"use server";
import bcrypt from "bcryptjs";
import { type z } from "zod";
import { ActionError, mutate, type ActionResult } from "@/lib/actions";
import { signOut } from "@/lib/auth";
import { changePasswordSchema } from "@/lib/passwords";
import { assertUser } from "@/lib/session";
import { withBase } from "@/lib/base-path";

export async function logout(): Promise<void> {
  await signOut({ redirectTo: withBase("/login") });
}

/** Changes your own password. Every session (this one too) ends, so you sign in again with the new one. */
export async function changeOwnPassword(input: z.input<typeof changePasswordSchema>): Promise<ActionResult> {
  const me = await assertUser(undefined, { allowPasswordChange: true }).catch(() => null);
  if (!me) return { ok: false, error: "Your session has ended. Please sign in again." };
  const r = await mutate({
    schema: changePasswordSchema, input, tags: [],
    run: async ({ current, next }, { tx }) => {
      const user = await tx.user.findUniqueOrThrow({ where: { id: me.id }, select: { passwordHash: true, name: true } });
      if (!(await bcrypt.compare(current, user.passwordHash))) throw new ActionError("Your current password isn't right.", { current: "Not your current password" });
      await tx.user.update({
        where: { id: me.id },
        data: { passwordHash: await bcrypt.hash(next, 12), mustChangePassword: false, tokenVersion: { increment: 1 } },
      });
      return { data: null, message: "Password changed. Please sign in again.", audit: { action: "password", entityType: "User", entityId: me.id, summary: `${user.name} changed their password` } };
    },
  }, { allowPasswordChange: true });
  if (r.ok) await signOut({ redirectTo: withBase("/login?changed=1") });
  return r;
}
