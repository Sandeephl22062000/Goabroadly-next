// Reads the content that is still kept as JSON files in /data (visa types and legal pages), server only.
// Services, countries, study guides, blog posts and FAQs come from the database (lib/data/*).
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "data");
const read = (folder, slug) => JSON.parse(fs.readFileSync(path.join(dir, folder, slug + ".json"), "utf8"));

export const getVisa = slug => read("visas", slug);
export const getLegal = slug => read("legal", slug);
