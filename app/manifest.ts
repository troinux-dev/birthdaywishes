import type { MetadataRoute } from "next";

/** Lets phones add Wish Well to the Home Screen (needed on iPhone for guests' "Remind me" notifications). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Wish Well", short_name: "Wish Well", description: "Birthday pages full of wishes, photos and videos.",
    start_url: "/", display: "standalone", background_color: "#081733", theme_color: "#0F2F6B",
    icons: [{ src: "/apple-icon.png", sizes: "180x180", type: "image/png" }, { src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
