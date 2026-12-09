// What a new item's form starts with, and other plain data the forms share. Not a client module, so server pages
// can pass these values to the client forms.
import { emptyDoc, type BlogPostInput, type CountryInput, type GuideInput, type ServiceInput } from "@ga/shared";

export const emptyService: ServiceInput = {
  slug: "", name: "", intro: "", overview: [""], benefits: [], steps: [], why: [], icon: "check", tint: "#2F6BFF", stage: "PLAN", status: "DRAFT", faqs: [],
};

// the hand-drawn landmark sketches on the postcards (apps/web/lib/landmarks.js), by index
export const LANDMARKS = ["Big Ben", "CN Tower", "Sydney Opera House", "Statue of Liberty", "Brandenburg Gate", "The Spire and Ha'penny Bridge", "Sky Tower", "Eiffel Tower", "Dutch windmill", "Marina Bay Sands"];

export const emptyCountry: CountryInput = {
  slug: "", name: "", shortName: "", city: "", airportCode: "", region: "EUROPE", ink: "#23469E", landmarkIndex: -1, tag: "", overview: [""],
  helps: [], visaName: "", visaRequirements: [""], visaProcessingTime: "", visaHelps: [], why: [], universities: [], careers: [],
  status: "DRAFT", faqs: [], seoTitle: "", seoDescription: "", ogImageId: null,
};

export const emptyGuide: GuideInput = {
  summary: "", intro: [""], universities: [], fees: [], scholarships: [], life: [], visa: [], status: "DRAFT", faqs: [],
  seoTitle: "", seoDescription: "", ogImageId: null,
};

export function emptyPost(categoryId: string, stageId: string, today: string): BlogPostInput {
  return {
    slug: "", title: "", shortTitle: "", excerpt: "", categoryId, stageId, publishedAt: today, intro: [""],
    sections: [{ anchor: "", heading: "", body: emptyDoc() }], takeaways: [], related: [], color: "#2F5BE0", icon: "pen", status: "DRAFT",
    seoTitle: "", seoDescription: "", ogImageId: null,
  };
}
