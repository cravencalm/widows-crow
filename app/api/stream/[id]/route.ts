import { db } from "@/lib/supabase";

/** Free full-length streaming: redirect to a short-lived signed URL for a published track. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: track } = await db().from("tracks").select("audio_path").eq("id", id).eq("published", true).single();
  if (!track) return new Response("Not found", { status: 404 });

  const { data, error } = await db().storage.from("audio").createSignedUrl(track.audio_path, 60 * 60 * 3);
  if (error || !data) return new Response("Unavailable", { status: 500 });
  return Response.redirect(data.signedUrl, 302);
}
