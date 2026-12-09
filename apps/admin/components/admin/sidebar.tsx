"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, FileQuestion, Globe2, History, Image, Inbox, LayoutDashboard, Map, Tags, Users, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/inbox", label: "Inbox", icon: Inbox, badge: true },
  { group: "Content" },
  { href: "/services", label: "Services", icon: Wrench },
  { href: "/countries", label: "Countries & guides", icon: Globe2 },
  { href: "/blog", label: "Blog posts", icon: BookOpen },
  { href: "/blog/topics", label: "Blog topics & stages", icon: Tags },
  { href: "/faqs", label: "Home page FAQs", icon: FileQuestion },
  { href: "/media", label: "Media library", icon: Image },
  { group: "Admin" },
  { href: "/users", label: "Users", icon: Users, superOnly: true },
  { href: "/audit", label: "Activity log", icon: History },
] as const;

export function Sidebar({ role, unread, webUrl }: { role: "SUPER_ADMIN" | "EDITOR"; unread: number; webUrl: string }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path === href || (path.startsWith(href + "/") && !(href === "/blog" && path.startsWith("/blog/topics"))));
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r bg-background md:flex">
      <Link href="/" className="flex h-14 items-center gap-2 border-b px-5">
        <img src="/logo.webp" alt="" width={120} height={26} className="h-6 w-auto" />
        <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Admin</span>
      </Link>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto p-3">
        <ul className="grid gap-0.5">
          {NAV.map((item, i) => {
            if ("group" in item) return <li key={i} className="mt-4 px-3 pb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">{item.group}</li>;
            if ("superOnly" in item && item.superOnly && role !== "SUPER_ADMIN") return null;
            const Icon = item.icon, on = active(item.href);
            return (
              <li key={item.href}>
                <Link href={item.href} aria-current={on ? "page" : undefined}
                  className={cn("flex items-center gap-2.5 rounded-md px-3 py-2 text-sm hover:bg-accent", on && "bg-accent font-medium text-brand")}>
                  <Icon className="size-4" />{item.label}
                  {"badge" in item && unread > 0 && <span className="ml-auto rounded-full bg-brand px-1.5 py-0.5 text-[11px] font-semibold text-white" aria-label={`${unread} new`}>{unread}</span>}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      <a href={webUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 border-t px-5 py-3 text-sm text-muted-foreground hover:text-foreground"><Map className="size-4" />Open the website</a>
    </aside>
  );
}
