// Reads the page content from /data at build time (server only)
import fs from "node:fs";
import path from "node:path";

const dir = path.join(process.cwd(), "data");
const read = (folder, slug) => JSON.parse(fs.readFileSync(path.join(dir, folder, slug + ".json"), "utf8"));

export const getService = slug => read("services", slug);
export const getVisa = slug => read("visas", slug);
export const getCountry = slug => read("countries", slug);
export const getGuide = slug => read("guides", slug);
export const getPost = slug => read("blog", slug);
export const getLegal = slug => read("legal", slug);
