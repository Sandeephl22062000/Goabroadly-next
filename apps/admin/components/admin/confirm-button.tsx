"use client";
import type { ReactNode } from "react";
import { Trash2 } from "lucide-react";
import { Button, type ButtonProps } from "@/components/ui/button";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/dialog";

/** A button that asks before doing something that can't be undone (usually a delete). */
export function ConfirmButton({ title, description, confirmLabel = "Delete", onConfirm, children, variant = "outline", size = "sm", disabled, ariaLabel }: {
  title: string; description: ReactNode; confirmLabel?: string; onConfirm: () => void; children?: ReactNode;
  variant?: ButtonProps["variant"]; size?: ButtonProps["size"]; disabled?: boolean;
  /** the button's accessible name, needed when it shows only an icon */
  ariaLabel?: string;
}) {
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button type="button" variant={variant} size={size} disabled={disabled} aria-label={ariaLabel}>{children ?? <><Trash2 />Delete</>}</Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>{title}</AlertDialogTitle>
        <AlertDialogDescription>{description}</AlertDialogDescription>
        <div className="flex justify-end gap-2">
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>{confirmLabel}</AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
