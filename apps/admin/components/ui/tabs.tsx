"use client";
import type { ComponentPropsWithoutRef } from "react";
import { Tabs as T } from "radix-ui";
import { cn } from "@/lib/utils";

export const Tabs = T.Root;
export const TabsList = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.List>) => (
  <T.List className={cn("inline-flex h-10 items-center gap-1 rounded-xl border bg-muted p-1 text-muted-foreground", className)} {...p} />
);
export const TabsTrigger = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Trigger>) => (
  <T.Trigger className={cn("inline-flex h-full items-center rounded-lg px-3.5 text-sm font-medium transition-colors hover:text-foreground data-[state=active]:bg-primary data-[state=active]:text-primary-foreground data-[state=active]:shadow-sm", className)} {...p} />
);
export const TabsContent = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Content>) => <T.Content className={cn("mt-4", className)} {...p} />;
