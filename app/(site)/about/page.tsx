import type { Metadata } from "next";
import Image from "next/image";

export const metadata: Metadata = {
  title: "About",
  description: "Full artist description, sound palette, and influences for Widow's Crow.",
};

export default function AboutPage() {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <span className="eyebrow">The story</span>
          <h1>About</h1>
        </div>
      </section>
      <section className="section">
        <div className="container split" style={{ alignItems: "start" }}>
          <div className="reveal">
            <h2>Widow&apos;s Crow</h2>
            <div className="divider" />
            <p className="lead" style={{ marginBottom: "1.2rem" }}>
              Born from the collision of algorithmic composition, Victorian melancholy, and early-2000s heartache, Widow&rsquo;s Crow crafts lush, gothic neoclassical and gospel-infused music charged with the emotional urgency of emo and symphonic dark rock. Drawing heavy influence from the soaring, operatic anguish of Evanescence and the raw, transcendent power of dark gospel alongside confessional post-hardcore lyricism, the project pairs delicate, mournful piano, weeping chamber strings, and cathedral pipe organ with thunderous, cinematic crescendos, soulful choir harmonies, and haunting AI vocals.
            </p>
            <p className="lead" style={{ marginBottom: "2rem" }}>
              Every track plays out like an elegy or a midnight hymn written in the margins of a tear-stained diary&mdash;balancing fragile, intimate verses against towering, spiritual walls of sound. Designed for late-night introspection, bittersweet nostalgia, and dark romanticism, Widow&rsquo;s Crow proves that even when born from machine intelligence, music can bleed with genuine heartbreak and soul.
            </p>

            <h3 style={{ marginBottom: "1rem" }}>Key Themes &amp; Sound Palette</h3>
            <p className="lead" style={{ marginBottom: "0.9rem" }}>
              <strong>Instrumentation:</strong> Melancholic piano, weeping cello, cathedral pipe organ, dark chamber strings, gospel choir harmonies, and dramatic percussion.
            </p>
            <p className="lead" style={{ marginBottom: "0.9rem" }}>
              <strong>Atmosphere:</strong> Cathartic, theatrical, spiritual, nocturnal, and deeply confessional.
            </p>
            <p className="lead">
              <strong>For Fans Of:</strong> Evanescence, My Chemical Romance, Chelsea Wolfe, dark gospel, and cinematic soundtracks.
            </p>
          </div>
          <div className="framed reveal">
            <Image src="/images/about-band.jpg" alt="Widow's Crow" width={1024} height={1024} style={{ width: "100%", height: "auto" }} />
          </div>
        </div>
      </section>
    </>
  );
}
