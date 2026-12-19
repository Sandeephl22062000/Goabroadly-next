"use client";
import type { ComponentPropsWithoutRef } from "react";
import { DropdownMenu as M } from "radix-ui";
import { cn } from "@/lib/utils";

export const DropdownMenu = M.Root;
export const DropdownMenuTrigger = M.Trigger;
export function DropdownMenuContent({ className, sideOffset = 6, ...props }: ComponentPropsWithoutRef<typeof M.Content>) {
  return (
    <M.Portal>
      <M.Content sideOffset={sideOffset} className={cn("z-50 min-w-52 rounded-xl border bg-card p-1.5 shadow-lift", className)} {...props} />
    </M.Portal>
  );
}
export const DropdownMenuItem = ({ className, ...p }: ComponentPropsWithoutRef<typeof M.Item>) => (
  <M.Item className={cn("flex cursor-pointer select-none items-center gap-2 rounded-lg px-2.5 py-2 text-sm outline-none data-[highlighted]:bg-accent [&_svg]:size-4", className)} {...p} />
);
export const DropdownMenuLabel = ({ className, ...p }: ComponentPropsWithoutRef<typeof M.Label>) => <M.Label className={cn("px-2.5 py-2 text-xs text-muted-foreground", className)} {...p} />;
export const DropdownMenuSeparator = ({ className, ...p }: ComponentPropsWithoutRef<typeof M.Separator>) => <M.Separator className={cn("-mx-1 my-1 h-px bg-border", className)} {...p} />;
