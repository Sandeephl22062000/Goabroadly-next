"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown, KeyRound, LogOut, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { logout } from "@/app/(panel)/account/actions";
import { Logo, NavList, SiteLink, type NavProps } from "./sidebar";
import { ThemeToggle } from "./theme";

const initials = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map(w => w.charAt(0).toUpperCase()).join("") || "?";

export function Topbar({ name, email, role, unread, webUrl }: NavProps & { name: string; email: string }) {
  const [menu, setMenu] = useState(false);
  const roleName = role === "SUPER_ADMIN" ? "Super admin" : "Editor";
  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-page/75 px-4 backdrop-blur-xl sm:px-6">
      {/* phones: the sidebar's menu in a drawer */}
      <Dialog open={menu} onOpenChange={setMenu}>
        <DialogTrigger asChild>
          <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open the menu"><Menu className="size-5" /></Button>
        </DialogTrigger>
        <DialogContent className="left-0 top-0 flex h-full max-h-none w-72 max-w-[85vw] translate-x-0 translate-y-0 flex-col gap-0 rounded-none rounded-r-2xl bg-sidebar p-0">
          <DialogTitle className="sr-only">Menu</DialogTitle>
          <div className="flex h-16 items-center border-b px-5"><Logo /></div>
          <nav aria-label="Admin" className="flex-1 overflow-y-auto px-3 py-4"><NavList role={role} unread={unread} onNavigate={() => setMenu(false)} /></nav>
          <div className="border-t p-3"><SiteLink webUrl={webUrl} /></div>
        </DialogContent>
      </Dialog>
      <Link href="/" className="md:hidden" aria-label="GoAbroadly admin home"><Logo badge={false} /></Link>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-11 gap-2.5 rounded-full pl-1.5 pr-3">
              <span aria-hidden="true" className="grid size-8 place-items-center rounded-full bg-[linear-gradient(135deg,#2F6BFF,#6EE7F9)] text-xs font-semibold text-[#050B1F]">{initials(name)}</span>
              <span className="hidden text-left leading-tight sm:block">
                <span className="block text-sm font-medium">{name}</span>
                <span className="block text-[11px] font-normal text-muted-foreground">{roleName}</span>
              </span>
              <ChevronDown className="text-muted-foreground" aria-hidden="true" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuLabel>
              <span className="block text-sm font-medium text-foreground">{name}</span>
              <span className="block">{email}</span>
              <span className="mt-1 block text-glow">{roleName}</span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild><Link href="/account"><KeyRound />Change password</Link></DropdownMenuItem>
            <DropdownMenuItem onSelect={() => { void logout(); }} className="text-destructive"><LogOut />Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
