import type { Metadata } from "next";
import { connection } from "next/server";
import { FaDownload } from "react-icons/fa";
import TrackList from "@/components/TrackList";
import BuyButton from "@/components/BuyButton";
import PlayAlbumButton from "@/components/PlayAlbumButton";
import { getAlbums, getTracks, getZips } from "@/lib/data";
import { gbp } from "@/lib/utils";

/** Sum "m:ss" durations into a readable total. */
function totalLength(durations: string[]) {
  const secs = durations.reduce((s, d) => {
    const [m, sec] = d.split(":").map(Number);
    return s + (Number.isFinite(m) && Number.isFinite(sec) ? m * 60 + sec : 0);
  }, 0);
  if (!secs) return "";
  const h = Math.floor(secs / 3600), m = Math.floor((secs % 3600) / 60);
  return h ? `${h} hr ${m} min` : `${m} min`;
}

export const metadata: Metadata = {
  title: "Music",
  description: "Stream every Widow's Crow track free, or buy MP3 downloads from £1.50.",
};

export default async function MusicPage() {
  await connection();
  const [tracks, albums, zips] = await Promise.all([getTracks(), getAlbums(), getZips()]);
  const singles = tracks.filter((t) => !t.albumId || !albums.some((a) => a.id === t.albumId));

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Stream free · Buy from £1.50</span>
          <h1>Music</h1>
          <div className="divider" />
          <p className="lead">Every track streams in full for free. Buy MP3s to keep, and pay more if you want to support the band.</p>
        </div>
      </section>

      {albums.map((a) => (
        <section className="section" key={a.id} style={{ paddingBottom: 0 }}>
          <div className="container album reveal">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={a.cover} alt={`${a.title} cover`} className="album-cover" />
            <div>
              <span className="eyebrow">Album · {a.tracks.length} track{a.tracks.length === 1 ? "" : "s"}{totalLength(a.tracks.map((t) => t.duration)) && ` · ${totalLength(a.tracks.map((t) => t.duration))}`}</span>
              <h2>{a.title}</h2>
              <div style={{ margin: "1.5rem 0", display: "flex", flexWrap: "wrap", gap: ".8rem", alignItems: "center" }}>
                <PlayAlbumButton id={a.id} title={a.title} tracks={a.tracks} />
                <BuyButton type="album" id={a.id} title={a.title} minPence={a.pricePence} label={`Buy album (ZIP) — from ${gbp(a.pricePence)}`} />
              </div>
              <TrackList tracks={a.tracks} emptyText="Tracks coming soon." />
            </div>
          </div>
        </section>
      ))}

      <section className="section">
        <div className="container reveal">
          {albums.length > 0 && <h2 style={{ marginBottom: "2rem" }}>Singles</h2>}
          <TrackList tracks={singles} />
        </div>
      </section>

      {zips.length > 0 && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container reveal">
            <h2 style={{ marginBottom: "2rem" }}>Downloads &amp; Archives</h2>
            <ul className="tracklist panel">
              {zips.map((z, i) => (
                <li key={z.id} className="track" style={{ gridTemplateColumns: "48px 1fr auto" }}>
                  <span className="t-num">{String(i + 1).padStart(2, "0")}</span>
                  <div>
                    <span className="t-title">{z.title}</span>
                    {z.description && <p className="hint" style={{ margin: "0.25rem 0 0" }}>{z.description}</p>}
                  </div>
                  <a className="btn btn-blood" href={`/api/zips/${z.id}`}>
                    <FaDownload size={12} /> Download ZIP
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
