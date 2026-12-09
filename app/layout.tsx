import type { Metadata } from "next";
import { Cinzel, Cormorant_Garamond } from "next/font/google";
import { site } from "@/lib/site";
import "./globals.css";

const display = Cinzel({ variable: "--font-display", subsets: ["latin"] });
const body = Cormorant_Garamond({ variable: "--font-body", subsets: ["latin"], weight: ["400", "500", "600"] });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: "Widow's Crow — Official Site", template: "%s | Widow's Crow" },
  description: site.description,
  icons: { icon: "/logo.png" },
  openGraph: { title: "Widow's Crow", description: site.description, url: site.url, siteName: "Widow's Crow", images: ["/images/hero.png"], type: "website" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${body.variable}`}>
      <body>{children}</body>
    </html>
  );
}
