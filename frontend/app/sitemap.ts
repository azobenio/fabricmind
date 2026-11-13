import type { MetadataRoute } from "next";

const SITE = "https://fabricmind.vercel.app";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE}/`, priority: 1 },
    { url: `${SITE}/chat`, priority: 0.8 },
    { url: `${SITE}/quiz`, priority: 0.8 },
  ];
}
