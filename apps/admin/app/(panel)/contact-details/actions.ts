"use server";
// The phone number and email shown across the site. Saving asks the site to refresh every page (they are in the
// footer) under the cache tag "contact"; the admin's PDF reports read them when they are made.
import { CACHE_TAGS } from "@ga/shared/constants";
import { contactDetailsSchema, readContactDetails, type ContactDetails, type ContactDetailsInput } from "@ga/shared/contact";
import { SETTING_KEYS } from "@ga/shared/settings";
import { diffOf, mutate, type ActionResult } from "@/lib/actions";

const key = SETTING_KEYS.contactDetails;

export async function saveContactDetails(input: ContactDetailsInput): Promise<ActionResult<ContactDetails>> {
  return mutate({
    schema: contactDetailsSchema, input, tags: [CACHE_TAGS.contact],
    run: async (data, { tx }) => {
      const before = readContactDetails((await tx.setting.findUnique({ where: { key } }))?.value);
      await tx.setting.upsert({ where: { key }, create: { key, value: data }, update: { value: data } });
      return {
        data, message: "Contact details saved",
        audit: { action: "update", entityType: "Setting", entityId: key, summary: `Changed the contact details (${data.phone}, ${data.email})`, diff: diffOf(before, data) },
      };
    },
  });
}
