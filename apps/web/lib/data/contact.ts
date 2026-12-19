import "server-only";
import { CACHE_TAGS } from "@ga/shared/constants";
import { readContactDetails, type ContactDetails } from "@ga/shared/contact";
import { SETTING_KEYS } from "@ga/shared/settings";
import { prisma } from "../server/db";
import { cached } from "./cache";

/** The phone number and email shown across the site, as set in the admin (Contact details). */
export const getContact = cached(
  async (): Promise<ContactDetails> => readContactDetails((await prisma.setting.findUnique({ where: { key: SETTING_KEYS.contactDetails }, select: { value: true } }))?.value),
  "contact:details",
  [CACHE_TAGS.contact],
);
