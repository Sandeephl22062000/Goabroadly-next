"use client";
import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { Toaster } from "sonner";
import { cn } from "@/lib/utils";

// The light/dark choice lives on <html data-ga-theme="light"> (set before paint by the script in app/layout.tsx) and in
// localStorage under "ga-theme", the same key as the website. Components read the attribute, so they always agree.
type Theme = "light" | "dark";
const KEY = "ga-theme";

const read = (): Theme => (document.documentElement.getAttribute("data-ga-theme") === "light" ? "light" : "dark");

/** The current theme: "dark" in the server render, then the page's real theme once in the browser. */
export function useTheme(): Theme {
  // an effect, not useSyncExternalStore: that keeps the server's value after hydration and missed a saved light theme
  const [theme, set] = useState<Theme>("dark");
  useEffect(() => {
    set(read());
    const obs = new MutationObserver(() => set(read()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ga-theme"] });
    return () => obs.disconnect();
  }, []);
  return theme;
}

function setTheme(t: Theme) {
  if (t === "light") document.documentElement.setAttribute("data-ga-theme", "light");
  else document.documentElement.removeAttribute("data-ga-theme");
  try { localStorage.setItem(KEY, t); } catch { /* private mode: the choice lasts for this page only */ }
}

/** The website's sun/moon pill. */
export function ThemeToggle({ className }: { className?: string }) {
  const light = useTheme() === "light";
  return (
    <button type="button" onClick={() => setTheme(light ? "dark" : "light")} aria-label={light ? "Switch to dark theme" : "Switch to light theme"}
      className={cn("relative grid h-8 w-15 shrink-0 grid-cols-2 place-items-center rounded-full border bg-accent p-0.5 text-muted-foreground transition-colors hover:border-primary/60", className)}>
      <span aria-hidden="true" className={cn("absolute left-0.5 top-0.5 size-6.5 rounded-full shadow-md transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)]",
        light ? "translate-x-0 bg-brand" : "translate-x-7 bg-foreground")} />
      <Sun className={cn("relative size-3.5", light && "text-brand-foreground")} aria-hidden="true" />
      <Moon className={cn("relative size-3.5", !light && "text-page")} aria-hidden="true" />
    </button>
  );
}

export function ThemedToaster() {
  return <Toaster theme={useTheme()} richColors closeButton position="top-right" toastOptions={{ style: { borderRadius: 14 } }} />;
}
