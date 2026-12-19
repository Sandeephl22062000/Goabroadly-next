import "server-only";
import { CACHE_TAGS } from "@ga/shared/constants";
import type { FormChoices } from "@ga/shared/forms";
import { readConsultationTimes, SETTING_KEYS } from "@ga/shared/settings";
import { prisma } from "../server/db";
import { cached } from "./cache";

/**
 * What the public forms offer: the published countries and services (by name, in site order) and the consultation
 * time slots set in the admin. The pages show these and the API routes accept only these, so both always agree.
 */
export const getFormChoices = cached(
  async (): Promise<FormChoices> => {
    const [countries, services, times] = await Promise.all([
      prisma.country.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { name: true } }),
      prisma.service.findMany({ where: { status: "PUBLISHED" }, orderBy: { sortOrder: "asc" }, select: { name: true } }),
      prisma.setting.findUnique({ where: { key: SETTING_KEYS.consultationTimes }, select: { value: true } }),
    ]);
    return { countries: countries.map(c => c.name), services: services.map(s => s.name), times: readConsultationTimes(times?.value) };
  },
  "forms:choices",
  [CACHE_TAGS.countries, CACHE_TAGS.services, CACHE_TAGS.forms],
);
