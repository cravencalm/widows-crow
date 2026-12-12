import { db } from "@/lib/supabase";
import { stripe, siteUrl } from "@/lib/stripe";
import { MIN_TRACK_PENCE } from "@/lib/utils";

/** Creates a Stripe Checkout session. Buyer may pay more than the minimum ("pay what you want"). */
export async function POST(req: Request) {
  try {
    const { type, id, amount } = (await req.json().catch(() => ({}))) as { type?: string; id?: string; amount?: number };
    if ((type !== "track" && type !== "album") || !id) return Response.json({ error: "Invalid request" }, { status: 400 });

    const table = type === "track" ? "tracks" : "albums";
    const { data: item } = await db().from(table).select("*").eq("id", id).eq("published", true).single();
    if (!item || (type === "track" && !item.for_sale)) return Response.json({ error: "Not available" }, { status: 404 });

    const min = Math.max(item.price_pence, type === "track" ? MIN_TRACK_PENCE : 50);
    const pence = Math.round(Number(amount) || min);
    if (pence < min) return Response.json({ error: `Minimum is £${(min / 100).toFixed(2)}` }, { status: 400 });
    if (pence > 50000) return Response.json({ error: "That's very generous — maximum is £500" }, { status: 400 });

    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: [{
        quantity: 1,
        price_data: {
          currency: "gbp",
          unit_amount: pence,
          product_data: { name: `Widow's Crow — ${item.title}${type === "album" ? " (Album)" : ""}`, description: type === "album" ? "MP3 album — ZIP download" : "MP3 download" },
        },
      }],
      metadata: { item_type: type, item_id: id },
      success_url: `${siteUrl()}/download/{CHECKOUT_SESSION_ID}`,
      cancel_url: `${siteUrl()}/music`,
    });

    return Response.json({ url: session.url });
  } catch (e) {
    console.error("checkout error", e);
    return Response.json({ error: (e as Error).message || "Checkout unavailable" }, { status: 500 });
  }
}
