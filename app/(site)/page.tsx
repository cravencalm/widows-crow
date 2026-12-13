import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import TrackList from "@/components/TrackList";
import BuyButton from "@/components/BuyButton";
import PlayAlbumButton from "@/components/PlayAlbumButton";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { getAlbums, getTracks, getVideos } from "@/lib/data";
import { gbp, totalLength } from "@/lib/utils";

export default async function Home() {
  await connection();
  const [tracks, albums, videos] = await Promise.all([getTracks(), getAlbums(), getVideos()]);
  const allSingles = tracks.filter((t) => !t.albumId || !albums.some((a) => a.id === t.albumId));
  const singles = [...allSingles].sort((a, b) => Number(b.featured) - Number(a.featured));
  const featuredTracks = tracks.filter((t) => t.featured);
  const homeTracks = featuredTracks.length > 0 ? featuredTracks : tracks.slice(0, 5);
  const video = videos[0];

  return (
    <>
      <section className="hero">
        <Image src="/images/band-hero.jpg" alt="Widow's Crow" fill priority className="hero-bg" sizes="100vw" />
        <div className="container">
          <h1 className="hero-title">Widow&apos;s Crow</h1>
          <p className="lead" style={{ margin: "0 auto" }}>Songs for the grieving hour.</p>
          <div className="actions">
            <Link href="/music" className="btn btn-blood" id="hero-listen">Listen</Link>
            <Link href="/videos" className="btn" id="hero-videos">Videos</Link>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          {albums.length > 0 ? (
            <div className="home-music-layout">
              <div className="home-albums-col">
                {albums.map((a, idx) => {
                  const len = totalLength(a.tracks.map((t) => t.duration));
                  return (
                    <article key={a.id} className="album-feature panel">
                      <div className="album-feature-head">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={a.cover} alt={`${a.title} cover`} className="album-cover" />
                        <div style={{ minWidth: 0 }}>
                          <span className="eyebrow" style={{ marginBottom: ".5rem" }}>
                            {idx === 0 ? "Featured Album" : "Album"} · {a.tracks.length} track{a.tracks.length === 1 ? "" : "s"}
                            {len && ` · ${len}`}
                          </span>
                          <h2>{a.title}</h2>
                          <div className="album-actions">
                            <PlayAlbumButton id={a.id} title={a.title} tracks={a.tracks} />
                            <BuyButton
                              type="album"
                              id={a.id}
                              title={a.title}
                              minPence={a.pricePence}
                              label={`Buy album (ZIP) — from ${gbp(a.pricePence)}`}
                            />
                          </div>
                        </div>
                      </div>
                      <TrackList tracks={a.tracks} emptyText="Tracks coming soon." bare hideCovers />
                    </article>
                  );
                })}
              </div>

              <div className="singles-col">
                <div className="singles-head">
                  <div>
                    <span className="eyebrow" style={{ marginBottom: ".4rem" }}>
                      Standalone Releases{singles.length > 0 ? ` · ${singles.length} track${singles.length === 1 ? "" : "s"}` : ""}
                    </span>
                    <h2>Singles</h2>
                  </div>
                </div>
                <TrackList tracks={singles} emptyText="New singles coming soon." />
                <Link href="/music" className="btn" style={{ marginTop: "1.5rem" }} id="home-all-tracks">
                  All music
                </Link>
              </div>
            </div>
          ) : (
            <>
              <h2 style={{ marginBottom: "1.5rem" }}>Music</h2>
              <TrackList tracks={homeTracks} />
              <Link href="/music" className="btn" style={{ marginTop: "2rem" }} id="home-all-tracks">All music</Link>
            </>
          )}
        </div>
      </section>

      {video && (
        <section className="section" style={{ paddingTop: 0 }}>
          <div className="container" style={{ maxWidth: 760, textAlign: "center" }}>
            <h2 style={{ marginBottom: "1.5rem" }}>{video.title}</h2>
            <YouTubeEmbed id={video.youtubeId} title={video.title} />
          </div>
        </section>
      )}
    </>
  );
}
