"use client";

import { FaPlay, FaPause } from "react-icons/fa";
import type { PublicTrack } from "@/lib/data";
import { usePlayer } from "./Player";

/** Queues every track on an album; the player auto-advances through the queue. */
export default function PlayAlbumButton({ id, title, tracks }: { id: string; title: string; tracks: PublicTrack[] }) {
  const { current, playing, playTrack, toggle } = usePlayer();
  if (tracks.length === 0) return null;
  const active = !!current && tracks.some((t) => t.id === current.id);
  return (
    <button
      id={`play-album-${id}`}
      className={`btn${active && playing ? " is-playing" : ""}`}
      aria-label={active && playing ? `Pause ${title}` : `Play album ${title}`}
      onClick={() => (active ? toggle() : playTrack(tracks[0], tracks))}
    >
      {active && playing ? <FaPause size={11} /> : <FaPlay size={11} />} {active && playing ? "Pause" : active ? "Resume" : "Play album"}
    </button>
  );
}
