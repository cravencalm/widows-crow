import Link from "next/link";
import Image from "next/image";
import { connection } from "next/server";
import TrackList from "@/components/TrackList";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { getTracks, getVideos } from "@/lib/data";

export default async function Home() {
  await connection();
  const [tracks, videos] = await Promise.all([getTracks(), getVideos()]);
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
          <h2 style={{ marginBottom: "1.5rem" }}>Music</h2>
          <TrackList tracks={homeTracks} />
          <Link href="/music" className="btn" style={{ marginTop: "2rem" }} id="home-all-tracks">All music</Link>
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
