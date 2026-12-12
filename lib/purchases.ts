import "server-only";
import type Stripe from "stripe";
import { db } from "./supabase";
import { stripe } from "./stripe";

export type PurchasedFile = { id: string; title: string; audio_path: string };

/** Verifies a Checkout session is paid and returns the tracks it unlocks. */
export async function getPurchase(sessionId: string): Promise<{ session: Stripe.Checkout.Session; title: string; files: PurchasedFile[]; zipUrl?: string | null } | null> {
  if (!/^cs_[\w]+$/.test(sessionId)) return null;
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe().checkout.sessions.retrieve(sessionId);
  } catch {
    return null;
  }
  if (session.payment_status !== "paid") return null;

  const { item_type, item_id } = session.metadata ?? {};
  if (item_type === "track") {
    const { data } = await db().from("tracks").select("id,title,audio_path").eq("id", item_id).single();
    return data ? { session, title: data.title, files: [data] } : null;
  }
  if (item_type === "album") {
    const [{ data: album }, { data: tracks }] = await Promise.all([
      db().from("albums").select("title,zip_url").eq("id", item_id).single(),
      db().from("tracks").select("id,title,audio_path").eq("album_id", item_id).order("sort_order"),
    ]);
    return album ? { session, title: album.title, files: tracks ?? [], zipUrl: album.zip_url ?? null } : null;
  }
  return null;
}
