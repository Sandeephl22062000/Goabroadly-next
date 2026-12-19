import "server-only";
import { CACHE_TAGS } from "@ga/shared/constants";
import { SETTING_KEYS } from "@ga/shared/settings";
import { readWhatsApp, type WhatsAppButton } from "@ga/shared/whatsapp";
import { prisma } from "../server/db";
import { cached } from "./cache";

/** The home page's WhatsApp button as set in the admin (WhatsApp button), or its default when nothing has been saved. */
export const getWhatsApp = cached(
  async (): Promise<WhatsAppButton> => readWhatsApp((await prisma.setting.findUnique({ where: { key: SETTING_KEYS.whatsapp }, select: { value: true } }))?.value),
  "whatsapp:button",
  [CACHE_TAGS.whatsapp],
);
