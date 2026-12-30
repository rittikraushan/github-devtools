"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowDown,
  ArrowLeftRight,
  ArrowUpRight,
  Award,
  BarChart3,
  ChevronDown,
  Code2,
  FileCheck2,
  Flame,
  GitPullRequest,
  PieChart,
  Receipt,
  Sparkles,
  Star,
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { TextDecode } from "@/components/TextDecode";
import { RecentSearches } from "@/components/RecentSearches";
import { useSessionInfo } from "@/lib/use-github-profile";
import { useCooldown } from "@/lib/use-cooldown";
import { extractGitHubUsername } from "@/lib/parse-github";

const SAMPLE_USERS = ["torvalds", "gaearon", "sindresorhus", "tj"];

const ROUTE_LABELS: Record<string, string> = {
  "/overview": "Overview",
  "/compare": "Compare",
  "/pr-health": "PR Health",
  "/repo-tools": "Repo & Issues",
  "/cards": "Receipt & SVG",
  "/insights": "Insights",
};

const FEATURES = [
  {
    title: "PR Health Score",
    description: "See wait time, conflicts, CI checks, and size for your open PRs.",
    href: "/pr-health",
    icon: <GitPullRequest className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Maintainer Mood Meter",
    description: "Check 30-day merged PRs, merge rate, and how fast maintainers reply.",
    href: "/repo-tools",
    icon: <Activity className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Good First Issue Finder",
    description: "Find open beginner-friendly issues by language, keyword, or repo.",
    href: "/repo-tools",
    icon: <Sparkles className="w-4 h-4 text-green-600" />,
  },
  {
    title: "CLA / DCO Check",
    description: "Spot CLA rules, sign-off requirements, and bot labels before you open a PR.",
    href: "/repo-tools",
    icon: <FileCheck2 className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Stats, Rank & Stars",
    description: "See your rank, stars, commits, merged PRs, and followers at a glance.",
    href: "/overview",
    icon: <Star className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Streak & Heatmap",
    description: "Track your current and longest UTC streak on a full 365-day calendar.",
    href: "/overview",
    icon: <Flame className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Achievements & Trophies",
    description: "Unlock live S, A, B, and C trophies from real GitHub activity.",
    href: "/overview",
    icon: <Award className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Contribution Receipt",
    description: "Download a clean merged-PR receipt card in PNG or SVG format.",
    href: "/cards",
    icon: <Receipt className="w-4 h-4 text-green-600" />,
  },
  {
    title: "README SVG Embeds",
    description: "Copy live Markdown & HTML cards for your GitHub profile README.",
    href: "/cards",
    icon: <Code2 className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Compare Users",
    description: "Put two GitHub profiles side by side across stars, PRs, and streaks.",
    href: "/compare",
    icon: <ArrowLeftRight className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Extra GitHub Insights",
    description: "See your most active days and hours, lines changed, releases, and topics.",
    href: "/insights",
    icon: <BarChart3 className="w-4 h-4 text-green-600" />,
  },
  {
    title: "Top Languages",
    description: "Switch between 5 clean charts — bar, donut, pie, columns, and rows.",
    href: "/overview",
    icon: <PieChart className="w-4 h-4 text-green-600" />,
  },
];

const FAQS = [
  {
    q: "Is GitHub DevTools free and do I need to sign in?",
    a: "Yes, it is completely free and works without an account. Enter any public GitHub username or profile URL to explore live stats immediately. Signing in with GitHub is optional and only unlocks higher limits or your own private contribution data.",
  },
  {
    q: "Is the data live and do you store anything?",
    a: "All stats, PRs, streaks, and SVGs are fetched live from the official GitHub API — no hardcoded data and no external database. Your recent searches are saved only in your browser so you can reopen or clear them anytime.",
  },
  {
    q: "How is the contribution streak calculated?",
    a: "A streak counts consecutive days with at least one GitHub contribution using UTC dates (matching GitHub's own calendar). If you haven't contributed yet today in UTC, a streak ending yesterday still counts as current.",
  },
  {
    q: "What counts as a contribution, and are private repos included?",
    a: "GitHub decides what appears on the contribution calendar — typically commits to default or gh-pages branches, opened issues, pull requests, PR reviews, and discussions. Private contributions only appear if you enable \"Include private contributions on my profile\" in GitHub settings, or sign in with your own account.",
  },
  {
    q: "How do I add a live SVG card to my GitHub README?",
    a: "Open the Receipt & SVG page, pick your card (Streak Ring, Activity Graph, Stats, Languages, Receipt, or Trophies) and theme, then click Copy Markdown and paste it into your profile README.md. The image updates automatically from the live API.",
  },
  {
    q: "Does GitHub DevTools work on mobile?",
    a: "Yes. Every page is responsive on mobile and tablet, though desktop gives the best experience for wide contribution heatmaps, side-by-side comparisons, and SVG embeds.",
  },
  {
    q: "Are my private repositories safe?",
    a: "Yes. Public lookups only ever read publicly visible GitHub data. Private repositories are never shared with other visitors and are only accessible to you when signed in with your own GitHub account.",
  },
];

