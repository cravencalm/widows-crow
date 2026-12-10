import { FaTiktok, FaFacebookF, FaYoutube, FaInstagram, FaSpotify } from "react-icons/fa";
import { site, socials } from "@/lib/site";

const icons: Record<string, React.ReactNode> = {
  TikTok: <FaTiktok />,
  Facebook: <FaFacebookF />,
  YouTube: <FaYoutube />,
  Instagram: <FaInstagram />,
  Spotify: <FaSpotify />,
};

export function SocialLinks() {
  return (
    <div className="socials">
      {socials.map((s) =>
        s.href ? (
          <a key={s.name} href={s.href} target="_blank" rel="noopener noreferrer" aria-label={s.name}>{icons[s.name]}</a>
        ) : (
          <span key={s.name} title={`${s.name} — coming soon`} aria-label={`${s.name} (coming soon)`}>{icons[s.name]}</span>
        )
      )}
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <p className="display" style={{ color: "var(--bone)", letterSpacing: ".35em" }}>Widow&apos;s Crow</p>
        <SocialLinks />
        <p><a href={`mailto:${site.email}`}>{site.email}</a></p>
        <p style={{ fontSize: ".8rem", marginTop: "1rem" }}>© {new Date().getFullYear()} Widow&apos;s Crow. All rights reserved.</p>
      </div>
    </footer>
  );
}
