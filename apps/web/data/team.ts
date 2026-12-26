// The counsellors shown on /about ("Meet your counsellors", components/about/TeamCards.tsx).
// These are PLACEHOLDERS: no names, roles or credentials have been invented. Replace each entry with a real member of
// the team (with their consent) and set `placeholder: false`; add a photo under public/team/ and its path in `photo`.

export const TODO_REAL_PERSON = "TODO_REAL_PERSON";

export type Counsellor = {
  name: string;
  role: string;
  /** a square photo under /public (e.g. "/team/name.webp"); without one, an outline portrait stands in */
  photo?: string;
  credentials: string[];
  languages: string[];
  /** the destinations they advise on */
  countries: string[];
  placeholder: boolean;
};

const placeholder = (): Counsellor => ({
  name: TODO_REAL_PERSON,
  role: `${TODO_REAL_PERSON}: role`,
  credentials: [`${TODO_REAL_PERSON}: qualifications and certifications`],
  languages: [`${TODO_REAL_PERSON}: languages spoken`],
  countries: [`${TODO_REAL_PERSON}: destinations they advise on`],
  placeholder: true,
});

export const TEAM: Counsellor[] = [placeholder(), placeholder(), placeholder()];
