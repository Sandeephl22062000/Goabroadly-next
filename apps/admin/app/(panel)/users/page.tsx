import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { UsersManager } from "./users-manager";

export const metadata: Metadata = { title: "Users" };

export default async function Users() {
  const me = await requireUser("SUPER_ADMIN");
  const users = await prisma.user.findMany({
    orderBy: [{ isActive: "desc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, isActive: true, mustChangePassword: true, lastLoginAt: true, createdAt: true },
  });
  return (
    <>
      <PageHeader title="Users" description="Who can sign in to this admin. Editors manage content, enquiries and bookings; super admins also manage users and can delete requests." />
      <UsersManager meId={me.id} users={users.map(u => ({ ...u, lastLoginAt: u.lastLoginAt?.toISOString() ?? null, createdAt: u.createdAt.toISOString() }))} />
    </>
  );
}
