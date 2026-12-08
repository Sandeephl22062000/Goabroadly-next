import "../journey.css";
import "./countries.css";
import WorldHero from "@/components/WorldHero";
import CountryAtlas from "@/components/CountryAtlas";
import { Cta, Section, WhyGa } from "@/components/Blocks";
import { COUNTRIES, GUIDES, REGION, STATS } from "@/lib/site";
import { getCountry } from "@/lib/data";

export const metadata = { title: "Study Destinations", description: "Twelve study abroad destinations with GoAbroadly: spin the world, pick a country and see its study visa, universities and careers." };

// the city each destination's flight lands in (hero banner and card eyebrow)
const CITY = { uk: "London", germany: "Berlin", france: "Paris", ireland: "Dublin", netherlands: "Amsterdam", sweden: "Stockholm", canada: "Toronto",
  usa: "New York", australia: "Sydney", "new-zealand": "Auckland", singapore: "Singapore", dubai: "Dubai" };
const SHORT = { uk: "UK", usa: "USA" };

// /countries is one page, like /services and /visa-types: the spinning-world hero, then every destination as a card.
// The per-country guides stay on /countries/[slug].
export default function Countries() {
  let no = 0;
  const all = COUNTRIES.map(c => {
    const d = getCountry(c.slug), visa = d.visa.name.replace(/\s*\([^)]*\)/g, "").split(",")[0];   // "UK Student Visa (previously Tier 4)" → "UK Student Visa"
    return { ...c, no: ++no, short: SHORT[c.slug] || c.name, city: CITY[c.slug], tag: d.tag, visa,
      time: d.visa.time && d.visa.time.length <= 24 ? d.visa.time : "", guide: GUIDES.includes(c.slug) };
  });
  const regions = Object.entries(REGION).map(([key, name]) => ({ key, name, items: all.filter(c => c.region === key) })).filter(r => r.items.length);
  const stats = [...STATS.slice(0, 3), [String(all.length), "", "Destinations below"], [STATS[3][0], STATS[3][1], "Average rating", "★"]];
  return (
    <div className="svc ct">
      <div className="svc-bar" aria-hidden="true" />
      <WorldHero items={all.map(({ slug, name, short, city, code, ink, visa }) => ({ slug, name, short, city, code, ink, visa }))} stats={stats} />
      <CountryAtlas regions={regions} />
      <Section id="why" title="Why choose GoAbroadly"><WhyGa /></Section>
      <Cta />
    </div>
  );
}
