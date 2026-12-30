import type { Metadata } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
  "https://github-devtools.vercel.app";

export const metadata: Metadata = {
  title: "Repo Health, Maintainer Mood, CLA Check & Good First Issues",
  description:
    "Analyze any public GitHub repository for 30-day maintainer speed, CLA/DCO rules, top contributors, release cadence, and beginner-friendly open issues.",
  alternates: { canonical: "/repo-tools" },
  openGraph: {
    url: `${SITE_URL}/repo-tools`,
    title: "Repo Health & Good First Issues | GitHub DevTools",
    description:
      "Check maintainer speed, CLA/DCO requirements, repository health, and find open beginner-friendly GitHub issues.",
  },
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Repo & Issues", item: `${SITE_URL}/repo-tools` },
  ],
};

export default function RepoToolsLayout({ children }: { children: React.ReactNode }) {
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
