import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** A labelled form field with its hint and error message. */
export function Field({ label, htmlFor, hint, error, className, children }: {
  label: string; htmlFor?: string; hint?: ReactNode; error?: string; className?: string; children: ReactNode;
}) {
  return (
    <div className={cn("grid content-start gap-1.5", className)}>
      <label htmlFor={htmlFor} className="text-sm font-medium">{label}</label>
      {children}
      {hint && !error && <p className="text-xs text-muted-foreground">{hint}</p>}
      {error && <p className="text-xs font-medium text-destructive" role="alert">{error}</p>}
    </div>
  );
}

/** A titled group of fields inside a form. */
export function Section({ title, description, children, className }: { title: string; description?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-lg border bg-background p-5", className)}>
      <h2 className="text-base font-semibold">{title}</h2>
      {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
      <div className="mt-4 grid gap-4">{children}</div>
    </section>
  );
}
