import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { db, isConfigured } from "@/lib/supabase";
import { parseYouTubeId } from "@/lib/utils";

type Spec = { fields: string[]; files: Record<string, "audio" | "covers" | "gallery" | "zips"> };

// Whitelist of editable tables & columns.
const TABLES: Record<string, Spec> = {
  tracks: {
    fields: ["title", "audio_path", "cover_path", "duration_seconds", "album_id", "for_sale", "price_pence", "published", "featured", "sort_order"],
    files: { audio_path: "audio", cover_path: "covers" },
  },
  albums: { fields: ["title", "cover_path", "price_pence", "published", "sort_order", "zip_url"], files: { cover_path: "covers" } },
  videos: { fields: ["title", "youtube_id", "published", "sort_order"], files: {} },
  gallery: { fields: ["image_path", "alt", "caption", "sort_order"], files: { image_path: "gallery" } },
  zips: { fields: ["title", "file_path", "file_size", "description", "published", "sort_order"], files: { file_path: "zips" } },
};

type Ctx = { params: Promise<{ table: string }> };

function pick(spec: Spec, body: Record<string, unknown>) {
  const out: Record<string, unknown> = {};
  for (const f of spec.fields) if (f in body) out[f] = body[f] === "" ? null : body[f];
  if (typeof out.youtube_id === "string") {
    const id = parseYouTubeId(out.youtube_id);
    if (!id) throw new Error("That doesn't look like a YouTube link");
    out.youtube_id = id;
  }
  if ("zip_url" in out && out.zip_url !== null) {
    let ok = false;
    try {
      const u = new URL(String(out.zip_url).trim());
      ok = u.protocol === "https:" && (u.hostname === "drive.google.com" || u.hostname === "docs.google.com");
      out.zip_url = u.toString();
    } catch { /* invalid URL */ }
    if (!ok) throw new Error("ZIP link must be an https://drive.google.com or docs.google.com link");
  }
  if ("price_pence" in out) out.price_pence = Math.max(50, Math.round(Number(out.price_pence) || 0));
  return out;
}

const refresh = () => revalidatePath("/", "layout");

async function guard(req: Request, ctx: Ctx) {
  const denied = await requireAdmin(req);
  if (denied) return { denied };
  if (!isConfigured()) return { denied: Response.json({ error: "Supabase is not configured yet. Add your Supabase keys to .env.local and restart the server." }, { status: 503 }) };
  const { table } = await ctx.params;
  const spec = TABLES[table];
  if (!spec) return { denied: Response.json({ error: "Unknown table" }, { status: 404 }) };
  return { table, spec };
}

export async function GET(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx);
  if (g.denied) return g.denied;
  const { data, error } = await db().from(g.table!).select("*").order("sort_order").order("created_at", { ascending: false });
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json(data);
}

export async function POST(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx);
  if (g.denied) return g.denied;
  try {
    const { data, error } = await db().from(g.table!).insert(pick(g.spec!, await req.json())).select().single();
    if (error) throw error;
    refresh();
    return Response.json(data);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function PATCH(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx);
  if (g.denied) return g.denied;
  try {
    const body = await req.json();
    if (!body.id) throw new Error("Missing id");
    const { data, error } = await db().from(g.table!).update(pick(g.spec!, body)).eq("id", body.id).select().single();
    if (error) throw error;
    refresh();
    return Response.json(data);
  } catch (e) {
    return Response.json({ error: (e as Error).message }, { status: 400 });
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  const g = await guard(req, ctx);
  if (g.denied) return g.denied;
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return Response.json({ error: "Missing id" }, { status: 400 });

  const { data: row } = await db().from(g.table!).select("*").eq("id", id).single();
  const { error } = await db().from(g.table!).delete().eq("id", id);
  if (error) return Response.json({ error: error.message }, { status: 500 });

  // Clean up stored files
  if (row) {
    for (const [col, bucket] of Object.entries(g.spec!.files)) {
      if (row[col]) await db().storage.from(bucket).remove([row[col]]);
    }
  }
  refresh();
  return Response.json({ ok: true });
}
