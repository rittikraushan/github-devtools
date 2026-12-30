import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GitHub DevTools",
    short_name: "GitHub DevTools",
    description:
      "Live GitHub stats, UTC streaks, PR health scores, side-by-side user comparisons, contribution receipts, and README SVG embeds.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#16a34a",
    icons: [
      {
        src: "/devtools-grid.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
