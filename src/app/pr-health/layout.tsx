import type { Metadata } from "next";

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
  "https://github-devtools.vercel.app";

export const metadata: Metadata = {
  title: "PR Health Score — Check Open Pull Requests",
  description:
    "Check wait times, merge conflicts, CI status, and diff size for any GitHub user's open pull requests in one clear view.",
  alternates: { canonical: "/pr-health" },
  openGraph: {
    url: `${SITE_URL}/pr-health`,
    title: "PR Health Score | GitHub DevTools",
    description:
      "Monitor open pull request wait times, merge conflicts, CI checks, and size live from GitHub.",
  },
};

const breadcrumb = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE_URL}/` },
    { "@type": "ListItem", position: 2, name: "PR Health", item: `${SITE_URL}/pr-health` },
  ],
};

export default function PRHealthLayout({ children }: { children: React.ReactNode }) {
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
