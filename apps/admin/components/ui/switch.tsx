"use client";
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from "react";
import { Switch as S } from "radix-ui";
import { cn } from "@/lib/utils";

export const Switch = forwardRef<ElementRef<typeof S.Root>, ComponentPropsWithoutRef<typeof S.Root>>(({ className, ...props }, ref) => (
  <S.Root ref={ref} className={cn("peer inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent bg-neutral-300 transition-colors data-[state=checked]:bg-emerald-600 disabled:opacity-50", className)} {...props}>
    <S.Thumb className="pointer-events-none block size-4 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-4 data-[state=unchecked]:translate-x-0" />
  </S.Root>
));
Switch.displayName = "Switch";
