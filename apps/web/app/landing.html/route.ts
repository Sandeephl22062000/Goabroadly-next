import fs from "node:fs/promises";
import path from "node:path";
import { getHomeFaqs } from "@/lib/data/faqs";
import { withFaqs } from "@/lib/landing";

// The home page (templates/landing.html, shown full screen by components/HomeFrame.jsx at /landing.html?embed=1).
// The page stays hand-built; only its FAQ list comes from the database. Its chat bot reads its answers from that
// list, so it follows along. Cached until the admin changes a FAQ (cache tag "faqs").
export const revalidate = 3600;

let template: Promise<string> | undefined;
const readTemplate = () => {
  const read = () => fs.readFile(path.join(process.cwd(), "templates", "landing.html"), "utf8");
  // read once in production; on every request in development, so template edits show up
  return process.env.NODE_ENV === "production" ? (template ??= read()) : read();
};

export async function GET() {
  const html = withFaqs(await readTemplate(), await getHomeFaqs());
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}
