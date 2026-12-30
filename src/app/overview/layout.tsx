import type { Metadata } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
  "https://github-devtools.vercel.app";

export const metadata: Metadata = {
  title: "GitHub Profile Overview — Stats, Streaks, Heatmap & Trophies",
  description:
    "Inspect any public GitHub profile with live rank, combined stars, UTC streaks, 365-day heatmap, top languages, achievements, and merged PRs.",
  alternates: { canonical: "/overview" },
  openGraph: {
    url: `${SITE_URL}/overview`,
    title: "GitHub Profile Overview | GitHub DevTools",
    description:
      "Live stats, rank, UTC streaks, contribution heatmap, top languages, trophies, and merged PRs for any GitHub user.",
  },
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Overview", item: `${SITE_URL}/overview` },
  ],
};

export default function OverviewLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb) }}
      />
      {children}
    </>
  );
}
