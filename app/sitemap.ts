import type { MetadataRoute } from "next";
import { site } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/music", "/videos", "/about", "/gallery", "/contact"].map((p) => ({ url: `${site.url}${p}`, lastModified: new Date() }));
}
