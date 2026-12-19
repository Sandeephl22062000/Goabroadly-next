"use server";
// The home page's WhatsApp button. Saving asks the site to refresh the home page (cache tag "whatsapp").
import { CACHE_TAGS } from "@ga/shared/constants";
import { SETTING_KEYS } from "@ga/shared/settings";
import { readWhatsApp, whatsappSchema, type WhatsAppButton, type WhatsAppButtonInput } from "@ga/shared/whatsapp";
import { diffOf, mutate, type ActionResult } from "@/lib/actions";

const key = SETTING_KEYS.whatsapp;

export async function saveWhatsApp(input: WhatsAppButtonInput): Promise<ActionResult<WhatsAppButton>> {
  return mutate({
    schema: whatsappSchema, input, tags: [CACHE_TAGS.whatsapp],
    run: async (data, { tx }) => {
      const before = readWhatsApp((await tx.setting.findUnique({ where: { key } }))?.value);
      await tx.setting.upsert({ where: { key }, create: { key, value: data }, update: { value: data } });
      return {
        data, message: "WhatsApp button saved",
        audit: { action: "update", entityType: "Setting", entityId: key, summary: "Changed the home page WhatsApp button", diff: diffOf(before, data) },
      };
    },
  });
}
