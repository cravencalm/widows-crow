import type { Metadata } from "next";
import { connection } from "next/server";
import YouTubeEmbed from "@/components/YouTubeEmbed";
import { getVideos } from "@/lib/data";

export const metadata: Metadata = {
  title: "Videos",
  description: "Music videos and visuals from Widow's Crow.",
};

export default async function VideosPage() {
  await connection();
  const videos = await getVideos();
  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Moving shadows</span>
          <h1>Videos</h1>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {videos.length === 0 ? (
            <p className="lead" style={{ textAlign: "center", margin: "0 auto" }}>Videos coming soon.</p>
          ) : (
            <div className="video-grid">
              {videos.map((v) => (
                <article key={v.id} className="reveal">
                  <YouTubeEmbed id={v.youtubeId} title={v.title} />
                  <h3 style={{ marginTop: "1rem" }}>{v.title}</h3>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
