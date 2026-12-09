import { requireAdmin } from "@/lib/auth";
import { db, isConfigured } from "@/lib/supabase";

const BUCKETS = ["audio", "covers", "gallery", "zips"] as const;
const EXT: Record<string, RegExp> = {
  audio: /^(mp3|m4a|wav|ogg|flac)$/,
  covers: /^(jpg|jpeg|png|webp|gif|avif)$/,
  gallery: /^(jpg|jpeg|png|webp|gif|avif)$/,
  zips: /^(zip)$/,
};

/** Returns a signed upload URL so the browser can upload large files straight to Supabase Storage. */
export async function POST(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  if (!isConfigured()) return Response.json({ error: "Supabase is not configured yet. Add NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY to .env.local and restart the server." }, { status: 503 });

  const { bucket, filename } = (await req.json()) as { bucket: (typeof BUCKETS)[number]; filename: string };
  if (!BUCKETS.includes(bucket)) return Response.json({ error: "Bad bucket" }, { status: 400 });
  const ext = (filename.split(".").pop() || "").toLowerCase();
  if (!EXT[bucket].test(ext)) return Response.json({ error: `File type .${ext} not allowed` }, { status: 400 });

  const base = filename.replace(/\.[^.]+$/, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 60) || "file";
  const path = `${Date.now()}-${base}.${ext}`;
  const { data, error } = await db().storage.from(bucket).createSignedUploadUrl(path);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ path: data.path, token: data.token });
}
