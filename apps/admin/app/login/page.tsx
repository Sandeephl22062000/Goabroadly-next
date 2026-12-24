import type { Metadata } from "next";
import { BookOpen, Globe2, Inbox, Wrench } from "lucide-react";
import { ThemeToggle } from "@/components/admin/theme";
import { LoginForm } from "./login-form";
import { withBase } from "@/lib/base-path";

export const metadata: Metadata = { title: "Sign in" };

const AREAS = [
  { icon: Wrench, label: "Services" },
  { icon: Globe2, label: "Countries" },
  { icon: BookOpen, label: "Blog" },
  { icon: Inbox, label: "Requests" },
];

export default function LoginPage() {
  return (
    <main className="relative grid min-h-screen place-items-center overflow-hidden p-4">
      {/* the website's orbit rings and glows, decorative only */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/2 size-[760px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary/15" />
        <div className="absolute left-1/2 top-1/2 size-[540px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-glow/20" />
        <div className="absolute left-1/2 top-1/2 size-[420px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-primary/25 blur-[120px]" />
        <div className="absolute bottom-[-120px] right-[-80px] size-[360px] rounded-full bg-brand/15 blur-[110px]" />
      </div>
      <ThemeToggle className="absolute right-4 top-4 sm:right-6 sm:top-6" />

      <div className="relative w-full max-w-[420px] rounded-3xl border bg-card/80 p-8 shadow-lift backdrop-blur-xl sm:p-10">
        <div className="flex items-center justify-between gap-3">
          <img src={withBase("/brand/logo-d.webp")} alt="GoAbroadly" width={480} height={106} className="lg-d h-8 w-auto" />
          <img src={withBase("/brand/logo-l.webp")} alt="GoAbroadly" width={480} height={106} className="lg-l h-8 w-auto" />
          <span className="rounded-full border border-brand/40 bg-brand/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-brand-ink">Admin</span>
        </div>
        <h1 className="mt-8 text-2xl font-semibold">Sign in to the admin</h1>
        <p className="mb-7 mt-1.5 text-sm text-muted-foreground">Manage services, countries, the blog, FAQs and requests.</p>
        <LoginForm />
        <ul className="mt-8 grid grid-cols-4 gap-2 border-t pt-6" aria-label="What you can manage">
          {AREAS.map(a => (
            <li key={a.label} className="grid justify-items-center gap-1.5 rounded-xl border bg-accent px-1 py-2.5 text-[11.5px] text-muted-foreground">
              <a.icon className="size-4 text-glow" aria-hidden="true" />{a.label}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
