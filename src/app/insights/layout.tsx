import type { Metadata } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
  "https://github-devtools.vercel.app";

export const metadata: Metadata = {
  title: "Extra GitHub Insights — Active Hours, Releases & Topics",
  description:
    "Explore most active days and UTC hours, lines added and removed in recent PRs, recent releases, forks, average repo age, and repository topics.",
  alternates: { canonical: "/insights" },
  openGraph: {
    url: `${SITE_URL}/insights`,
    title: "Extra GitHub Insights | GitHub DevTools",
    description:
      "Most active days and UTC hours, lines changed, recent releases, and repository topics for any GitHub user.",
  },
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Insights", item: `${SITE_URL}/insights` },
  ],
};

export default function InsightsLayout({ children }: { children: React.ReactNode }) {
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
