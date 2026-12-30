import type { Metadata } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
  "https://github-devtools.vercel.app";

export const metadata: Metadata = {
  title: "All Features — Complete GitHub DevTools Directory",
  description:
    "Browse every live tool in GitHub DevTools: PR health, maintainer mood meter, CLA/DCO check, streaks, heatmap, trophies, compare users, and README SVG embeds.",
  alternates: { canonical: "/features" },
  openGraph: {
    url: `${SITE_URL}/features`,
    title: "All Features | GitHub DevTools",
    description:
      "Complete directory of live GitHub analytics, comparison, repository, and README embed tools.",
  },
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "All Features", item: `${SITE_URL}/features` },
  ],
};

export default function FeaturesLayout({ children }: { children: React.ReactNode }) {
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
