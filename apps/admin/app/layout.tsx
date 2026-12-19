import "./globals.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Sora } from "next/font/google";
import { ThemedToaster } from "@/components/admin/theme";

// the website's fonts, served from this app (the CSP allows only its own fonts)
const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter" });
const sora = Sora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-sora" });

export const metadata: Metadata = {
  title: { default: "GoAbroadly admin", template: "%s · GoAbroadly admin" },
  robots: { index: false, follow: false },
};

// Applies the saved light/dark choice before the page paints (components/admin/theme.tsx)
const THEME = `try{if(localStorage.getItem("ga-theme")==="light")document.documentElement.setAttribute("data-ga-theme","light")}catch(e){}`;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body className="min-h-screen font-sans antialiased">
        {children}
        <ThemedToaster />
      </body>
    </html>
  );
}
