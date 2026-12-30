import type { Metadata } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
  "https://github-devtools.vercel.app";

export const metadata: Metadata = {
  title: "Contribution Receipts & Live GitHub README SVG Embeds",
  description:
    "Download clean PNG/SVG contribution receipts and generate live Markdown & HTML cards for GitHub stats, UTC streaks, activity graphs, languages, and trophies.",
  alternates: { canonical: "/cards" },
  openGraph: {
    url: `${SITE_URL}/cards`,
    title: "Contribution Receipts & README SVGs | GitHub DevTools",
    description:
      "Create shareable contribution receipts and copy live SVG embed codes for your GitHub profile README.",
  },
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "Receipt & SVG", item: `${SITE_URL}/cards` },
  ],
};

export default function CardsLayout({ children }: { children: React.ReactNode }) {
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
