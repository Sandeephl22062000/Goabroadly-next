// The journey passport on /visa-types (components/JourneyPassport.jsx): what each country's spread prints besides the
// country's own name, city and airport code (which come from the database). A published country missing here still
// gets a spread, with a globe for its landmark, its ink from the database and its main visa as the only option.

/** @type {Record<string, { landmark: string, ink: string, visas: string[] }>} */
export const PASSPORT = {
  uk: { landmark: "Big Ben", ink: "#23469E", visas: ["Study", "Work", "Visit", "Settle"] },
  canada: { landmark: "CN Tower", ink: "#B12F2B", visas: ["Study", "Work", "PR", "Visit"] },
  australia: { landmark: "Sydney Opera House", ink: "#0F6E78", visas: ["Study", "Work", "Visit", "PR"] },
  usa: { landmark: "Statue of Liberty", ink: "#2E6B4B", visas: ["Study", "Work", "Visit", "Settle"] },
  germany: { landmark: "Brandenburg Gate", ink: "#8A4B12", visas: ["Study", "Work", "EU Blue Card"] },
  ireland: { landmark: "The Spire and Ha'penny Bridge", ink: "#1F6F43", visas: ["Study", "Work", "Visit", "PR"] },
  "new-zealand": { landmark: "Sky Tower", ink: "#27578F", visas: ["Study", "Work", "Visit", "PR"] },
  france: { landmark: "Eiffel Tower", ink: "#6B2D82", visas: ["Study", "Work", "Visit"] },
  netherlands: { landmark: "Dutch windmill", ink: "#B4531A", visas: ["Study", "Work", "Visit"] },
  singapore: { landmark: "Marina Bay Sands", ink: "#9E2560", visas: ["Study", "Work", "Visit"] },
};

/** Where each visa option printed in the passport is explained on /visa-types. */
export const VISA_ANCHOR = {
  Study: "student-visa", Work: "skilled-worker-visa", "EU Blue Card": "skilled-worker-visa",
  Visit: "visitor-visa", PR: "permanent-residency", Settle: "permanent-residency",
};

/**
 * The spreads, one per published country, in site order.
 * @param {{ slug: string, name: string, short: string, city: string, code: string, ink: string, visaName: string }[]} countries
 */
export function passportPages(countries) {
  return countries.map(c => {
    const p = PASSPORT[c.slug];
    return {
      slug: c.slug, name: c.short || c.name, city: c.city, code: c.code,
      landmark: p?.landmark ?? c.city, ink: p?.ink ?? c.ink, visas: p?.visas ?? [c.visaName],
    };
  });
}
