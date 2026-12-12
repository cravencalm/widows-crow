"use client";

import { useCallback, useEffect, useState } from "react";
import {
  FaMusic,
  FaCompactDisc,
  FaYoutube,
  FaImages,
  FaImage,
  FaFileArchive,
  FaDownload,
  FaTrash,
  FaSignOutAlt,
  FaExternalLinkAlt,
  FaCloudUploadAlt,
  FaCheck,
  FaExclamationTriangle,
  FaPlus,
  FaArrowUp,
  FaArrowDown,
  FaChevronUp,
  FaChevronDown,
} from "react-icons/fa";
import { api, audioDuration, coverUrl, uploadFile } from "./client";
import { gbp, MIN_TRACK_PENCE, parseYouTubeId } from "@/lib/utils";

type Track = { id: string; title: string; audio_path: string; cover_path: string | null; duration_seconds: number | null; album_id: string | null; for_sale: boolean; price_pence: number; published: boolean; featured?: boolean; sort_order: number };
type Album = { id: string; title: string; cover_path: string | null; price_pence: number; published: boolean; sort_order: number; zip_url?: string | null };
type Video = { id: string; title: string; youtube_id: string; published: boolean; sort_order: number };
type Photo = { id: string; image_path: string; alt: string; caption: string | null; sort_order: number };
type ZipFile = { id: string; title: string; file_path: string; file_size: number | null; description: string | null; published: boolean; sort_order: number };
type CoverAsset = { name: string; created_at: string | null };

const TABS = [
  { key: "tracks", label: "Tracks (MP3)", icon: <FaMusic /> },
  { key: "albums", label: "Albums", icon: <FaCompactDisc /> },
  { key: "artwork", label: "Artwork", icon: <FaImage /> },
  { key: "zips", label: "ZIP Files", icon: <FaFileArchive /> },
  { key: "videos", label: "YouTube Videos", icon: <FaYoutube /> },
  { key: "gallery", label: "Gallery", icon: <FaImages /> },
] as const;
type Tab = (typeof TABS)[number]["key"];

/* ---------- shared helpers ---------- */

function useList<T>(table: string) {
  const [items, setItems] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const reload = useCallback(async () => {
    try {
      setItems(await api<T[]>(table, "GET"));
    } finally {
      setLoading(false);
    }
  }, [table]);
  useEffect(() => { reload(); }, [reload]);
  return { items, setItems, loading, reload };
}

