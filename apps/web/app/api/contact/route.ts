import { contactSchema } from "@ga/shared/forms";
import { prisma } from "@/lib/server/db";
import { handleFormPost } from "@/lib/server/inquiries";
import { notifyTeam } from "@/lib/server/mail";
import { sourcePage } from "@/lib/server/request";

// The /contact inquiry form. Saves the inquiry for the admin inbox, then emails the team if SMTP is set up.
export async function POST(req: Request) {
  return handleFormPost(req, contactSchema, async (d, ipHash) => {
    await prisma.inquiry.create({
      data: {
        type: "CONTACT", name: d.name, email: d.email, phone: d.phone, country: d.country, service: d.service, message: d.message,
        sourcePage: sourcePage(req, "/contact"), ipHash, userAgent: req.headers.get("user-agent")?.slice(0, 300) ?? null,
      },
    });
    await notifyTeam(`New inquiry from ${d.name}`, [
      ["Name", d.name], ["Email", d.email], ["Phone", d.phone], ["Country", d.country], ["Service", d.service], ["Message", d.message],
    ]);
  });
}
