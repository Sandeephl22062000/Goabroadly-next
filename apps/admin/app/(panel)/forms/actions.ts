"use server";
// The website forms' settings. Saving asks the site to refresh the pages with booking forms (cache tag "forms").
import { z } from "zod";
import { CACHE_TAGS } from "@ga/shared/constants";
import { consultationTimesSchema, readConsultationTimes, SETTING_KEYS } from "@ga/shared/settings";
import { mutate, type ActionResult } from "@/lib/actions";

const key = SETTING_KEYS.consultationTimes;

export async function saveConsultationTimes(input: { times: string[] }): Promise<ActionResult<string[]>> {
  return mutate({
    schema: z.object({ times: consultationTimesSchema }), input, tags: [CACHE_TAGS.forms],
    run: async ({ times }, { tx }) => {
      const before = readConsultationTimes((await tx.setting.findUnique({ where: { key } }))?.value);
      await tx.setting.upsert({ where: { key }, create: { key, value: times }, update: { value: times } });
      return {
        data: times, message: "Time slots saved",
        audit: { action: "update", entityType: "Setting", entityId: key, summary: `Changed the consultation time slots (${times.join(", ")})`, diff: { times: [before, times] } },
      };
    },
  });
}
