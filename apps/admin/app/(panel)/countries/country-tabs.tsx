"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

export function CountryTabs({ id, hasGuide }: { id: string; hasGuide: boolean }) {
  const path = usePathname();
  const tabs = [{ href: `/countries/${id}`, label: "Country page" }, { href: `/countries/${id}/guide`, label: hasGuide ? "Study guide" : "Study guide (none yet)" }];
  return (
    <nav aria-label="Country sections" className="mb-5 flex gap-1 border-b">
      {tabs.map(t => (
        <Link key={t.href} href={t.href} aria-current={path === t.href ? "page" : undefined}
          className={cn("-mb-px border-b-2 px-4 py-2 text-sm", path === t.href ? "border-brand font-medium text-brand-ink" : "border-transparent text-muted-foreground hover:text-foreground")}>{t.label}</Link>
      ))}
    </nav>
  );
}
