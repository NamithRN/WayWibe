import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "WayVibe",
    short_name: "WayVibe",
    description: "Minimal, open-source, ad-free music player.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "any",
    background_color: "#0a0a0b",
    theme_color: "#0a0a0b",
    categories: ["music", "entertainment"],
    icons: [
      { src: "/pwa-icon/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/pwa-icon/192?maskable=1", sizes: "192x192", type: "image/png", purpose: "maskable" },
      { src: "/pwa-icon/512?maskable=1", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
    shortcuts: [
      { name: "Search", url: "/?tab=search", icons: [{ src: "/pwa-icon/192", sizes: "192x192" }] },
      { name: "Library", url: "/?tab=library", icons: [{ src: "/pwa-icon/192", sizes: "192x192" }] },
      { name: "TV mode", url: "/tv", icons: [{ src: "/pwa-icon/192", sizes: "192x192" }] },
    ],
  };
}
