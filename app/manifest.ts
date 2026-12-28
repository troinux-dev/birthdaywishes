import type { MetadataRoute } from "next";

/** Lets phones add Wish Well to the Home Screen (needed on iPhone for guests' "Remind me" notifications). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wish Well", short_name: "Wish Well", description: "Birthday pages full of wishes, photos and videos.",
    start_url: "/", display: "standalone", background_color: "#1A86D9", theme_color: "#1A86D9",
    id: "/", scope: "/", orientation: "portrait",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
}
