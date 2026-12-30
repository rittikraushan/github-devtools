import type { Metadata } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
  "https://github-devtools.vercel.app";

export const metadata: Metadata = {
  title: "Compare GitHub Users Side by Side",
  description:
    "Compare two GitHub profiles head-to-head across stars, commits, merged PRs, merge rate, UTC streaks, top languages, and heatmaps.",
  alternates: { canonical: "/compare" },
  openGraph: {
    url: `${SITE_URL}/compare`,
    title: "Compare GitHub Users | GitHub DevTools",
    description:
      "Head-to-head live GitHub comparison across stars, commits, PRs, streaks, languages, and heatmaps.",
  },
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Compare Users", item: `${SITE_URL}/compare` },
  ],
};

export default function CompareLayout({ children }: { children: React.ReactNode }) {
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
