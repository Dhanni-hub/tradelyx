import { prisma } from "@/lib/db/client";
import { createEmailTransport } from "@/lib/email/transport";

interface ContactEmail {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export async function sendContactToAdmins(input: ContactEmail) {
  const { from, transport } = createEmailTransport(
    "Support email is not configured yet. Please use WhatsApp support or try again later."
  );
  const admins = await prisma.user.findMany({
    where: { isActive: true, role: { in: ["ADMIN", "SUPER_ADMIN"] } },
    select: { email: true },
  });
  const recipients = [...new Set(admins.map((admin) => admin.email.trim()).filter(Boolean))];
  if (!recipients.length) throw new Error("No active administrator email addresses are configured.");

  const results = await Promise.allSettled(recipients.map((to) => transport.sendMail({
    from,
    to,
    replyTo: input.email,
    subject: `[TRADElyx Support] ${(input.subject || "Contact request").replace(/[\r\n]+/g, " ")}`,
    text: [
      "New contact form submission",
      `Name: ${input.name}`,
      `Email: ${input.email}`,
      `Subject: ${input.subject || "(not provided)"}`,
      "",
      input.message,
    ].join("\n"),
  })));
  await transport.close();

  const delivered = results.filter((result) => result.status === "fulfilled").length;
  if (delivered === 0) {
    console.error("Contact email could not be delivered to any active administrator.");
    throw new Error("We could not deliver your message to support right now. Please try WhatsApp support or try again later.");
  }
  if (delivered < recipients.length) {
    console.error(`Contact email reached ${delivered} of ${recipients.length} active administrators.`);
  }
  return { delivered, total: recipients.length };
}
