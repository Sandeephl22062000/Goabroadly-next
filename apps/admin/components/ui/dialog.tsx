"use client";
import type { ComponentPropsWithoutRef, HTMLAttributes } from "react";
import { Dialog as D, AlertDialog as A } from "radix-ui";
import { X } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./button";

const overlay = "fixed inset-0 z-50 bg-[#020617]/70 backdrop-blur-sm";
const panel = "fixed left-1/2 top-1/2 z-50 grid w-[calc(100%-2rem)] -translate-x-1/2 -translate-y-1/2 gap-4 rounded-2xl border bg-card p-6 shadow-2xl";

export const Dialog = D.Root;
export const DialogTrigger = D.Trigger;
export const DialogClose = D.Close;
export function DialogContent({ className, children, ...props }: ComponentPropsWithoutRef<typeof D.Content>) {
  return (
    <D.Portal>
      <D.Overlay className={overlay} />
      <D.Content className={cn(panel, "max-w-lg max-h-[90vh] overflow-y-auto", className)} {...props}>
        {children}
        <D.Close className="absolute right-4 top-4 rounded-lg p-1 text-muted-foreground hover:bg-accent hover:text-foreground" aria-label="Close"><X className="size-4" /></D.Close>
      </D.Content>
    </D.Portal>
  );
}
export const DialogHeader = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div className={cn("flex flex-col gap-1.5", className)} {...p} />;
export const DialogFooter = ({ className, ...p }: HTMLAttributes<HTMLDivElement>) => <div className={cn("flex justify-end gap-2", className)} {...p} />;
export const DialogTitle = ({ className, ...p }: ComponentPropsWithoutRef<typeof D.Title>) => <D.Title className={cn("text-lg font-semibold", className)} {...p} />;
export const DialogDescription = ({ className, ...p }: ComponentPropsWithoutRef<typeof D.Description>) => <D.Description className={cn("text-sm text-muted-foreground", className)} {...p} />;

export const AlertDialog = A.Root;
export const AlertDialogTrigger = A.Trigger;
export function AlertDialogContent({ className, ...props }: ComponentPropsWithoutRef<typeof A.Content>) {
  return (
    <A.Portal>
      <A.Overlay className={overlay} />
      <A.Content className={cn(panel, "max-w-md", className)} {...props} />
    </A.Portal>
  );
}
export const AlertDialogTitle = ({ className, ...p }: ComponentPropsWithoutRef<typeof A.Title>) => <A.Title className={cn("text-lg font-semibold", className)} {...p} />;
export const AlertDialogDescription = ({ className, ...p }: ComponentPropsWithoutRef<typeof A.Description>) => <A.Description className={cn("text-sm text-muted-foreground", className)} {...p} />;
export const AlertDialogCancel = ({ className, ...p }: ComponentPropsWithoutRef<typeof A.Cancel>) => <A.Cancel className={cn(buttonVariants({ variant: "outline" }), className)} {...p} />;
export const AlertDialogAction = ({ className, ...p }: ComponentPropsWithoutRef<typeof A.Action>) => <A.Action className={cn(buttonVariants({ variant: "destructive" }), className)} {...p} />;
