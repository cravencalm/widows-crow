import { connection } from "next/server";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { PlayerProvider } from "@/components/Player";
import { getTracks } from "@/lib/data";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  await connection();
  const tracks = await getTracks();
  const featured = tracks.find((t) => t.featured) ?? null;

  return (
    <div className="site">
      <PlayerProvider defaultTrack={featured} defaultQueue={tracks}>
        <Header />
        <main>{children}</main>
        <Footer />
      </PlayerProvider>
    </div>
  );
}
