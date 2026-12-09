"use client";

import { useEffect, useState } from "react";
import type { PublicImage } from "@/lib/data";

export default function GalleryGrid({ images }: { images: PublicImage[] }) {
  const [open, setOpen] = useState<number | null>(null);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") setOpen((o) => (o === null ? o : (o + 1) % images.length));
      if (e.key === "ArrowLeft") setOpen((o) => (o === null ? o : (o - 1 + images.length) % images.length));
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [images.length]);

  if (images.length === 0) return <p className="lead" style={{ textAlign: "center", margin: "0 auto" }}>Photos coming soon.</p>;

  return (
    <>
      <div className="gallery">
        {images.map((g, i) => (
          <button key={g.id} id={`gallery-${i}`} onClick={() => setOpen(i)} aria-label={`View ${g.alt || "photo"}`}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={g.src} alt={g.alt} loading="lazy" />
            {g.caption && <span className="g-cap">{g.caption}</span>}
          </button>
        ))}
      </div>
      {open !== null && (
        <div className="lightbox" onClick={() => setOpen(null)} role="dialog" aria-label={images[open].alt}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={images[open].src} alt={images[open].alt} />
          {images[open].caption && <p className="display" style={{ marginTop: "1rem", fontSize: ".9rem" }}>{images[open].caption}</p>}
        </div>
      )}
    </>
  );
}
