import "./globals.css";
import { Inter, Sora } from "next/font/google";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import SiteEffects from "@/components/SiteEffects";
import { navData } from "@/lib/nav";

const inter = Inter({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-inter" });
const sora = Sora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--font-sora" });

export const metadata = {
  metadataBase: new URL("https://www.goabroadly.in"),
  title: { default: "GoAbroadly | Trusted Visa Partner For Your Global Dreams", template: "%s | GoAbroadly" },
  description: "Study, work and PR visa guidance from Ahmedabad. 25,000+ students helped, 98% visa success rate.",
};

// Applies the saved light/dark choice before the page paints
const THEME = `try{if(localStorage.getItem("ga-theme")==="light")document.documentElement.setAttribute("data-ga-theme","light")}catch(e){}`;

export default function RootLayout({ children }) {
  const nav = navData();
  return (
    <html lang="en" className={`${inter.variable} ${sora.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: THEME }} /></head>
      <body>
        <a className="skip" href="#main">Skip to content</a>
        <Header {...nav} />
        <main id="main">{children}</main>
        <Footer services={nav.services} />
        <SiteEffects />
      </body>
    </html>
  );
}
