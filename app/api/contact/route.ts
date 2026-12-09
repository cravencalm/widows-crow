import { Resend } from "resend";
import { site } from "@/lib/site";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  if (!body) return Response.json({ error: "Invalid request" }, { status: 400 });

  const { name = "", email = "", subject = "", message = "", company = "" } = body as Record<string, string>;

  // Honeypot: bots fill hidden field
  if (company) return Response.json({ ok: true });

  if (!name.trim() || !message.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return Response.json({ error: "Please fill in your name, a valid email and a message." }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({ error: "Email is not configured yet." }, { status: 500 });

  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from: process.env.CONTACT_FROM ?? "Widow's Crow Website <website@widowscrow.com>",
    to: process.env.CONTACT_TO ?? site.email,
    replyTo: email,
    subject: `[widowscrow.com] ${subject.slice(0, 150) || "New message"} — ${name.slice(0, 100)}`,
    html: `<p><strong>From:</strong> ${esc(name)} &lt;${esc(email)}&gt;</p><p>${esc(message.slice(0, 5000)).replace(/\n/g, "<br>")}</p>`,
  });

  if (error) return Response.json({ error: "Could not send message. Please try again." }, { status: 502 });
  return Response.json({ ok: true });
}
