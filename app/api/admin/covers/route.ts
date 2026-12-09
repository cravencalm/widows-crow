import { requireAdmin } from "@/lib/auth";
import { db, isConfigured } from "@/lib/supabase";

/** Lists uploaded artwork files in the public `covers` bucket. */
export async function GET(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  if (!isConfigured()) return Response.json({ error: "Supabase is not configured yet." }, { status: 503 });

  const { data, error } = await db().storage.from("covers").list("", {
    limit: 100,
    sortBy: { column: "created_at", order: "desc" },
  });
  if (error) return Response.json({ error: error.message }, { status: 500 });

  const files = (data ?? [])
    .filter((f) => f.name && !f.name.startsWith("."))
    .map((f) => ({ name: f.name, created_at: f.created_at ?? null }));
  return Response.json(files);
}

/** Deletes an artwork file from the `covers` bucket. */
export async function DELETE(req: Request) {
  const denied = await requireAdmin(req);
  if (denied) return denied;
  if (!isConfigured()) return Response.json({ error: "Supabase is not configured yet." }, { status: 503 });

  const path = new URL(req.url).searchParams.get("path");
  if (!path) return Response.json({ error: "Missing path" }, { status: 400 });

  const { error } = await db().storage.from("covers").remove([path]);
  if (error) return Response.json({ error: error.message }, { status: 500 });
  return Response.json({ ok: true });
}