function HomeContent() {
  const router = useRouter();
  const { session, reloadSession } = useSessionInfo();
  const [username, setUsername] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const { coolingDown, trigger } = useCooldown(2000);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = extractGitHubUsername(username);
    if (!clean) return;
    trigger(() => router.push(`/overview?user=${encodeURIComponent(clean)}`));
  }

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.a,
      },
    })),
  };

  return (
    <PageShell session={session} onSessionChanged={reloadSession}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      {/* Screen 1: Hero */}
      <section className="min-h-[calc(100vh-8rem)] w-full flex flex-col items-center justify-center text-center px-4">
        <div className="max-w-2xl w-full space-y-6">
          <h1 className="font-unbounded text-3xl sm:text-4xl lg:text-5xl font-semibold tracking-tight text-black leading-tight">
            <TextDecode text="Live GitHub signals, simplified." durationMs={1500} />
          </h1>

          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed max-w-xl mx-auto">
            Check PR health, streaks, side-by-side comparisons, receipts, and live README cards.
          </p>

          <form
            onSubmit={handleSubmit}
            className="flex flex-col sm:flex-row gap-2.5 pt-2 max-w-xl mx-auto"
          >
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter GitHub username or profile link"
              autoFocus
              className="flex-1 px-4 py-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-green-600 bg-white"
            />
            <button
              type="submit"
              disabled={coolingDown}
              className="px-6 py-3 bg-green-600 text-white rounded text-sm hover:bg-green-700 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Inspect
            </button>
          </form>

          <RecentSearches
            fallbackSamples={SAMPLE_USERS}
            onSelect={(u) => router.push(`/overview?user=${encodeURIComponent(u)}`)}
          />

          <div className="pt-8">
            <a
              href="#features"
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-black"
            >
              <span>Scroll for features</span>
              <ArrowDown className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* Screen 2: Features */}
      <section
        id="features"
        className="min-h-screen w-full flex flex-col justify-center py-20 border-t border-neutral-200 scroll-mt-16"
      >
        <div className="space-y-10">
          <div className="max-w-2xl mx-auto text-center space-y-2">
            <span className="text-xs uppercase tracking-wider text-green-700">Features</span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-black font-unbounded">
              Everything GitHub API gives you
            </h2>
            <p className="text-base text-neutral-600">
              Everything updates live from GitHub — pick any tool to get started.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <Link
                key={f.title}
                href={f.href}
                className="card-hover p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    {f.icon}
                    <ArrowUpRight className="w-4 h-4 text-neutral-400" />
                  </div>
                  <h3 className="text-base text-black">{f.title}</h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">{f.description}</p>
                </div>
                <span className="text-xs text-green-700 font-medium">
                  Open {ROUTE_LABELS[f.href] ?? "page"} →
                </span>
              </Link>
            ))}
          </div>

          <div className="text-center pt-2">
            <Link
              href="/features"
              className="inline-flex items-center gap-1.5 text-xs text-neutral-500 hover:text-black transition-colors"
            >
              Browse all features →
            </Link>
          </div>
        </div>
      </section>

      {/* Screen 3: FAQs */}
      <section
        id="faqs"
        className="min-h-screen w-full flex flex-col justify-center py-20 border-t border-neutral-200 scroll-mt-16"
      >
        <div className="max-w-3xl mx-auto w-full space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs uppercase tracking-wider text-green-700">FAQs</span>
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-black font-unbounded">
              Frequently asked questions
            </h2>
            <p className="text-base text-neutral-600">
              Quick answers about live data, streaks, privacy, and README embeds.
            </p>
          </div>

          <div className="divide-y divide-neutral-200 border border-neutral-200 rounded-md bg-white">
            {FAQS.map((faq, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div key={faq.q}>
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-neutral-50"
                  >
                    <span className="text-sm sm:text-base text-black">{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform ${
                        isOpen ? "rotate-180 text-green-600" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-sm text-neutral-600 leading-relaxed">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </PageShell>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white text-black flex items-center justify-center text-sm text-neutral-500">
          Loading GitHub DevTools...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
