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
  const unread = await prisma.inquiry.count({ where: { status: "NEW" } });
  return (
    <div className="flex min-h-screen">
      <Sidebar role={user.role} unread={unread} webUrl={env().WEB_URL} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar name={user.name} email={user.email} role={user.role} />
        <main className="mx-auto w-full max-w-6xl flex-1 px-6 py-8">{children}</main>
      </div>
    </div>
  );
}
