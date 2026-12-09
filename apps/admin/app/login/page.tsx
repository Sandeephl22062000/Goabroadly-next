import type { Metadata } from "next";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-screen place-items-center p-4">
      <div className="w-full max-w-sm rounded-xl border bg-background p-8 shadow-sm">
        <img src="/logo.webp" alt="GoAbroadly" width={160} height={35} className="mb-6 h-8 w-auto" />
        <h1 className="text-xl font-semibold">Sign in to the admin</h1>
        <p className="mb-6 mt-1 text-sm text-muted-foreground">Manage services, countries, the blog, FAQs and requests.</p>
        <LoginForm />
      </div>
    </main>
  );
}
