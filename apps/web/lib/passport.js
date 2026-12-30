// The visa passport on /visa-types (components/JourneyPassport.jsx): one spread per visa, in the page's order, printed
// from the visa's own content (data/visas/*.json): its category, name and one-line summary, its icon, who qualifies
// and the documents we prepare. The ink is the visa's tint from the page, darkened so it reads on the paper.
import { ICON } from "@ga/shared/icons";

const darken = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = c => Math.round(c * (1 - k)).toString(16).padStart(2, "0");
  return `#${f(n >> 16)}${f((n >> 8) & 255)}${f(n & 255)}`;
};

/**
 * @param {{ slug: string, name: string, group: string, tag: string, icon: string, tint: string,
 *   elig: [string, string][], docs: [string, string][] }[]} visas
 */
export function passportPages(visas) {
  return visas.map(v => ({
    slug: v.slug, name: v.name, group: v.group, tag: v.tag,
    icon: ICON[v.icon] ?? "", ink: darken(v.tint, .38),
    who: v.elig.map(e => e[0]).slice(0, 4), docs: v.docs.map(d => d[0]).slice(0, 6),
  }));
}
