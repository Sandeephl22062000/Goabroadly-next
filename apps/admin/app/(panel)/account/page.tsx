import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { requireUser } from "@/lib/session";
import { PasswordForm } from "./password-form";

export const metadata: Metadata = { title: "My account" };

export default async function Account() {
  const me = await requireUser(undefined, { allowPasswordChange: true });
  return (
    <>
      <PageHeader title="My account" description={`${me.name} · ${me.email} · ${me.role === "SUPER_ADMIN" ? "Super admin" : "Editor"}`} />
      {me.mustChangePassword && (
        <p className="mb-5 rounded-xl border border-warn/40 bg-warn-bg p-3.5 text-sm text-warn" role="alert">
          Your password was set by an administrator. Please choose your own password to continue.
        </p>
      )}
      <PasswordForm />
    </>
  );
}
