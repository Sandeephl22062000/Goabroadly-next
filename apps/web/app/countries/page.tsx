import "../journey.css";
import "./countries.css";
import type { Metadata } from "next";
import WorldHero from "@/components/WorldHero";
import CountryAtlas from "@/components/CountryAtlas";
import CompareGrid from "@/components/CompareGrid";
import { TODO, WORK_VISA } from "@/data/home";
import { Cta, Section, WhyGa } from "@/components/Blocks";
import { REGION, STATS } from "@/lib/site";
import { getCountries } from "@/lib/data/countries";

export const metadata: Metadata = { title: "Study Destinations", description: "Twelve study abroad destinations with GoAbroadly: spin the world, pick a country and see its study visa, universities and careers." };

// /countries is one page, like /services and /visa-types: the spinning-world hero, then every destination as a card.
// The per-country guides stay on /countries/[slug].
export default async function Countries() {
  let no = 0;
  const all = (await getCountries()).map(c => {
    const visa = c.visaName.replace(/\s*\([^)]*\)/g, "").split(",")[0] ?? c.visaName;   // "UK Student Visa (previously Tier 4)" → "UK Student Visa"
    return { slug: c.slug, name: c.name, code: c.code, lm: c.lm, ink: c.ink, region: c.region, no: ++no, short: c.short, city: c.city, tag: c.tag, visa,
      time: c.visaTime && c.visaTime.length <= 24 ? c.visaTime : "", guide: c.hasGuide };
  });
  const regions = Object.entries(REGION as Record<string, string>).map(([key, name]) => ({ key, name, items: all.filter(c => c.region === key) })).filter(r => r.items.length);
  const stats = [...STATS.slice(0, 3), [String(all.length), "", "Destinations below"], [STATS[3]?.[0], STATS[3]?.[1], "Average rating", "★"]];
  return (
    <div className="svc ct">
      <div className="svc-bar" aria-hidden="true" />
      <WorldHero items={all.map(({ slug, name, short, city, code, ink, visa }) => ({ slug, name, short, city, code, ink, visa }))} stats={stats} />
      <CompareGrid countries={all.map(c => ({ slug: c.slug, name: c.name, code: c.code, region: (REGION as Record<string, string>)[c.region] ?? c.region,
        time: c.time || TODO, work: WORK_VISA[c.slug] ?? TODO, guide: c.guide }))} />
      <CountryAtlas regions={regions} />
      <Section id="why" title="Why choose GoAbroadly"><WhyGa /></Section>
      <Cta />
    </div>
  );
}
