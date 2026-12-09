import { db } from "@/lib/supabase";

/** Redirects to a short-lived signed download URL for a published ZIP archive. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: zip } = await db().from("zips").select("title,file_path").eq("id", id).eq("published", true).single();
  if (!zip) return new Response("Not found", { status: 404 });

  const name = `Widow's Crow - ${zip.title}.zip`.replace(/[\\/:*?"<>|]/g, "");
  const { data, error } = await db().storage.from("zips").createSignedUrl(zip.file_path, 600, { download: name });
  if (error || !data) return new Response("Unavailable", { status: 500 });
  return Response.redirect(data.signedUrl, 302);
}
