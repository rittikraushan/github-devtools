import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How GitHub DevTools handles GitHub data, browser storage, and optional sign-in.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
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
            Privacy Policy
          </h1>
          <p className="text-xs text-neutral-500">Last updated: December 30, 2026</p>
        </div>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">1. No External Database</h2>
          <p>
            GitHub DevTools does not store your GitHub profile, repositories, pull requests, or
            search history in any external database. All statistics and SVG cards are fetched live
            from the official GitHub API.
          </p>
        </section>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">2. Optional GitHub Sign-In</h2>
          <p>
            You can use public features without signing in. If you choose to sign in with GitHub
            OAuth, we request only read-only scopes (<code>read:user</code> and{" "}
            <code>read:org</code>). Your session is stored inside an encrypted, HTTP-only cookie in
            your own browser. Signing out deletes that cookie immediately; it does not sign you out
            of GitHub.com.
          </p>
        </section>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">3. Browser Storage &amp; Caching</h2>
          <p>
            We use browser <code>localStorage</code> solely to save your last 5 recent username
            searches (which you can remove or clear at any time), and <code>sessionStorage</code>{" "}
            for temporary 5-minute profile caching to reduce duplicate API calls.
          </p>
        </section>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">4. Analytics</h2>
          <p>
            We use Vercel Web Analytics, Vercel Speed Insights, and Microsoft Clarity to understand
            aggregate traffic, page performance, and how visitors interact with the interface (such as
            clicks and scrolling). Sensitive inputs are masked by default, and no GitHub tokens or
            private repository data are ever sent to analytics.
          </p>
        </section>

        <section className="space-y-3 text-sm text-neutral-700 leading-relaxed">
          <h2 className="text-base font-semibold text-black">5. Revoking Access &amp; Contact</h2>
          <p>
            You can revoke GitHub OAuth access anytime in your GitHub settings under{" "}
            <strong>Applications → Authorized OAuth Apps</strong>. For questions, reach out via{" "}
            <a
              href="https://github.com/rittikraushan"
              target="_blank"
              rel="noreferrer"
              className="text-black font-medium underline underline-offset-4 hover:text-green-700"
            >
              GitHub
            </a>
            .
          </p>
        </section>
      </div>
    </main>
  );
}
