import type { Metadata } from "next";
import { connection } from "next/server";
import GalleryGrid from "@/components/GalleryGrid";
import { getGallery } from "@/lib/data";

export const metadata: Metadata = {
  title: "Gallery",
  description: "Photos of Widow's Crow.",
};

export default async function GalleryPage() {
  await connection();
  const images = await getGallery();
  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">Shadows &amp; light</span>
          <h1>Gallery</h1>
        </div>
      </section>
      <section className="section">
        <div className="container"><GalleryGrid images={images} /></div>
      </section>
    </>
  );
}
