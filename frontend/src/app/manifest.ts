import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "MA6 Debt",
    short_name: "MA6 Debt",
    start_url: "/dashboard",
    scope: "/",
    id: "/",
    display: "standalone",
    background_color: "#FFFBEB",
    theme_color: "#FCD34D",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