function Drop({ accept, multiple, label, onFiles, id }: { accept: string; multiple?: boolean; label: string; onFiles: (f: File[]) => void; id: string }) {
  const [over, setOver] = useState(false);
  return (
    <label
      htmlFor={id}
      className={`cms-drop${over ? " over" : ""}`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => { e.preventDefault(); setOver(false); onFiles(Array.from(e.dataTransfer.files)); }}
    >
      <FaCloudUploadAlt size={30} />
      <strong>{label}</strong>
      <small>Drag &amp; drop or click to choose from your computer</small>
      <input id={id} type="file" accept={accept} multiple={multiple} hidden onChange={(e) => { onFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
    </label>
  );
}

const Price = ({ value, min, onSave, id }: { value: number; min: number; onSave: (p: number) => void; id: string }) => (
  <input
    id={id}
    className="cms-input"
    style={{ width: 92, padding: "6px 10px" }}
    type="number"
    step="0.50"
    min={min / 100}
    defaultValue={(value / 100).toFixed(2)}
    aria-label="Price in pounds"
    onBlur={(e) => {
      const p = Math.max(min, Math.round(parseFloat(e.target.value) * 100) || min);
      e.target.value = (p / 100).toFixed(2);
      if (p !== value) onSave(p);
    }}
  />
);

const Text = ({ value, onSave, id, placeholder }: { value: string; onSave: (v: string) => void; id: string; placeholder?: string }) => (
  <input
    id={id}
    className="cms-input"
    defaultValue={value}
    placeholder={placeholder}
    onBlur={(e) => e.target.value.trim() !== value && onSave(e.target.value.trim())}
  />
);

const Toggle = ({ on, onChange, label, id }: { on: boolean; onChange: (v: boolean) => void; label: string; id: string }) => (
  <label className="cms-toggle" htmlFor={id}>
    <input id={id} type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} />
    {label}
  </label>
);

function formatBytes(bytes: number | null) {
  if (!bytes) return "";
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/* ---------- Tracks (MP3) ---------- */

function TracksTab({ notify }: { notify: (m: string, err?: boolean) => void }) {
  const { items, setItems, loading, reload } = useList<Track>("tracks");
  const { items: albums } = useList<Album>("albums");
  const [queue, setQueue] = useState<string[]>([]);
  const [albumId, setAlbumId] = useState("");
  const [coverFile, setCoverFile] = useState<File | null>(null);

  async function addTracks(files: File[]) {
    const audio = files.filter((f) => /\.(mp3|m4a|wav|ogg|flac)$/i.test(f.name));
    if (!audio.length) return notify("Please choose MP3 or audio files", true);
    let uploadedCoverPath: string | null = null;
    if (coverFile) {
      try {
        uploadedCoverPath = await uploadFile("covers", coverFile);
      } catch (e) {
        return notify(`Cover upload failed: ${(e as Error).message}`, true);
      }
    }
    for (const f of audio) {
      setQueue((q) => [...q, f.name]);
      try {
        const [path, duration] = await Promise.all([uploadFile("audio", f), audioDuration(f)]);
        await api("tracks", "POST", {
          title: f.name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " ").trim(),
          audio_path: path,
          cover_path: uploadedCoverPath,
          duration_seconds: duration,
          album_id: albumId || null,
          for_sale: true,
          price_pence: MIN_TRACK_PENCE,
          published: true,
          featured: false,
          sort_order: items.length,
        });
        notify(`Uploaded “${f.name}”`);
      } catch (e) {
        notify(`${f.name}: ${(e as Error).message}`, true);
      } finally {
        setQueue((q) => q.filter((n) => n !== f.name));
      }
    }
    setCoverFile(null);
    reload();
  }

  async function update(id: string, patch: Partial<Track>) {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    try { await api("tracks", "PATCH", { id, ...patch }); notify("Saved"); } catch (e) { notify((e as Error).message, true); reload(); }
  }

  async function setCover(t: Track, files: File[]) {
    if (!files[0]) return;
    try { update(t.id, { cover_path: await uploadFile("covers", files[0]) }); } catch (e) { notify((e as Error).message, true); }
  }

  async function remove(t: Track) {
    if (!confirm(`Delete “${t.title}”? This removes the MP3 permanently.`)) return;
    await api("tracks", "DELETE", { id: t.id });
    setItems((xs) => xs.filter((x) => x.id !== t.id));
    notify("Deleted");
  }

  return (
    <>
      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Upload MP3 Tracks</h2>
        </div>
        <p className="cms-hint">Every track streams free on the site. New tracks are for sale at {gbp(MIN_TRACK_PENCE)} by default, and buyers can pay more.</p>
        <div className="cms-grid">
          <div className="cms-field">
            <label htmlFor="upload-album">Assign to Album (optional)</label>
            <select id="upload-album" className="cms-select" value={albumId} onChange={(e) => setAlbumId(e.target.value)}>
              <option value="">— Single (no album) —</option>
              {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
            </select>
          </div>
          <div className="cms-field">
            <label htmlFor="upload-track-cover">Track Artwork (optional)</label>
            <div className="cms-row">
              <label className="cms-btn" htmlFor="upload-track-cover" style={{ flex: 1, justifyContent: "center" }}>
                <FaImage size={12} /> {coverFile ? coverFile.name.slice(0, 24) : "Choose Artwork Image"}
              </label>
              {coverFile && (
                <button type="button" className="cms-btn" onClick={() => setCoverFile(null)}>Clear</button>
              )}
            </div>
            <input id="upload-track-cover" type="file" accept="image/*" hidden onChange={(e) => setCoverFile(e.target.files?.[0] ?? null)} />
          </div>
        </div>
        <Drop id="upload-tracks" accept="audio/*,.mp3" multiple label="Drop MP3 files here" onFiles={addTracks} />
        {queue.map((n) => <p key={n} className="cms-uploading">Uploading {n}…</p>)}
      </div>

      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Published &amp; Draft Tracks ({items.length})</h2>
        </div>
        {loading ? <p className="cms-hint">Loading…</p> : items.length === 0 ? <p className="cms-hint">No tracks uploaded yet.</p> : (
          <ul className="cms-list">
            {items.map((t) => (
              <li key={t.id} className="cms-item">
                <label className="cms-thumb" title="Click to change cover art">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverUrl("covers", t.cover_path) ?? "/logo.png"} alt="" />
                  <input type="file" accept="image/*" hidden onChange={(e) => setCover(t, Array.from(e.target.files ?? []))} />
                </label>
                <div className="cms-item-body">
                  <Text id={`title-${t.id}`} value={t.title} onSave={(v) => update(t.id, { title: v })} />
                  <div className="cms-row">
                    <select className="cms-select" style={{ width: "auto", padding: "6px 10px" }} value={t.album_id ?? ""} onChange={(e) => update(t.id, { album_id: e.target.value || null })} aria-label="Album">
                      <option value="">Single</option>
                      {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                    </select>
                    <Toggle id={`sale-${t.id}`} on={t.for_sale} onChange={(v) => update(t.id, { for_sale: v })} label="For sale" />
                    {t.for_sale && <span className="cms-mini-label">£<Price id={`price-${t.id}`} value={t.price_pence} min={MIN_TRACK_PENCE} onSave={(p) => update(t.id, { price_pence: p })} /></span>}
                    <Toggle id={`pub-${t.id}`} on={t.published} onChange={(v) => update(t.id, { published: v })} label="Published" />
                    <Toggle id={`feat-${t.id}`} on={Boolean(t.featured)} onChange={(v) => update(t.id, { featured: v })} label="Feature on Front Page" />
                    <label className="cms-mini-label">
                      Order:
                      <input className="cms-input" style={{ width: 64, padding: "6px 8px" }} type="number" defaultValue={t.sort_order}
                        onBlur={(e) => Number(e.target.value) !== t.sort_order && update(t.id, { sort_order: Number(e.target.value) })} />
                    </label>
                    <label className="cms-btn" style={{ padding: "6px 12px", fontSize: ".8rem" }}>
                      <FaImage size={11} /> Change Artwork
                      <input type="file" accept="image/*" hidden onChange={(e) => setCover(t, Array.from(e.target.files ?? []))} />
                    </label>
                  </div>
                  {t.published && <audio controls preload="none" src={`/api/stream/${t.id}`} className="cms-audio" />}
                </div>
                <button className="cms-btn danger" onClick={() => remove(t)} aria-label={`Delete ${t.title}`}><FaTrash size={13} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------- Albums ---------- */

const isDriveUrl = (v: string) => {
  try { const u = new URL(v); return u.protocol === "https:" && (u.hostname === "drive.google.com" || u.hostname === "docs.google.com"); } catch { return false; }
};

function ZipLink({ album, onSave }: { album: Album; onSave: (v: string | null) => Promise<boolean> }) {
  const [state, setState] = useState<"idle" | "saving" | "error">("idle");
  const has = Boolean(album.zip_url);
  return (
    <div className="cms-field" style={{ marginTop: 8 }}>
      <label htmlFor={`azip-${album.id}`}>
        Google Drive ZIP link{" "}
        {state === "saving" ? <span className="cms-mini-label">Saving…</span>
          : state === "error" ? <span className="cms-mini-label" style={{ color: "#f87171" }}><FaExclamationTriangle size={10} /> Invalid link</span>
          : has ? <span className="cms-mini-label" style={{ color: "#4ade80" }}><FaCheck size={10} /> ZIP link set</span>
          : <span className="cms-mini-label" style={{ color: "#fbbf24" }}><FaExclamationTriangle size={10} /> No ZIP yet — buyers get individual MP3s only</span>}
      </label>
      <input
        id={`azip-${album.id}`}
        className="cms-input"
        type="url"
        placeholder="https://drive.google.com/file/d/… (shared: anyone with the link)"
        defaultValue={album.zip_url ?? ""}
        onBlur={async (e) => {
          const v = e.target.value.trim();
          if (v === (album.zip_url ?? "")) return setState("idle");
          if (v && !isDriveUrl(v)) return setState("error");
          setState("saving");
          setState((await onSave(v || null)) ? "idle" : "error");
        }}
      />
      <small className="cms-hint" style={{ margin: 0 }}>Only shown to buyers after Stripe confirms payment.</small>
    </div>
  );
}

type Upload = { name: string; status: "uploading" | "done" | "error" };

function AlbumTracks({ album, tracks, notify, reload }: { album: Album; tracks: Track[]; notify: (m: string, err?: boolean) => void; reload: () => Promise<void> }) {
  const [uploads, setUploads] = useState<Upload[]>([]);
  const list = tracks.filter((t) => t.album_id === album.id).sort((a, b) => a.sort_order - b.sort_order);

  async function add(files: File[]) {
    const audio = files.filter((f) => /\.mp3$/i.test(f.name) || f.type === "audio/mpeg");
    if (!audio.length) return notify("Please choose MP3 files", true);
    setUploads(audio.map((f) => ({ name: f.name, status: "uploading" })));
    let order = list.length ? Math.max(...list.map((t) => t.sort_order)) + 1 : 0;
    for (const f of audio) {
      try {
        const [path, duration] = await Promise.all([uploadFile("audio", f), audioDuration(f)]);
        await api("tracks", "POST", {
          title: f.name.replace(/\.[^.]+$/, "").replace(/^\d+[\s._-]+/, "").replace(/[_-]+/g, " ").trim() || f.name,
          audio_path: path,
          cover_path: null,
          duration_seconds: duration,
          album_id: album.id,
          for_sale: true,
          price_pence: MIN_TRACK_PENCE,
          published: true,
          featured: false,
          sort_order: order++,
        });
        setUploads((u) => u.map((x) => (x.name === f.name ? { ...x, status: "done" } : x)));
      } catch (e) {
        setUploads((u) => u.map((x) => (x.name === f.name ? { ...x, status: "error" } : x)));
        notify(`${f.name}: ${(e as Error).message}`, true);
      }
    }
    notify(`Uploaded ${audio.length} track${audio.length === 1 ? "" : "s"} to “${album.title}”`);
    await reload();
    setTimeout(() => setUploads([]), 2500);
  }

  async function patch(id: string, p: Partial<Track>) {
    try { await api("tracks", "PATCH", { id, ...p }); } catch (e) { notify((e as Error).message, true); }
  }

  async function move(i: number, dir: -1 | 1) {
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    const next = [...list];
    [next[i], next[j]] = [next[j], next[i]];
    await Promise.all(next.map((t, k) => (t.sort_order !== k ? patch(t.id, { sort_order: k }) : null)));
    await reload();
  }

  async function remove(t: Track) {
    if (!confirm(`Delete “${t.title}”? This removes the MP3 permanently.`)) return;
    try { await api("tracks", "DELETE", { id: t.id }); notify("Deleted"); } catch (e) { notify((e as Error).message, true); }
    await reload();
  }

  const done = uploads.filter((u) => u.status !== "uploading").length;
  return (
    <div style={{ marginTop: 12 }}>
      <Drop id={`album-upload-${album.id}`} accept="audio/mpeg,.mp3" multiple label={`Drop MP3s for “${album.title}”`} onFiles={add} />
      {uploads.length > 0 && (
        <div style={{ margin: "8px 0" }}>
          <div style={{ height: 6, borderRadius: 3, background: "rgba(255,255,255,.1)", overflow: "hidden" }}>
            <div style={{ width: `${(done / uploads.length) * 100}%`, height: "100%", background: "#b91c1c", transition: "width .3s" }} />
          </div>
          {uploads.map((u) => (
            <p key={u.name} className="cms-uploading">
              {u.status === "uploading" ? "Uploading" : u.status === "done" ? "✓ Uploaded" : "✗ Failed"} {u.name}
            </p>
          ))}
        </div>
      )}
      {list.length === 0 ? <p className="cms-hint">No tracks on this album yet.</p> : (
        <ol className="cms-list" style={{ marginTop: 8 }}>
          {list.map((t, i) => (
            <li key={t.id} className="cms-item" style={{ alignItems: "center" }}>
              <span className="cms-mini-label" style={{ width: 28 }}>{String(i + 1).padStart(2, "0")}</span>
              <div className="cms-item-body">
                <Text id={`attitle-${t.id}`} value={t.title} onSave={async (v) => { await patch(t.id, { title: v }); notify("Saved"); reload(); }} />
              </div>
              <div className="cms-row" style={{ gap: 4 }}>
                <button type="button" className="cms-btn" disabled={i === 0} onClick={() => move(i, -1)} aria-label={`Move ${t.title} up`}><FaArrowUp size={11} /></button>
                <button type="button" className="cms-btn" disabled={i === list.length - 1} onClick={() => move(i, 1)} aria-label={`Move ${t.title} down`}><FaArrowDown size={11} /></button>
                <button type="button" className="cms-btn danger" onClick={() => remove(t)} aria-label={`Delete ${t.title}`}><FaTrash size={11} /></button>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

function AlbumsTab({ notify }: { notify: (m: string, err?: boolean) => void }) {
  const { items: tracks, reload: reloadTracks } = useList<Track>("tracks");
  const [open, setOpen] = useState<string | null>(null);
  const { items, setItems, loading, reload } = useList<Album>("albums");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("8.00");
  const [cover, setCover] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const cover_path = cover ? await uploadFile("covers", cover) : null;
      await api("albums", "POST", { title, cover_path, price_pence: Math.round(parseFloat(price) * 100), published: false, sort_order: items.length });
      setTitle(""); setCover(null);
      notify("Album created. Assign tracks to it in the Tracks tab, then toggle Published.");
      reload();
    } catch (e) { notify((e as Error).message, true); } finally { setBusy(false); }
  }

  async function update(id: string, patch: Partial<Album>) {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    try { await api("albums", "PATCH", { id, ...patch }); notify("Saved"); return true; } catch (e) { notify((e as Error).message, true); reload(); return false; }
  }

  async function remove(a: Album) {
    if (!confirm(`Delete album “${a.title}”? Its tracks are kept as singles.`)) return;
    await api("albums", "DELETE", { id: a.id });
    setItems((xs) => xs.filter((x) => x.id !== a.id));
    notify("Deleted");
  }

  return (
    <>
      <form className="cms-card" onSubmit={create}>
        <div className="cms-card-head">
          <h2>Create New Album</h2>
        </div>
        <p className="cms-hint">Albums stay hidden until you toggle Published. Buyers can pay your set price or more.</p>
        <div className="cms-grid">
          <div className="cms-field">
            <label htmlFor="album-title">Album Title *</label>
            <input id="album-title" className="cms-input" placeholder="e.g. Nocturne" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
          <div className="cms-field">
            <label htmlFor="album-price">Price (£) *</label>
            <input id="album-price" className="cms-input" type="number" step="0.50" min="0.50" value={price} onChange={(e) => setPrice(e.target.value)} required />
          </div>
          <div className="cms-field">
            <label htmlFor="album-cover">Cover Artwork</label>
            <label className="cms-btn" htmlFor="album-cover" style={{ width: "100%", justifyContent: "center" }}>
              {cover ? cover.name.slice(0, 24) : "Choose Cover Image"}
            </label>
            <input id="album-cover" type="file" accept="image/*" hidden onChange={(e) => setCover(e.target.files?.[0] ?? null)} />
          </div>
        </div>
        <button className="cms-btn primary" disabled={busy} id="album-create"><FaPlus size={12} /> {busy ? "Creating…" : "Create Album"}</button>
      </form>

      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Albums ({items.length})</h2>
        </div>
        {loading ? <p className="cms-hint">Loading…</p> : items.length === 0 ? <p className="cms-hint">No albums yet.</p> : (
          <ul className="cms-list">
            {items.map((a) => (
              <li key={a.id} className="cms-item">
                <label className="cms-thumb" title="Click to change cover">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={coverUrl("covers", a.cover_path) ?? "/logo.png"} alt="" />
                  <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) update(a.id, { cover_path: await uploadFile("covers", f) }); }} />
                </label>
                <div className="cms-item-body">
                  <Text id={`atitle-${a.id}`} value={a.title} onSave={(v) => update(a.id, { title: v })} />
                  <div className="cms-row">
                    <span className="cms-mini-label">£<Price id={`aprice-${a.id}`} value={a.price_pence} min={50} onSave={(p) => update(a.id, { price_pence: p })} /></span>
                    <Toggle id={`apub-${a.id}`} on={a.published} onChange={(v) => update(a.id, { published: v })} label="Published" />
                    <label className="cms-btn" style={{ padding: "6px 12px", fontSize: ".8rem" }}>
                      <FaImage size={11} /> Change Artwork
                      <input type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) update(a.id, { cover_path: await uploadFile("covers", f) }); }} />
                    </label>
                    <button type="button" className="cms-btn" style={{ padding: "6px 12px", fontSize: ".8rem" }} aria-expanded={open === a.id} onClick={() => setOpen(open === a.id ? null : a.id)} id={`atracks-${a.id}`}>
                      <FaMusic size={11} /> Tracks ({tracks.filter((t) => t.album_id === a.id).length}) {open === a.id ? <FaChevronUp size={10} /> : <FaChevronDown size={10} />}
                    </button>
                  </div>
                  <ZipLink album={a} onSave={(v) => update(a.id, { zip_url: v })} />
                  {open === a.id && <AlbumTracks album={a} tracks={tracks} notify={notify} reload={reloadTracks} />}
                </div>
                <button className="cms-btn danger" onClick={() => remove(a)} aria-label={`Delete ${a.title}`}><FaTrash size={13} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------- Artwork ---------- */

function ArtworkTab({ notify }: { notify: (m: string, err?: boolean) => void }) {
  const [covers, setCovers] = useState<CoverAsset[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(0);
  const { items: tracks } = useList<Track>("tracks");
  const { items: albums } = useList<Album>("albums");
  const [targetTrack, setTargetTrack] = useState<Record<string, string>>({});
  const [targetAlbum, setTargetAlbum] = useState<Record<string, string>>({});

  const reloadCovers = useCallback(async () => {
    const res = await fetch("/api/admin/covers");
    if (res.status === 401) { window.location.href = "/admin/login"; return; }
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Could not load artwork");
    setCovers(data as CoverAsset[]);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/covers")
      .then(async (res) => {
        if (res.status === 401) { window.location.href = "/admin/login"; return null; }
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Could not load artwork");
        return data as CoverAsset[];
      })
      .then((data) => { if (active && data) setCovers(data); })
      .catch((e) => { if (active) notify((e as Error).message, true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [notify]);

  async function addArtwork(files: File[]) {
    const imgs = files.filter((f) => /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(f.name) || f.type.startsWith("image/"));
    if (!imgs.length) return notify("Please choose image files (JPG, PNG, WebP)", true);
    setUploading(imgs.length);
    for (const f of imgs) {
      try {
        await uploadFile("covers", f);
        notify(`Uploaded artwork “${f.name}”`);
      } catch (e) {
        notify(`${f.name}: ${(e as Error).message}`, true);
      } finally {
        setUploading((c) => c - 1);
      }
    }
    reloadCovers();
  }

  async function applyToTrack(coverPath: string) {
    const id = targetTrack[coverPath];
    if (!id) return notify("Select a track first", true);
    try {
      await api("tracks", "PATCH", { id, cover_path: coverPath });
      notify("Artwork applied to track!");
    } catch (e) {
      notify((e as Error).message, true);
    }
  }

  async function applyToAlbum(coverPath: string) {
    const id = targetAlbum[coverPath];
    if (!id) return notify("Select an album first", true);
    try {
      await api("albums", "PATCH", { id, cover_path: coverPath });
      notify("Artwork applied to album!");
    } catch (e) {
      notify((e as Error).message, true);
    }
  }

  async function removeCover(path: string) {
    if (!confirm("Delete this artwork file permanently?")) return;
    const res = await fetch(`/api/admin/covers?path=${encodeURIComponent(path)}`, { method: "DELETE" });
    if (res.ok) {
      setCovers((xs) => xs.filter((c) => c.name !== path));
      notify("Artwork deleted");
    } else {
      const data = await res.json().catch(() => ({}));
      notify(data.error || "Delete failed", true);
    }
  }

  return (
    <>
      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Upload Track &amp; Album Artwork</h2>
        </div>
        <p className="cms-hint">Upload cover images here (JPG, PNG, WebP), then assign them to any MP3 track or album below.</p>
        <Drop id="upload-artwork" accept="image/*" multiple label="Drop artwork images here" onFiles={addArtwork} />
        {uploading > 0 && <p className="cms-uploading">Uploading {uploading} artwork file{uploading === 1 ? "" : "s"}…</p>}
      </div>

      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Artwork Library ({covers.length})</h2>
        </div>
        {loading ? <p className="cms-hint">Loading…</p> : covers.length === 0 ? <p className="cms-hint">No artwork uploaded yet.</p> : (
          <div className="cms-photos">
            {covers.map((c) => (
              <div key={c.name} className="cms-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverUrl("covers", c.name)!} alt={c.name} />
                <div className="cms-field">
                  <label htmlFor={`art-track-${c.name}`}>Assign to MP3 Track</label>
                  <div className="cms-row" style={{ gap: 6 }}>
                    <select
                      id={`art-track-${c.name}`}
                      className="cms-select"
                      style={{ flex: 1, padding: "6px 8px", fontSize: ".82rem" }}
                      value={targetTrack[c.name] ?? ""}
                      onChange={(e) => setTargetTrack((m) => ({ ...m, [c.name]: e.target.value }))}
                    >
                      <option value="">Choose track…</option>
                      {tracks.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
                    </select>
                    <button type="button" className="cms-btn primary" style={{ padding: "6px 10px", fontSize: ".78rem" }} onClick={() => applyToTrack(c.name)}>
                      Apply
                    </button>
                  </div>
                </div>
                <div className="cms-field">
                  <label htmlFor={`art-album-${c.name}`}>Assign to Album</label>
                  <div className="cms-row" style={{ gap: 6 }}>
                    <select
                      id={`art-album-${c.name}`}
                      className="cms-select"
                      style={{ flex: 1, padding: "6px 8px", fontSize: ".82rem" }}
                      value={targetAlbum[c.name] ?? ""}
                      onChange={(e) => setTargetAlbum((m) => ({ ...m, [c.name]: e.target.value }))}
                    >
                      <option value="">Choose album…</option>
                      {albums.map((a) => <option key={a.id} value={a.id}>{a.title}</option>)}
                    </select>
                    <button type="button" className="cms-btn primary" style={{ padding: "6px 10px", fontSize: ".78rem" }} onClick={() => applyToAlbum(c.name)}>
                      Apply
                    </button>
                  </div>
                </div>
                <div className="cms-row" style={{ justifyContent: "flex-end" }}>
                  <button type="button" className="cms-btn danger" aria-label={`Delete ${c.name}`} onClick={() => removeCover(c.name)}>
                    <FaTrash size={12} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/* ---------- ZIP Files ---------- */

function ZipsTab({ notify }: { notify: (m: string, err?: boolean) => void }) {
  const { items, setItems, loading, reload } = useList<ZipFile>("zips");
  const [queue, setQueue] = useState<string[]>([]);

  async function addZips(files: File[]) {
    const zips = files.filter((f) => /\.zip$/i.test(f.name));
    if (!zips.length) return notify("Please choose .zip files", true);
    for (const f of zips) {
      setQueue((q) => [...q, f.name]);
      try {
        const path = await uploadFile("zips", f);
        await api("zips", "POST", {
          title: f.name.replace(/\.zip$/i, "").replace(/[_-]+/g, " ").trim(),
          file_path: path,
          file_size: f.size,
          published: true,
          sort_order: items.length,
        });
        notify(`Uploaded “${f.name}”`);
      } catch (e) {
        notify(`${f.name}: ${(e as Error).message}`, true);
      } finally {
        setQueue((q) => q.filter((n) => n !== f.name));
      }
    }
    reload();
  }

  async function update(id: string, patch: Partial<ZipFile>) {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    try { await api("zips", "PATCH", { id, ...patch }); notify("Saved"); } catch (e) { notify((e as Error).message, true); reload(); }
  }

  async function remove(z: ZipFile) {
    if (!confirm(`Delete “${z.title}”? This removes the ZIP file permanently.`)) return;
    await api("zips", "DELETE", { id: z.id });
    setItems((xs) => xs.filter((x) => x.id !== z.id));
    notify("Deleted");
  }

  return (
    <>
      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Upload ZIP Files</h2>
        </div>
        <p className="cms-hint">Upload ZIP archives (album bundles, stems, lyric sheets, or bonus packs). Published ZIPs appear on the Music page for download.</p>
        <Drop id="upload-zips" accept=".zip,application/zip,application/x-zip-compressed" multiple label="Drop ZIP files here" onFiles={addZips} />
        {queue.map((n) => <p key={n} className="cms-uploading">Uploading {n}…</p>)}
      </div>

      <div className="cms-card">
        <div className="cms-card-head">
          <h2>ZIP Archives ({items.length})</h2>
        </div>
        {loading ? <p className="cms-hint">Loading…</p> : items.length === 0 ? <p className="cms-hint">No ZIP files uploaded yet.</p> : (
          <ul className="cms-list">
            {items.map((z) => (
              <li key={z.id} className="cms-item">
                <div className="cms-thumb">
                  <FaFileArchive size={22} />
                </div>
                <div className="cms-item-body">
                  <Text id={`ztitle-${z.id}`} value={z.title} onSave={(v) => update(z.id, { title: v })} />
                  <Text id={`zdesc-${z.id}`} value={z.description ?? ""} placeholder="Description (optional)" onSave={(v) => update(z.id, { description: v })} />
                  <div className="cms-row">
                    {z.file_size ? <span className="cms-mini-label">{formatBytes(z.file_size)}</span> : null}
                    <Toggle id={`zpub-${z.id}`} on={z.published} onChange={(v) => update(z.id, { published: v })} label="Published" />
                    <label className="cms-mini-label">
                      Order:
                      <input className="cms-input" style={{ width: 64, padding: "6px 8px" }} type="number" defaultValue={z.sort_order}
                        onBlur={(e) => Number(e.target.value) !== z.sort_order && update(z.id, { sort_order: Number(e.target.value) })} />
                    </label>
                    {z.published && (
                      <a className="cms-btn" style={{ padding: "6px 12px", fontSize: ".8rem" }} href={`/api/zips/${z.id}`} target="_blank" rel="noreferrer">
                        <FaDownload size={11} /> Download
                      </a>
                    )}
                  </div>
                </div>
                <button className="cms-btn danger" onClick={() => remove(z)} aria-label={`Delete ${z.title}`}><FaTrash size={13} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------- YouTube Videos ---------- */

function VideosTab({ notify }: { notify: (m: string, err?: boolean) => void }) {
  const { items, setItems, loading, reload } = useList<Video>("videos");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const preview = parseYouTubeId(url);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!preview) return notify("That doesn't look like a valid YouTube link", true);
    try {
      await api("videos", "POST", { title: title || "Untitled", youtube_id: preview, published: true, sort_order: 0 });
      setUrl(""); setTitle("");
      notify("Video added to the site!");
      reload();
    } catch (e) { notify((e as Error).message, true); }
  }

  async function update(id: string, patch: Partial<Video>) {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    try { await api("videos", "PATCH", { id, ...patch }); notify("Saved"); } catch (e) { notify((e as Error).message, true); reload(); }
  }

  return (
    <>
      <form className="cms-card" onSubmit={add}>
        <div className="cms-card-head">
          <h2>Add YouTube Video</h2>
        </div>
        <p className="cms-hint">Paste any YouTube link (watch, youtu.be, or Shorts URL) and give it a title.</p>
        <div className="cms-grid">
          <div className="cms-field">
            <label htmlFor="video-url">YouTube Link *</label>
            <input id="video-url" className="cms-input" placeholder="https://www.youtube.com/watch?v=..." value={url} onChange={(e) => setUrl(e.target.value)} required />
          </div>
          <div className="cms-field">
            <label htmlFor="video-title">Video Title *</label>
            <input id="video-title" className="cms-input" placeholder="e.g. Official Music Video" value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>
        </div>
        {preview && (
          <div style={{ marginBottom: 16 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`https://i.ytimg.com/vi/${preview}/mqdefault.jpg`} alt="Video preview" style={{ width: 240, borderRadius: 8, border: "1px solid rgba(255,255,255,.15)" }} />
          </div>
        )}
        <button className="cms-btn primary" id="video-add"><FaPlus size={12} /> Add Video</button>
      </form>

      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Videos ({items.length})</h2>
        </div>
        {loading ? <p className="cms-hint">Loading…</p> : items.length === 0 ? <p className="cms-hint">No videos yet.</p> : (
          <ul className="cms-list">
            {items.map((v) => (
              <li key={v.id} className="cms-item">
                <div className="cms-thumb wide">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${v.youtube_id}/mqdefault.jpg`} alt="" />
                </div>
                <div className="cms-item-body">
                  <Text id={`vtitle-${v.id}`} value={v.title} onSave={(t) => update(v.id, { title: t })} />
                  <div className="cms-row">
                    <Toggle id={`vpub-${v.id}`} on={v.published} onChange={(p) => update(v.id, { published: p })} label="Published" />
                    <label className="cms-mini-label">
                      Order:
                      <input className="cms-input" style={{ width: 64, padding: "6px 8px" }} type="number" defaultValue={v.sort_order}
                        onBlur={(e) => Number(e.target.value) !== v.sort_order && update(v.id, { sort_order: Number(e.target.value) })} />
                    </label>
                    <a className="cms-btn" style={{ padding: "6px 12px", fontSize: ".8rem" }} href={`https://youtu.be/${v.youtube_id}`} target="_blank" rel="noreferrer">
                      <FaExternalLinkAlt size={10} /> Open on YouTube
                    </a>
                  </div>
                </div>
                <button className="cms-btn danger" aria-label={`Delete ${v.title}`}
                  onClick={async () => { if (confirm("Remove this video?")) { await api("videos", "DELETE", { id: v.id }); setItems((xs) => xs.filter((x) => x.id !== v.id)); } }}>
                  <FaTrash size={13} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/* ---------- Gallery ---------- */

function GalleryTab({ notify }: { notify: (m: string, err?: boolean) => void }) {
  const { items, setItems, loading, reload } = useList<Photo>("gallery");
  const [count, setCount] = useState(0);

  async function add(files: File[]) {
    const imgs = files.filter((f) => /\.(jpg|jpeg|png|webp|gif|avif)$/i.test(f.name) || f.type.startsWith("image/"));
    if (!imgs.length) return notify("Please choose image files", true);
    setCount(imgs.length);
    for (const f of imgs) {
      try {
        const path = await uploadFile("gallery", f);
        await api("gallery", "POST", { image_path: path, alt: "Widow's Crow", sort_order: 0 });
      } catch (e) { notify(`${f.name}: ${(e as Error).message}`, true); }
      setCount((c) => c - 1);
    }
    notify(`${imgs.length} photo${imgs.length === 1 ? "" : "s"} uploaded`);
    reload();
  }

  async function update(id: string, patch: Partial<Photo>) {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...patch } : x)));
    try { await api("gallery", "PATCH", { id, ...patch }); notify("Saved"); } catch (e) { notify((e as Error).message, true); }
  }

  return (
    <>
      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Upload Gallery Photos</h2>
        </div>
        <p className="cms-hint">Upload photos (JPG, PNG, WebP, GIF, AVIF) to display on the public Gallery page.</p>
        <Drop id="upload-photos" accept="image/*" multiple label="Drop photos here (you can select several)" onFiles={add} />
        {count > 0 && <p className="cms-uploading">Uploading {count} photo{count === 1 ? "" : "s"}…</p>}
      </div>

      <div className="cms-card">
        <div className="cms-card-head">
          <h2>Gallery ({items.length})</h2>
        </div>
        {loading ? <p className="cms-hint">Loading…</p> : items.length === 0 ? <p className="cms-hint">No photos yet.</p> : (
          <div className="cms-photos">
            {items.map((p) => (
              <figure key={p.id} className="cms-photo">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={coverUrl("gallery", p.image_path)!} alt={p.alt} />
                <Text id={`cap-${p.id}`} value={p.caption ?? ""} placeholder="Caption (optional)" onSave={(v) => update(p.id, { caption: v })} />
                <Text id={`alt-${p.id}`} value={p.alt} placeholder="Description (accessibility)" onSave={(v) => update(p.id, { alt: v })} />
                <div className="cms-row" style={{ justifyContent: "space-between" }}>
                  <label className="cms-mini-label">
                    Order:
                    <input className="cms-input" style={{ width: 64, padding: "6px 8px" }} type="number" defaultValue={p.sort_order}
                      onBlur={(e) => Number(e.target.value) !== p.sort_order && update(p.id, { sort_order: Number(e.target.value) })} />
                  </label>
                  <button className="cms-btn danger" aria-label="Delete photo"
                    onClick={async () => { if (confirm("Delete this photo?")) { await api("gallery", "DELETE", { id: p.id }); setItems((xs) => xs.filter((x) => x.id !== p.id)); } }}>
                    <FaTrash size={13} />
                  </button>
                </div>
              </figure>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/* ---------- Shell ---------- */

export default function AdminDashboard() {
  const [tab, setTab] = useState<Tab>("tracks");
  const [toast, setToast] = useState<{ m: string; err?: boolean } | null>(null);

  const notify = useCallback((m: string, err?: boolean) => {
    setToast({ m, err });
    setTimeout(() => setToast(null), 4000);
  }, []);

  return (
    <main className="cms-wrap">
      <header className="cms-header">
        <div className="cms-brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Widow's Crow" className="cms-logo" />
          <div>
            <h1>WIDOW&apos;S CROW — CMS</h1>
            <p>Upload MP3s, Albums, Artwork, ZIP Archives, YouTube Videos &amp; Gallery Photos</p>
          </div>
        </div>
        <div className="cms-header-actions">
          <a href="/" target="_blank" rel="noreferrer" className="cms-btn">
            <FaExternalLinkAlt size={11} /> View Live Site
          </a>
          <button
            id="admin-logout"
            className="cms-btn"
            style={{ borderColor: "rgba(220,38,38,.4)" }}
            onClick={async () => { await fetch("/api/admin/session", { method: "DELETE" }); window.location.href = "/admin/login"; }}
          >
            <FaSignOutAlt size={12} /> Log Out
          </button>
        </div>
      </header>

      {toast && (
        <div className={`cms-banner ${toast.err ? "err" : "ok"}`} role="status">
          {toast.err ? <FaExclamationTriangle /> : <FaCheck />} {toast.m}
        </div>
      )}

      <nav className="cms-tabs" aria-label="CMS Sections">
        {TABS.map((t) => (
          <button key={t.key} id={`tab-${t.key}`} className={`cms-tab${tab === t.key ? " on" : ""}`} onClick={() => setTab(t.key)}>
            {t.icon} {t.label}
          </button>
        ))}
      </nav>

      {tab === "tracks" && <TracksTab notify={notify} />}
      {tab === "albums" && <AlbumsTab notify={notify} />}
      {tab === "artwork" && <ArtworkTab notify={notify} />}
      {tab === "zips" && <ZipsTab notify={notify} />}
      {tab === "videos" && <VideosTab notify={notify} />}
      {tab === "gallery" && <GalleryTab notify={notify} />}
    </main>
  );
}
