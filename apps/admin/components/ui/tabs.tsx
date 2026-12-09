"use client";
import type { ComponentPropsWithoutRef } from "react";
import { Tabs as T } from "radix-ui";
import { cn } from "@/lib/utils";

export const Tabs = T.Root;
export const TabsList = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.List>) => (
  <T.List className={cn("inline-flex h-9 items-center rounded-lg bg-secondary p-1 text-muted-foreground", className)} {...p} />
);
export const TabsTrigger = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Trigger>) => (
  <T.Trigger className={cn("inline-flex items-center rounded-md px-3 py-1 text-sm font-medium data-[state=active]:bg-background data-[state=active]:text-foreground data-[state=active]:shadow-sm", className)} {...p} />
);
export const TabsContent = ({ className, ...p }: ComponentPropsWithoutRef<typeof T.Content>) => <T.Content className={cn("mt-4", className)} {...p} />;
