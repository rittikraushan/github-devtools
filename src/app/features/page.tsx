"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Activity,
  ArrowLeftRight,
  ArrowUpRight,
  Award,
  BarChart3,
  Code2,
  FileCheck2,
  Flame,
  GitPullRequest,
  Package,
  Quote,
  Receipt,
  Sparkles,
  Star,
} from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { SearchUserSync } from "@/components/SearchUserSync";
import { useSessionInfo } from "@/lib/use-github-profile";

interface FeatureItem {
  title: string;
  description: string;
  href: string;
  icon: React.ReactNode;
}

interface FeatureGroup {
  heading: string;
  items: FeatureItem[];
}

const FEATURE_GROUPS: FeatureGroup[] = [
  {
    heading: "PR & Maintainer Intelligence",
    items: [
      {
        title: "PR Health Score",
        description: "See wait time, conflicts, CI checks, and size for your open PRs in one view.",
        href: "/pr-health",
        icon: <GitPullRequest className="w-4 h-4 text-green-600" />,
      },
      {
        title: "Maintainer Mood Meter",
        description: "Check 30-day merged PRs, merge rate, and how fast maintainers reply and merge.",
        href: "/repo-tools",
        icon: <Activity className="w-4 h-4 text-green-600" />,
      },
      {
        title: "Good First Issue Finder",
        description: "Find open beginner-friendly issues filtered by language, keyword, or repo.",
        href: "/repo-tools",
        icon: <Sparkles className="w-4 h-4 text-green-600" />,
      },
      {
        title: "CLA / DCO Check",
        description: "Spot CLA rules, sign-off requirements, and bot labels before opening a PR.",
        href: "/repo-tools",
        icon: <FileCheck2 className="w-4 h-4 text-green-600" />,
      },
    ],
  },
  {
    heading: "Profile Showcase & Stats",
    items: [
      {
        title: "Stats, Rank & Combined Stars",
        description: "See own and external stars, commits, merged PRs, followers, and rank grade.",
        href: "/overview",
        icon: <Star className="w-4 h-4 text-green-600" />,
      },
      {
        title: "Streak & Contribution Heatmap",
        description: "Track your current and longest UTC streak on a full 365-day calendar.",
        href: "/overview",
        icon: <Flame className="w-4 h-4 text-green-600" />,
      },
      {
        title: "Achievements & Trophies",
        description: "Unlock live S, A, B, and C trophies from real stars, commits, PRs, and streaks.",
        href: "/overview",
        icon: <Award className="w-4 h-4 text-green-600" />,
      },
      {
        title: "Maintainer Quotes & Org Logos",
        description: "Read real review comments from merged PRs along with organization badges.",
        href: "/overview",
        icon: <Quote className="w-4 h-4 text-green-600" />,
      },
    ],
  },
  {
    heading: "Shareables & README Embeds",
    items: [
      {
        title: "Contribution Receipt (PNG / SVG)",
        description: "Download a clean merged-PR receipt card in PNG or SVG with multiple themes.",
        href: "/cards",
        icon: <Receipt className="w-4 h-4 text-green-600" />,
      },
      {
        title: "Live README SVG Embeds",
        description: "Copy live Markdown and HTML cards for stats, streak, activity, languages, and trophies.",
        href: "/cards",
        icon: <Code2 className="w-4 h-4 text-green-600" />,
      },
    ],
  },
  {
    heading: "Extra GitHub API Insights",
    items: [
      {
        title: "Compare Users",
        description: "Put two GitHub profiles side by side across stars, commits, PRs, streaks, and languages.",
        href: "/compare",
        icon: <ArrowLeftRight className="w-4 h-4 text-green-600" />,
      },
      {
        title: "Active Hours & Lines Changed",
        description: "See which days and UTC hours you code most, plus lines added and removed in recent PRs.",
        href: "/insights",
        icon: <BarChart3 className="w-4 h-4 text-green-600" />,
      },
      {
        title: "Releases, Topics & Top Contributors",
        description: "Check recent releases, how often a repo ships, topic tags, and who maintains it most.",
        href: "/insights",
        icon: <Package className="w-4 h-4 text-green-600" />,
      },
    ],
  },
];

function FeaturesContent() {
  const router = useRouter();
  const [user, setUser] = useState("");
  const { session, reloadSession } = useSessionInfo();

  function linkFor(base: string): string {
    if (!user) return base;
    return `${base}?user=${encodeURIComponent(user)}`;
  }

  function handleCardClick(e: React.MouseEvent<HTMLAnchorElement>, base: string) {
    if (user || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    const liveUser =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("user")?.trim() || ""
        : "";
    if (liveUser) {
      e.preventDefault();
      router.push(`${base}?user=${encodeURIComponent(liveUser)}`);
    }
  }

  return (
    <PageShell session={session} onSessionChanged={reloadSession}>
      <SearchUserSync onUserChange={setUser} />
      <div className="space-y-12">
        <div className="border-b border-neutral-200 pb-6 space-y-2">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-black">
            All Features
          </h1>
          <p className="text-base text-neutral-600 max-w-2xl">
            Every tool in GitHub DevTools runs live from GitHub — click any card to open it.
          </p>
        </div>

        {FEATURE_GROUPS.map((group) => (
          <section key={group.heading} className="space-y-4">
            <h2 className="text-sm uppercase tracking-wider text-neutral-500 border-b border-neutral-100 pb-2">
              {group.heading}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {group.items.map((item) => (
                <Link
                  key={item.title}
                  href={linkFor(item.href)}
                  onClick={(e) => handleCardClick(e, item.href)}
                  className="card-hover p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between">
                      {item.icon}
                      <ArrowUpRight className="w-4 h-4 text-neutral-400" />
                    </div>
                    <h3 className="text-base text-black">{item.title}</h3>
                    <p className="text-sm text-neutral-600 leading-relaxed">
                      {item.description}
                    </p>
                  </div>
                  <span className="text-xs text-green-700">Open {item.href}</span>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </PageShell>
  );
}

export default function FeaturesPage() {
  return <FeaturesContent />;
}
