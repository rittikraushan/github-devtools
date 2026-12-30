import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "Terms of use for GitHub DevTools.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main className="min-h-screen bg-white text-black px-4 sm:px-6 lg:px-12 py-12">
      <div className="max-w-3xl mx-auto space-y-8">
        <div className="space-y-2 border-b border-neutral-200 pb-6">
          <Link
            href="/"
            className="text-xs text-neutral-500 hover:text-black transition-colors"
          >
            ← Back to Home
          </Link>
          <h1 className="font-unbounded text-3xl sm:text-4xl font-semibold tracking-tight text-black pt-2">
            Terms of Service
          </h1>
          <p className="text-xs text-neutral-500">Last updated: December 30, 2026</p>
        </div>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">1. Use of Service</h2>
          <p>
            GitHub DevTools is provided free of charge for exploring publicly available GitHub data,
            comparing profiles, checking PR and repository health, and generating README SVG cards.
          </p>
        </section>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">2. Fair Usage &amp; Rate Limits</h2>
          <p>
            Automated scraping, abuse, or excessive requests that exhaust shared GitHub API quotas
            may be temporarily rate-limited so the service stays available for everyone.
          </p>
        </section>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">3. Data Accuracy</h2>
          <p>
            All metrics come live from the GitHub API. While we strive for accuracy, GitHub API
            availability, caching, and third-party limits may occasionally cause delays or partial
            results. The service is provided &ldquo;as is&rdquo; without warranties.
          </p>
        </section>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">4. Affiliation</h2>
          <p>
            GitHub DevTools is an independent project and is not affiliated with, endorsed by, or
            sponsored by GitHub, Inc.
          </p>
        </section>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">5. Updates</h2>
          <p>
            These terms may be updated as features evolve. Continued use of the site indicates
            acceptance of the latest version.
          </p>
        </section>
      </div>
    </main>
  );
}
