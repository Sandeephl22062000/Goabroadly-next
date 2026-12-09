import "server-only";
import { getVisa } from "@/lib/content-json";
import { REGION, VISAS } from "@/lib/site";
import { getCountries } from "./countries";
import { getServiceLinks } from "./services";

/** What the header menus and the footer list: services and countries from the database, visas from their JSON files. */
export async function getNav() {
  const [services, countries] = await Promise.all([getServiceLinks(), getCountries()]);
  const visas: Record<string, { slug: string; name: string }[]> = Object.fromEntries(
    Object.entries(VISAS as Record<string, string[]>).map(([g, list]) => [g, list.map(slug => ({ slug, name: (getVisa(slug) as { name: string }).name }))]),
  );
  return {
    services,
    visas,
    countries: countries.map(({ slug, name, code, ink, region }) => ({ slug, name, code, ink, region })),
    regions: REGION as Record<string, string>,
  };
}
