import type { Metadata } from "next";
import Link from "next/link";
import { FaDownload } from "react-icons/fa";
import { getPurchase } from "@/lib/purchases";

export const metadata: Metadata = { title: "Your download", robots: { index: false } };

export default async function DownloadPage({ params }: { params: Promise<{ session: string }> }) {
  const { session } = await params;
  const purchase = await getPurchase(session);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">{purchase ? "Thank you" : "Hmm"}</span>
          <h1>{purchase ? "Your music" : "Download not found"}</h1>
          <div className="divider" />
          <p className="lead">
            {purchase
              ? "Thanks for supporting Widow's Crow. Your downloads are below, and we've emailed you this link so you can come back any time."
              : "We couldn't verify this purchase. If you've just paid, refresh in a moment, or contact us and we'll sort it out."}
          </p>
        </div>
      </section>
      <section className="section">
        <div className="container">
          {purchase ? (
            <>
            {purchase.zipUrl && (
              <div className="panel" style={{ padding: "1.5rem", marginBottom: "1.5rem", display: "flex", flexWrap: "wrap", gap: "1rem", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <span className="eyebrow">Whole album</span>
                  <p className="hint" style={{ margin: ".25rem 0 0" }}>All tracks in one ZIP file, hosted on Google Drive.</p>
                </div>
                <a className="btn btn-blood" href={purchase.zipUrl} target="_blank" rel="noopener noreferrer" id="dl-album-zip">
                  <FaDownload size={12} /> Download album (ZIP) — Google Drive
                </a>
              </div>
            )}
            <ul className="tracklist panel">
              {purchase.files.map((f, i) => (
                <li key={f.id} className="track" style={{ gridTemplateColumns: "48px 1fr auto" }}>
                  <span className="t-num">{String(i + 1).padStart(2, "0")}</span>
                  <span className="t-title">{f.title}</span>
                  <a className="btn btn-blood" href={`/api/download?session=${encodeURIComponent(session)}&track=${f.id}`} id={`dl-${f.id}`}>
                    <FaDownload size={12} /> Download
                  </a>
                </li>
              ))}
            </ul>
            </>
          ) : (
            <Link href="/contact" className="btn btn-blood">Contact us</Link>
          )}
        </div>
      </section>
    </>
  );
}
