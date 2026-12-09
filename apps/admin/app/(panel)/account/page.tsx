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
        <p className="mb-5 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
          Your password was set by an administrator. Please choose your own password to continue.
        </p>
      )}
      <PasswordForm />
    </>
  );
}
