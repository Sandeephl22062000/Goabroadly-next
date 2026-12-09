"use server";
// User management (super admins only). A temporary password set here must be changed at the next sign-in.
import bcrypt from "bcryptjs";
import { z } from "zod";
import { ActionError, diffOf, mutate, type ActionResult, type Tx } from "@/lib/actions";
import { passwordSchema } from "@/lib/passwords";

const role = z.enum(["SUPER_ADMIN", "EDITOR"]);
const email = z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address"));
const name = z.string().trim().min(1, "Required").max(100);

const createSchema = z.object({ name, email, role, password: passwordSchema });
const updateSchema = z.object({ id: z.string().min(1), name, role, isActive: z.boolean() });
const resetSchema = z.object({ id: z.string().min(1), password: passwordSchema });

async function assertAnotherSuperAdmin(tx: Tx, exceptId: string) {
  const others = await tx.user.count({ where: { role: "SUPER_ADMIN", isActive: true, id: { not: exceptId } } });
  if (others === 0) throw new ActionError("There must always be at least one active super admin.");
}

export async function createUser(input: z.input<typeof createSchema>): Promise<ActionResult> {
  return mutate({
    role: "SUPER_ADMIN", schema: createSchema, input, tags: [],
    run: async (d, { tx }) => {
      const u = await tx.user.create({ data: { name: d.name, email: d.email, role: d.role, passwordHash: await bcrypt.hash(d.password, 12), mustChangePassword: true } });
      return { data: null, message: `${d.name} can now sign in`, audit: { action: "create", entityType: "User", entityId: u.id, summary: `Added user ${d.name} (${d.email}) as ${d.role === "SUPER_ADMIN" ? "super admin" : "editor"}` } };
    },
  });
}

export async function updateUser(input: z.input<typeof updateSchema>): Promise<ActionResult> {
  return mutate({
    role: "SUPER_ADMIN", schema: updateSchema, input, tags: [],
    run: async (d, { tx, user: me }) => {
      const before = await tx.user.findUniqueOrThrow({ where: { id: d.id } });
      if (d.id === me.id && (d.role !== before.role || !d.isActive)) throw new ActionError("You can't change your own role or deactivate yourself. Ask another super admin.");
      if (before.role === "SUPER_ADMIN" && before.isActive && (d.role !== "SUPER_ADMIN" || !d.isActive)) await assertAnotherSuperAdmin(tx, d.id);
      // a role change or deactivation ends that person's sessions
      const endSessions = d.role !== before.role || d.isActive !== before.isActive;
      const after = await tx.user.update({ where: { id: d.id }, data: { name: d.name, role: d.role, isActive: d.isActive, ...(endSessions ? { tokenVersion: { increment: 1 } } : {}) } });
      return { data: null, message: `${d.name} saved`, audit: { action: "update", entityType: "User", entityId: d.id, summary: `Edited user ${d.name}`, diff: diffOf(before, after) } };
    },
  });
}

export async function resetPassword(input: z.input<typeof resetSchema>): Promise<ActionResult> {
  return mutate({
    role: "SUPER_ADMIN", schema: resetSchema, input, tags: [],
    run: async ({ id, password }, { tx, user: me }) => {
      if (id === me.id) throw new ActionError("Change your own password on the My account page.");
      const u = await tx.user.update({
        where: { id },
        data: { passwordHash: await bcrypt.hash(password, 12), mustChangePassword: true, tokenVersion: { increment: 1 } },
        select: { name: true },
      });
      return { data: null, message: `Password reset. ${u.name} must choose a new one at the next sign-in.`, audit: { action: "password", entityType: "User", entityId: id, summary: `Reset the password of ${u.name}` } };
    },
  });
}

/** Removes an account for good. Their posts and activity stay, without an author name. */
export async function deleteUser(input: { id: string }): Promise<ActionResult> {
  return mutate({
    role: "SUPER_ADMIN", schema: z.object({ id: z.string().min(1) }), input, tags: [],
    run: async ({ id }, { tx, user: me }) => {
      if (id === me.id) throw new ActionError("You can't delete your own account. Ask another super admin.");
      const u = await tx.user.findUniqueOrThrow({ where: { id }, select: { name: true, email: true, role: true, isActive: true } });
      if (u.role === "SUPER_ADMIN" && u.isActive) await assertAnotherSuperAdmin(tx, id);
      await tx.user.delete({ where: { id } });
      return { data: null, message: `${u.name} deleted`, audit: { action: "delete", entityType: "User", entityId: id, summary: `Deleted user ${u.name} (${u.email})` } };
    },
  });
}
