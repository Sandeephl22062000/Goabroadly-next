// The four topics of the /blog chips. Each post has exactly one, set here by its slug; a post added later in the admin
// that isn't listed takes the topic of its category (TOPIC_OF_CATEGORY), or Planning. To give a post another topic,
// change its line below.
export const BLOG_TOPICS = ["Planning", "Money", "Visa", "Life abroad"] as const;
export type BlogTopic = (typeof BLOG_TOPICS)[number];

export const POST_TOPIC: Record<string, BlogTopic> = {
  "choosing-the-right-study-destination": "Planning",
  "choosing-your-english-test": "Planning",
  "how-to-write-a-strong-sop": "Planning",
  "budgeting-finances-studying-abroad": "Money",
  "education-loans-explained": "Money",
  "finding-scholarships": "Money",
  "navigating-student-visa-process": "Visa",
  "visa-interview-questions": "Visa",
  "pre-departure-checklist": "Life abroad",
  "finding-student-accommodation": "Life abroad",
  "part-time-jobs-while-studying": "Life abroad",
  "top-5-tips-adapting-education-system": "Life abroad",
};

const TOPIC_OF_CATEGORY: Record<string, BlogTopic> = {
  Funding: "Money", "Visa Guide": "Visa", "Study Tips": "Life abroad", Careers: "Life abroad", Planning: "Planning", Applications: "Planning",
};

export const topicOf = (slug: string, category: string): BlogTopic => POST_TOPIC[slug] ?? TOPIC_OF_CATEGORY[category] ?? "Planning";
/** "Life abroad" → "life-abroad": the chip's key, in each card's data-tags */
export const topicKey = (t: string): string => `t-${t.toLowerCase().replace(/\s+/g, "-")}`;
