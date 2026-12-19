import type { ReactNode } from "react";
import { prisma } from "@/lib/db";
import { env } from "@/lib/env";
import { requireUser } from "@/lib/session";
import { Sidebar } from "@/components/admin/sidebar";
import { Topbar } from "@/components/admin/topbar";

// Every admin screen: the signed-in check (against the database, not just the cookie), sidebar and top bar.
export default async function PanelLayout({ children }: { children: ReactNode }) {
  // the pages themselves send a user who must change their password to /account (lib/session.ts)
  const user = await requireUser(undefined, { allowPasswordChange: true });
  const counts = await prisma.inquiry.groupBy({ by: ["type"], where: { status: "NEW" }, _count: true });
  const newOf = (type: "CONTACT" | "CONSULTATION") => counts.find(c => c.type === type)?._count ?? 0;
  const unread = { enquiries: newOf("CONTACT"), bookings: newOf("CONSULTATION") };
  const nav = { role: user.role, unread, webUrl: env().WEB_URL };
  return (
    <div className="flex min-h-screen">
      <Sidebar {...nav} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar name={user.name} email={user.email} {...nav} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
