"use client";

import { useState } from "react";
import { FaPlay } from "react-icons/fa";

/** Click-to-load YouTube embed (privacy-enhanced; no YouTube scripts until played). */
export default function YouTubeEmbed({ id, title }: { id: string; title: string }) {
  const [on, setOn] = useState(false);
  return (
    <div className="yt">
      {on ? (
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
        />
      ) : (
        <button onClick={() => setOn(true)} aria-label={`Play video: ${title}`} id={`yt-${id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`} alt="" loading="lazy" />
          <span className="yt-play"><FaPlay /></span>
        </button>
      )}
    </div>
  );
}
