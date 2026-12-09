import { prisma } from "@/lib/db";
import { currentUser } from "@/lib/session";
import { csvCell as cell } from "@/lib/csv";
import { inboxQuery, inboxWhere } from "@/lib/inbox";

// The inbox as a CSV file, with the filters currently applied (cells escaped by lib/csv.ts).
export async function GET(req: Request) {
  const user = await currentUser();
  if (!user || user.mustChangePassword) return new Response("Not signed in", { status: 401 });
  const f = inboxQuery.parse(Object.fromEntries(new URL(req.url).searchParams));
  const rows = await prisma.inquiry.findMany({ where: inboxWhere(f), orderBy: { createdAt: "desc" }, take: 10_000 });
  const head = ["Received", "Type", "Status", "Name", "Email", "Phone", "Country", "Service", "Message", "Preferred date", "Preferred time", "Notes", "Sent from"];
  const lines = rows.map(r => [r.createdAt, r.type, r.status, r.name, r.email, r.phone, r.country, r.service, r.message,
    r.preferredDate?.toISOString().slice(0, 10), r.preferredTime, r.notes, r.sourcePage].map(cell).join(","));
  await prisma.auditLog.create({ data: { userId: user.id, action: "export", entityType: "Inquiry", summary: `Exported ${rows.length} requests as CSV` } });
  const name = `goabroadly-requests-${new Date().toISOString().slice(0, 10)}.csv`;
  // a byte-order mark so Excel reads the file as UTF-8
  return new Response("\uFEFF" + [head.join(","), ...lines].join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
