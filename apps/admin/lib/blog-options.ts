import "server-only";
import { prisma } from "./db";

/** The topic and stage choices for the post form, in their site order. */
export async function blogOptions() {
  const [cats, stages] = await Promise.all([
    prisma.blogCategory.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
    prisma.blogStage.findMany({ orderBy: { sortOrder: "asc" }, select: { id: true, name: true } }),
  ]);
  return { categories: cats.map(c => ({ value: c.id, label: c.name })), stages: stages.map(s => ({ value: s.id, label: s.name })) };
}
