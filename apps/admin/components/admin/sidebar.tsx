"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, BookOpen, CalendarCheck, ChartColumn, ClipboardList, FileQuestion, Globe2, History, Image, Inbox, LayoutDashboard, MessageCircle, Phone, Star, Tags, Users, Wrench } from "lucide-react";
import { cn } from "@/lib/utils";
import { withBase } from "@/lib/base-path";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/analytics", label: "Analytics", icon: ChartColumn },
  { group: "Requests" },
  { href: "/enquiries", label: "Enquiries", icon: Inbox, badge: "enquiries" },
  { href: "/bookings", label: "Consultation bookings", icon: CalendarCheck, badge: "bookings" },
  { group: "Content" },
  { href: "/services", label: "Services", icon: Wrench },
  { href: "/countries", label: "Countries & guides", icon: Globe2 },
  { href: "/blog", label: "Blog posts", icon: BookOpen },
  { href: "/blog/topics", label: "Blog topics & stages", icon: Tags },
  { href: "/faqs", label: "Home page FAQs", icon: FileQuestion },
  { href: "/google-reviews", label: "Google reviews", icon: Star },
  { href: "/contact-details", label: "Contact details", icon: Phone },
  { href: "/whatsapp", label: "WhatsApp button", icon: MessageCircle },
  { href: "/forms", label: "Website forms", icon: ClipboardList },
  { href: "/media", label: "Media library", icon: Image },
  { group: "Admin" },
  { href: "/users", label: "Users", icon: Users, superOnly: true },
  { href: "/audit", label: "Activity log", icon: History },
] as const;

// new (unread) requests in each module, for the badges
export type Unread = { enquiries: number; bookings: number };
export type NavProps = { role: "SUPER_ADMIN" | "EDITOR"; unread: Unread; webUrl: string };

/** The logo for the current theme and the "Admin" badge (left out in the phone top bar, where space is short). */
export function Logo({ className, badge = true }: { className?: string; badge?: boolean }) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <img src={withBase("/brand/logo-d.webp")} alt="GoAbroadly" width={480} height={106} className="lg-d h-7 w-auto" />
      <img src={withBase("/brand/logo-l.webp")} alt="GoAbroadly" width={480} height={106} className="lg-l h-7 w-auto" />
      {badge && <span className="rounded-full border border-brand/40 bg-brand/10 px-2 py-0.5 text-[10.5px] font-semibold uppercase tracking-wider text-brand-ink">Admin</span>}
    </span>
  );
}

/** The menu: in the sidebar on wide screens, in the top bar's menu on phones. */
export function NavList({ role, unread, onNavigate }: Omit<NavProps, "webUrl"> & { onNavigate?: () => void }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path === href || (path.startsWith(href + "/") && !(href === "/blog" && path.startsWith("/blog/topics"))));
  return (
    <ul className="grid gap-1">
      {NAV.map((item, i) => {
        if ("group" in item) return <li key={i} className="mt-5 px-3 pb-1 text-[11px] font-semibold uppercase tracking-[.12em] text-glow">{item.group}</li>;
        if ("superOnly" in item && item.superOnly && role !== "SUPER_ADMIN") return null;
        const Icon = item.icon, on = active(item.href);
        return (
          <li key={item.href}>
            <Link href={item.href} aria-current={on ? "page" : undefined} onClick={onNavigate}
              className={cn("group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
                on && "bg-primary/15 font-medium text-foreground before:absolute before:inset-y-2 before:left-0 before:w-[3px] before:rounded-full before:bg-brand")}>
              <Icon className={cn("size-[18px] shrink-0 transition-colors", on ? "text-brand-ink" : "group-hover:text-foreground")} aria-hidden="true" />
              {item.label}
              {"badge" in item && unread[item.badge] > 0 && <span className="ml-auto rounded-full bg-brand px-2 py-0.5 text-[11px] font-semibold text-brand-foreground" aria-label={`${unread[item.badge]} new`}>{unread[item.badge]}</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function SiteLink({ webUrl }: { webUrl: string }) {
  return (
    <a href={webUrl} target="_blank" rel="noopener noreferrer"
      className="group flex items-center justify-between gap-2 rounded-xl border bg-accent px-3.5 py-3 text-sm text-foreground transition-colors hover:border-primary/60">
      <span>
        <span className="block font-medium">Open the website</span>
        <span className="block text-xs text-muted-foreground">See your changes live</span>
      </span>
      <ArrowUpRight className="size-4 text-brand-ink transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
    </a>
  );
}

export function Sidebar({ role, unread, webUrl }: NavProps) {
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-sidebar/80 backdrop-blur-xl md:flex">
      <Link href="/" className="flex h-16 items-center border-b px-5" aria-label="GoAbroadly admin home"><Logo /></Link>
      <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4">
        <NavList role={role} unread={unread} />
      </nav>
      <div className="border-t p-3"><SiteLink webUrl={webUrl} /></div>
    </aside>
  );
}
