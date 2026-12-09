"use client";

import { createClient } from "@supabase/supabase-js";

const supa = () => createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

/** Upload a file straight from the browser to Supabase Storage via a server-issued signed URL. */
export async function uploadFile(bucket: "audio" | "covers" | "gallery" | "zips", file: File): Promise<string> {
  const res = await fetch("/api/admin/upload-url", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ bucket, filename: file.name }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Upload failed");
  const { error } = await supa().storage.from(bucket).uploadToSignedUrl(data.path, data.token, file, { contentType: file.type });
  if (error) throw new Error(error.message);
  return data.path as string;
}

/** Read an audio file's length in seconds without uploading it. */
export function audioDuration(file: File): Promise<number | null> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const a = new Audio();
    a.preload = "metadata";
    a.onloadedmetadata = () => { URL.revokeObjectURL(url); resolve(Math.round(a.duration) || null); };
    a.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    a.src = url;
  });
}

export async function api<T = unknown>(table: string, method: "GET" | "POST" | "PATCH" | "DELETE", body?: unknown): Promise<T> {
  const url = method === "DELETE" ? `/api/admin/${table}?id=${(body as { id: string }).id}` : `/api/admin/${table}`;
  const res = await fetch(url, {
    method,
    headers: body && method !== "DELETE" ? { "Content-Type": "application/json" } : undefined,
    body: body && method !== "DELETE" ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) { window.location.href = "/admin/login"; throw new Error("Signed out"); }
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data as T;
}

export const coverUrl = (bucket: "covers" | "gallery", path: string | null) =>
  path ? `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${bucket}/${path}` : null;
