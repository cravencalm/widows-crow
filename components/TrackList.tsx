"use client";

import { FaPlay, FaPause } from "react-icons/fa";
import type { PublicTrack } from "@/lib/data";
import { usePlayer } from "./Player";
import BuyButton from "./BuyButton";

export default function TrackList({
  tracks,
  emptyText = "New music coming soon.",
  bare = false,
  hideCovers = false,
}: {
  tracks: PublicTrack[];
  emptyText?: string;
  bare?: boolean;
  hideCovers?: boolean;
}) {
  const { current, playing, playTrack, toggle } = usePlayer();

  if (tracks.length === 0) {
    return (
      <p className={`lead${bare ? "" : " panel"}`} style={{ padding: "2rem", textAlign: "center", maxWidth: "none" }}>
        {emptyText}
      </p>
    );
  }

  return (
    <ul className={`tracklist${bare ? "" : " panel"}`}>
      {tracks.map((t, i) => {
        const isCur = current?.id === t.id;
        return (
          <li key={t.id} className={`track${isCur ? " current" : ""}${hideCovers ? " no-cover" : ""}`}>
            <span className="t-num">{String(i + 1).padStart(2, "0")}</span>
            {!hideCovers && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img src={t.cover} alt="" />
            )}
            <span className="t-title">{t.title}</span>
            <span className="t-dur">{t.duration}</span>
            <span className="t-actions">
              <button
                id={`play-${t.id}`}
                className="icon-btn"
                aria-label={isCur && playing ? `Pause ${t.title}` : `Play ${t.title}`}
                onClick={() => (isCur ? toggle() : playTrack(t, tracks))}
              >
                {isCur && playing ? <FaPause size={12} /> : <FaPlay size={12} style={{ marginLeft: 2 }} />}
              </button>
              {t.forSale && <BuyButton type="track" id={t.id} title={t.title} minPence={t.pricePence} small />}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
