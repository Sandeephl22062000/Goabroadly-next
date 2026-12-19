// The two kinds of request the website sends, each its own admin module: contact-form enquiries (/enquiries) and
// consultation bookings (/bookings). Plain data, so both server and client code can import it.

export const REQUEST_KINDS = {
  enquiries: {
    type: "CONTACT",
    path: "/enquiries",
    title: "Enquiries",
    description: "Everyone who sent the enquiry form on the Contact page.",
    one: "enquiry",
    many: "enquiries",
    oneTitle: "Enquiry",
    file: "enquiries",
  },
  bookings: {
    type: "CONSULTATION",
    path: "/bookings",
    title: "Consultation bookings",
    description: "Free consultations booked on the home page and the Free Assessment page.",
    one: "booking",
    many: "bookings",
    oneTitle: "Consultation booking",
    file: "consultation-bookings",
  },
} as const;

export type RequestKind = keyof typeof REQUEST_KINDS;
export type RequestType = (typeof REQUEST_KINDS)[RequestKind]["type"];
export type RequestStatus = "NEW" | "READ" | "ARCHIVED";

export const kindOf = (type: RequestType): RequestKind => (type === "CONTACT" ? "enquiries" : "bookings");
/** "1 enquiry", "3 bookings" */
export const countOf = (kind: RequestKind, n: number): string => `${n} ${n === 1 ? REQUEST_KINDS[kind].one : REQUEST_KINDS[kind].many}`;

export const STATUS_LABEL: Record<RequestStatus, string> = { NEW: "New", READ: "Read", ARCHIVED: "Archived" };
// the status filter's choices; "open" (the default) is everything not archived
export const STATUS_FILTERS = [
  ["open", "Open (not archived)"],
  ["NEW", "New"],
  ["READ", "Read"],
  ["ARCHIVED", "Archived"],
  ["all", "Everything"],
] as const;
export type StatusFilter = (typeof STATUS_FILTERS)[number][0];
