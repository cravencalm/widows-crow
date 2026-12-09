import type Stripe from "stripe";
import { Resend } from "resend";
import { db } from "@/lib/supabase";
import { stripe, siteUrl } from "@/lib/stripe";

/** Stripe webhook: records the purchase and emails the buyer a permanent link to their downloads. */
export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!sig || !secret) return new Response("Missing signature", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), sig, secret);
  } catch (e) {
    return new Response(`Webhook error: ${(e as Error).message}`, { status: 400 });
  }

  if (event.type === "checkout.session.completed") {
    const s = event.data.object as Stripe.Checkout.Session;
    if (s.payment_status === "paid" && s.metadata?.item_id) {
      const email = s.customer_details?.email ?? null;
      const { error } = await db().from("purchases").upsert(
        { stripe_session_id: s.id, item_type: s.metadata.item_type, item_id: s.metadata.item_id, email, amount_pence: s.amount_total },
        { onConflict: "stripe_session_id", ignoreDuplicates: true }
      );
      if (error) console.error("purchase insert failed", error);

      if (email && process.env.RESEND_API_KEY) {
        const link = `${siteUrl()}/download/${s.id}`;
        await new Resend(process.env.RESEND_API_KEY).emails.send({
          from: process.env.CONTACT_FROM ?? "Widow's Crow <website@widowscrow.com>",
          to: email,
          subject: "Your Widow's Crow download",
          html: `<p>Thank you for supporting Widow's Crow.</p><p><a href="${link}">Download your music here</a> — keep this email, the link works any time.</p>`,
        }).catch((e) => console.error("email failed", e));
      }
    }
  }
  return Response.json({ received: true });
}
