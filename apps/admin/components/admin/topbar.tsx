"use client";
import Link from "next/link";
import { KeyRound, LogOut, UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { logout } from "@/app/(panel)/account/actions";

export function Topbar({ name, email, role }: { name: string; email: string; role: "SUPER_ADMIN" | "EDITOR" }) {
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center justify-end border-b bg-background/95 px-6 backdrop-blur">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" className="gap-2"><UserCircle2 className="size-5" /><span className="hidden sm:inline">{name}</span></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuLabel>
            <span className="block text-sm font-medium text-foreground">{name}</span>
            <span className="block">{email}</span>
            <span className="block">{role === "SUPER_ADMIN" ? "Super admin" : "Editor"}</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem asChild><Link href="/account"><KeyRound />Change password</Link></DropdownMenuItem>
          <DropdownMenuItem onSelect={() => { void logout(); }}><LogOut />Sign out</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
