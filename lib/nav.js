// Names for the menu and footer, read once at build time
import { COUNTRIES, REGION, SERVICES, SVC_ICON, VISAS } from "./site";
import { getService, getVisa } from "./data";

export function navData() {
  return {
    services: SERVICES.map(slug => ({ slug, name: getService(slug).name, icon: SVC_ICON[slug] })),
    visas: Object.fromEntries(Object.entries(VISAS).map(([g, list]) => [g, list.map(slug => ({ slug, name: getVisa(slug).name }))])),
    countries: COUNTRIES,
    regions: REGION,
  };
}
