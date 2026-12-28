import fs from "node:fs/promises";
import path from "node:path";
import { mailHref, telHref } from "@ga/shared/contact";
import { whatsappLink } from "@ga/shared/whatsapp";
import { getContact } from "@/lib/data/contact";
import { getHomeFaqs } from "@/lib/data/faqs";
import { getFormChoices } from "@/lib/data/forms";
import { getWhatsApp } from "@/lib/data/whatsapp";
import { getReviewSummary } from "@/lib/data/reviews";
import { formatRating } from "@ga/shared/google-reviews";
import { withContact, withFaqs, withReviews, withTimes, withWhatsApp } from "@/lib/landing";

// The home page (templates/landing.html, shown full screen by components/HomeFrame.jsx at /landing.html?embed=1).
// The page stays hand-built; its FAQ list, its booking form's time slots, its WhatsApp button (number, message and
// label), its footer's phone and email and its Google rating and review count come from the database. Cached until the
// admin changes one of them or syncs the reviews (cache tags "faqs", "forms", "whatsapp", "contact", "reviews").
export const revalidate = 3600;

let template: Promise<string> | undefined;
const readTemplate = () => {
  const read = () => fs.readFile(path.join(process.cwd(), "templates", "landing.html"), "utf8");
  // read once in production; on every request in development, so template edits show up
  return process.env.NODE_ENV === "production" ? (template ??= read()) : read();
};

export async function GET() {
  const [page, faqs, { times }, wa, contact, reviews] = await Promise.all([readTemplate(), getHomeFaqs(), getFormChoices(), getWhatsApp(), getContact(), getReviewSummary()]);
  let html = withTimes(withFaqs(page, faqs), times);
  html = withWhatsApp(html, { href: whatsappLink(wa), label: wa.label });
  html = withContact(html, { ...contact, tel: telHref(contact.phone), mail: mailHref(contact.email) });
  html = withReviews(html, reviews ? { rating: formatRating(reviews.averageRating), count: reviews.totalReviewCount } : null);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
