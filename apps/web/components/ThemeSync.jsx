"use client";
import { useLayoutEffect } from "react";

// Applies the saved light/dark choice in the browser. The layout's inline script does this before paint on every
// normal page; a 404 for an unknown blog, country or guide address is drawn in the browser by Next.js (from a bare
// error shell without that script), so the not-found page re-applies it here. Renders nothing.
export default function ThemeSync() {
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem("ga-theme") === "light") document.documentElement.setAttribute("data-ga-theme", "light");
    } catch (e) {}
  }, []);
  return null;
}
