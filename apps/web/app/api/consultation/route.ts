import { dayToDate } from "@ga/shared/constants";
import { consultationSchema } from "@ga/shared/forms";
import { prisma } from "@/lib/server/db";
import { handleFormPost } from "@/lib/server/inquiries";
import { notifyTeam } from "@/lib/server/mail";
import { sourcePage } from "@/lib/server/request";

// Free consultation bookings: the home page's booking form and the /free-assessment form both post here
// ({ fullName, email, phone, preferredDate, preferredTime, notes }). Saved for the admin inbox; the team is emailed if SMTP is set up.
export async function POST(req: Request) {
  return handleFormPost(req, consultationSchema, async (d, ipHash) => {
    await prisma.inquiry.create({
      data: {
        type: "CONSULTATION", name: d.fullName, email: d.email, phone: d.phone,
        preferredDate: dayToDate(d.preferredDate), preferredTime: d.preferredTime, notes: d.notes || null,
        sourcePage: sourcePage(req, "/free-assessment"), ipHash, userAgent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
      },
    });
    await notifyTeam(`New consultation booking from ${d.fullName}`, [
      ["Name", d.fullName], ["Email", d.email], ["Phone", d.phone], ["Preferred date", d.preferredDate], ["Preferred time", d.preferredTime], ["Notes", d.notes],
    ]);
  });
}
