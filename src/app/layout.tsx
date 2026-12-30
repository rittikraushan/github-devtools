import type { Metadata } from "next";
import Script from "next/script";
import { DM_Sans, Unbounded } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";

const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
  display: "block",
  preload: true,
});

const unbounded = Unbounded({
  variable: "--font-unbounded",
  subsets: ["latin"],
  display: "block",
  preload: true,
});

const SITE_URL =
  process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "") ||
  "https://github-devtools.vercel.app";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "GitHub DevTools — Clear Live Insights for Any GitHub Profile",
    template: "%s | GitHub DevTools",
  },
  description:
    "Explore live GitHub stats, UTC streaks, PR health, side-by-side user comparisons, contribution receipts, and live README SVG cards.",
  alternates: {
    canonical: "/",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  openGraph: {
    type: "website",
    url: SITE_URL,
    siteName: "GitHub DevTools",
    title: "GitHub DevTools — Clear Live Insights for Any GitHub Profile",
    description:
      "Explore live GitHub stats, UTC streaks, PR health, side-by-side user comparisons, contribution receipts, and live README SVG cards.",
  },
  twitter: {
    card: "summary_large_image",
    title: "GitHub DevTools — Clear Live Insights for Any GitHub Profile",
    description:
      "Explore live GitHub stats, UTC streaks, PR health, user comparisons, contribution receipts, and README SVG cards.",
  },
};

const siteJsonLd = [
  {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: "GitHub DevTools",
    url: SITE_URL,
    description:
      "Explore live GitHub stats, UTC streaks, PR health, side-by-side user comparisons, contribution receipts, and live README SVG cards.",
    potentialAction: {
      "@type": "SearchAction",
      target: `${SITE_URL}/overview?user={search_term_string}`,
      "query-input": "required name=search_term_string",
    },
  },
  {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: "GitHub DevTools",
    url: SITE_URL,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "USD",
    },
    author: {
      "@type": "Person",
      name: "Rittik Raushan",
      url: "https://github.com/rittikraushan",
    },
  },
];

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} ${unbounded.variable} h-full antialiased`}>
      <body className="min-h-full bg-white text-black font-sans antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(siteJsonLd) }}
        />
        {children}
        <Analytics />
        <SpeedInsights />
        {process.env.NODE_ENV === "production" && (
          <Script id="microsoft-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);})(window,document,"clarity","script","1018qzmo4zp");`}
          </Script>
        )}
      </body>
    </html>
  );
}
