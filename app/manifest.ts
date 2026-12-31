import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Traction",
    short_name: "Traction",
    description: "Everything you need to do in one place, and one easy thing to start right now.",
    start_url: "/",
    display: "standalone",
    background_color: "#0F5C4D",
    theme_color: "#0F5C4D",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
