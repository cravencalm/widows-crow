import { db } from "@/lib/supabase";
import { getPurchase } from "@/lib/purchases";

/** /api/download?session=cs_…&track=uuid → signed download URL (10 min) after verifying payment with Stripe. */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const purchase = await getPurchase(u.searchParams.get("session") ?? "");
  if (!purchase) return new Response("Purchase not found or not paid", { status: 403 });

  const file = purchase.files.find((f) => f.id === u.searchParams.get("track"));
  if (!file) return new Response("Track not part of this purchase", { status: 403 });

  const ext = file.audio_path.split(".").pop();
  const name = `Widow's Crow - ${file.title}.${ext}`.replace(/[\\/:*?"<>|]/g, "");
  const { data, error } = await db().storage.from("audio").createSignedUrl(file.audio_path, 600, { download: name });
  if (error || !data) return new Response("Unavailable", { status: 500 });
  return Response.redirect(data.signedUrl, 302);
}
