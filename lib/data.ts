import "server-only";
import { cache } from "react";
import { db, isConfigured, publicUrl } from "./supabase";

/** Shape the public site & player use. */
export type PublicTrack = {
  id: string;
  title: string;
  duration: string;
  src: string;
  cover: string;
  forSale: boolean;
  pricePence: number;
  featured: boolean;
  albumId: string | null;
};

export type PublicAlbum = {
  id: string;
  title: string;
  cover: string;
  pricePence: number;
  tracks: PublicTrack[];
};

export type PublicVideo = { id: string; title: string; youtubeId: string };
export type PublicImage = { id: string; src: string; alt: string; caption: string | null };
export type PublicZip = { id: string; title: string; description: string | null; fileSize: number | null };

const FALLBACK_COVER = "/logo.png";

const fmt = (s: number | null) =>
  s ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}` : "";

type TrackRow = {
  id: string; title: string; cover_path: string | null; duration_seconds: number | null;
  for_sale: boolean; price_pence: number; featured?: boolean; album_id: string | null;
};

function toTrack(r: TrackRow, albumCover?: string | null): PublicTrack {
  return {
    id: r.id,
    title: r.title,
    duration: fmt(r.duration_seconds),
    src: `/api/stream/${r.id}`,
    cover: publicUrl("covers", r.cover_path) ?? albumCover ?? FALLBACK_COVER,
    forSale: r.for_sale,
    pricePence: r.price_pence,
    featured: Boolean(r.featured),
    albumId: r.album_id,
  };
}

export const getTracks = cache(async (): Promise<PublicTrack[]> => {
  if (!isConfigured()) return [];
  const res = await db()
    .from("tracks")
    .select("id,title,cover_path,duration_seconds,for_sale,price_pence,featured,album_id,albums(cover_path)")
    .eq("published", true)
    .order("sort_order")
    .order("created_at", { ascending: false });
  let data: (TrackRow & { albums: unknown })[] | null = res.data as (TrackRow & { albums: unknown })[] | null;
  if (res.error) {
    // Fallback if `featured` column hasn't been added in Supabase yet
    const fallback = await db()
      .from("tracks")
      .select("id,title,cover_path,duration_seconds,for_sale,price_pence,album_id,albums(cover_path)")
      .eq("published", true)
      .order("sort_order")
      .order("created_at", { ascending: false });
    data = fallback.data as (TrackRow & { albums: unknown })[] | null;
  }
  return (data ?? []).map((r) => {
    const album = r.albums as unknown as { cover_path: string | null } | null;
    return toTrack(r as TrackRow, publicUrl("covers", album?.cover_path));
  });
});

export async function getAlbums(): Promise<PublicAlbum[]> {
  if (!isConfigured()) return [];
  const [{ data: albums }, tracks] = await Promise.all([
    db().from("albums").select("id,title,cover_path,price_pence").eq("published", true).order("sort_order"),
    getTracks(),
  ]);
  return (albums ?? []).map((a) => ({
    id: a.id,
    title: a.title,
    cover: publicUrl("covers", a.cover_path) ?? FALLBACK_COVER,
    pricePence: a.price_pence,
    tracks: tracks.filter((t) => t.albumId === a.id),
  }));
}

export async function getVideos(): Promise<PublicVideo[]> {
  if (!isConfigured()) return [];
  const { data } = await db().from("videos").select("id,title,youtube_id").eq("published", true).order("sort_order").order("created_at", { ascending: false });
  return (data ?? []).map((v) => ({ id: v.id, title: v.title, youtubeId: v.youtube_id }));
}

export async function getGallery(): Promise<PublicImage[]> {
  if (!isConfigured()) return [];
  const { data } = await db().from("gallery").select("id,image_path,alt,caption").order("sort_order").order("created_at", { ascending: false });
  return (data ?? []).map((g) => ({ id: g.id, src: publicUrl("gallery", g.image_path)!, alt: g.alt, caption: g.caption }));
}

export async function getZips(): Promise<PublicZip[]> {
  if (!isConfigured()) return [];
  const { data } = await db().from("zips").select("id,title,description,file_size").eq("published", true).order("sort_order").order("created_at", { ascending: false });
  return (data ?? []).map((z) => ({ id: z.id, title: z.title, description: z.description, fileSize: z.file_size }));
}
