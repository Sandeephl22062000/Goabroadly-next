import "./globals.css";
import "./loader.css";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Inter, Sora } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SiteEffects from "@/components/SiteEffects";
import Analytics from "@/components/Analytics";
import RouteLoader from "@/components/RouteLoader";
import { getContact } from "@/lib/data/contact";
import { getNav } from "@/lib/data/nav";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter" });
const sora = Sora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-sora" });

export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || "https://www.goabroadly.in"),
  title: { default: "GoAbroadly | Trusted Visa Partner For Your Global Dreams", template: "%s | GoAbroadly" },
  description: "Study, work and PR visa guidance from Ahmedabad. 25,000+ students helped, 98% visa success rate.",
  openGraph: { siteName: "GoAbroadly", type: "website", locale: "en_IN" },
};

// Applies the saved light/dark choice before the page paints
const THEME = `try{if(localStorage.getItem("ga-theme")==="light")document.documentElement.setAttribute("data-ga-theme","light")}catch(e){}`;

export default async function RootLayout({ children }: { children: ReactNode }) {
  // the header menus and the footer list services and countries from the database; the footer's phone and email too
  const [nav, contact] = await Promise.all([getNav(), getContact()]);
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header {...nav} />
        <main id="main">{children}</main>
        <Footer services={nav.services} contact={contact} />
        <SiteEffects />
        <Analytics />
        <RouteLoader />
      </body>
    </html>
  );
}
