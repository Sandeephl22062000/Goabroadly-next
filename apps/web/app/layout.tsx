import "./globals.css";
import "./loader.css";
import type { Metadata } from "next";
import * as React from "react";
import type { ReactNode } from "react";
import { Inter, Sora } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SiteEffects from "@/components/SiteEffects";
import Analytics from "@/components/Analytics";
import RouteLoader from "@/components/RouteLoader";
import { BOOT_SCRIPT } from "@/lib/boot";
import { getContact } from "@/lib/data/contact";
import { getNav } from "@/lib/data/nav";
import { getReviewSummary, ratingLine } from "@/lib/data/reviews";
import { getWhatsApp } from "@/lib/data/whatsapp";
import WhatsAppButton from "@/components/WhatsAppButton";
import ScrollButton from "@/components/ScrollButton";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter" });
const sora = Sora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-sora" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://www.goabroadly.in"),
  title: { default: "GoAbroadly | Trusted Visa Partner For Your Global Dreams", template: "%s | GoAbroadly" },
  description: "Study, work and PR visa guidance from Ahmedabad. 25,000+ students helped, 98% visa success rate.",
  openGraph: { siteName: "GoAbroadly", type: "website", locale: "en_IN" },
};

// React's view-transition boundary: Next.js (experimental.viewTransition) runs the experimental React build, where it is
// still `unstable_ViewTransition`; the stable name is used once it is there. Without either, pages change without it.
type VT = (p: { name?: string; children: ReactNode }) => ReactNode;
const R = React as unknown as { ViewTransition?: VT; unstable_ViewTransition?: VT };
const ViewTransition: VT = R.ViewTransition ?? R.unstable_ViewTransition ?? (({ children }) => children);

// Applies the saved light/dark choice before the page paints
const THEME = `try{if(localStorage.getItem("ga-theme")==="light")document.documentElement.setAttribute("data-ga-theme","light")}catch(e){}`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  // the header menus and the footer list services and countries from the database; the footer's phone and email too,
  // and the WhatsApp button's number and message
  const [nav, contact, wa, reviews] = await Promise.all([getNav(), getContact(), getWhatsApp(), getReviewSummary()]);
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME + BOOT_SCRIPT }} />
        {/* without script no scene runs: the 3D stages' stand-ins show */}
        <noscript><style>{`.shell>.shell-poster{opacity:1!important;visibility:visible!important}`}</style></noscript></head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header {...nav} />
        {/* the navy wipe between pages: an empty layer whose view-transition group is painted (globals.css) */}
        <div className="vt-wipe" aria-hidden="true" />
        <main id="main"><ViewTransition name="ga-page"><div className="vt-page">{children}</div></ViewTransition></main>
        <Footer services={nav.services} contact={contact} rating={reviews ? ratingLine(reviews) : null} />
        <SiteEffects />
        <Analytics />
        <RouteLoader />
        <ScrollButton />
        <WhatsAppButton button={wa} />
      </body>
    </html>
  );
}
