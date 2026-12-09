// Reads the page content from /data at build time (server only)
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "data");
// services, countries, guides and blog moved to the database seed; until the pages read the database (phase 2) they read the seed files
const seeded = path.join(process.cwd(), "..", "..", "packages", "db", "seed-data");
const MOVED = ["services", "countries", "guides", "blog"];
const read = (folder, slug) => JSON.parse(fs.readFileSync(path.join(MOVED.includes(folder) ? seeded : dir, folder, slug + ".json"), "utf8"));

export const getService = slug => read("services", slug);
export const getVisa = slug => read("visas", slug);
export const getCountry = slug => read("countries", slug);
export const getGuide = slug => read("guides", slug);
// a post, with its reading time worked out from its length (about 200 words a minute)
export const getPost = slug => {
  const p = read("blog", slug);
  const text = [...p.intro, ...p.sections.flatMap(s => [s.h, ...(s.p || []), ...(s.list || []), ...(s.after || [])]), ...p.takeaways].join(" ");
  return { ...p, mins: Math.max(1, Math.round(text.split(/\s+/).length / 200)) };
};
export const getLegal = slug => read("legal", slug);
