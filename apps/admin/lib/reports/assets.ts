import "server-only";
import fs from "node:fs/promises";
import path from "node:path";

// The reports' brand files in apps/admin/assets: the website's fonts (Inter for text, Sora for headings, both under the
// SIL Open Font License, see the OFL files beside them) and the logo for dark and light backgrounds (PNG copies of
// public/brand, since PDF and Excel can't use WebP). Read once per process, from the app's folder.
const dir = path.join(process.cwd(), "assets");
const FILES = {
  interRegular: "fonts/Inter-Regular.ttf",
  interSemiBold: "fonts/Inter-SemiBold.ttf",
  soraSemiBold: "fonts/Sora-SemiBold.ttf",
  logoOnDark: "brand/logo-on-dark.png",
  logoOnLight: "brand/logo-on-light.png",
} as const;
export type BrandAssets = Record<keyof typeof FILES, Buffer>;
// the logo's own proportions (480 × 106)
export const LOGO_RATIO = 106 / 480;

let loaded: Promise<BrandAssets> | undefined;
export function brandAssets(): Promise<BrandAssets> {
  return (loaded ??= Promise.all(Object.entries(FILES).map(async ([k, f]) => [k, await fs.readFile(path.join(dir, f))] as const))
    .then(entries => Object.fromEntries(entries) as BrandAssets)
    .catch(err => { loaded = undefined; throw new Error(`Report assets missing in ${dir}: ${err instanceof Error ? err.message : err}`); }));
}
