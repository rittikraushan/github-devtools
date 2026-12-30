"use client";

import { useState } from "react";
import { Award, Code2, ExternalLink, Quote } from "lucide-react";
import {
  OcticonCommit,
  OcticonFlame,
  OcticonGitMerge,
  OcticonGlobe,
  OcticonPeople,
  OcticonPullRequest,
  OcticonRepo,
  OcticonStar,
} from "./GitHubIcons";
import { MergedPRItem, ProfilePayload } from "@/lib/types";
import { HeatmapGraph } from "./HeatmapGraph";
import { AnimatedNumber } from "./AnimatedNumber";
import { TopLanguagesCard } from "./TopLanguagesCard";

interface OverviewTabProps {
  data: ProfilePayload;
  isAuthenticated?: boolean;
  onOpenAuth?: () => void;
  onInspectRepo: (repoFullName: string) => void;
}

export function OverviewTab({
  data,
  isAuthenticated = false,
  onOpenAuth,
  onInspectRepo,
}: OverviewTabProps) {
  const { user, stats, streak, heatmap, languages, trophies, orgs, mergedPRs, maintainerQuotes, pinnedRepos, topRepos, extra } = data;
  const featuredRepos = pinnedRepos.length > 0 ? pinnedRepos : topRepos;

  const [allPRs, setAllPRs] = useState<MergedPRItem[]>(mergedPRs);
  const [loadedAll, setLoadedAll] = useState(false);
  const [loadingAllPRs, setLoadingAllPRs] = useState(false);
  const [loadAllError, setLoadAllError] = useState<string | null>(null);

  const visiblePRs = isAuthenticated
    ? loadedAll
      ? allPRs
      : allPRs.slice(0, 20)
    : allPRs.slice(0, 6);

  const hasMorePRs = isAuthenticated
    ? !loadedAll && stats.mergedPRs > visiblePRs.length
    : stats.mergedPRs > visiblePRs.length;

  async function handleShowAllPRs() {
    if (loadingAllPRs) return;
    setLoadingAllPRs(true);
    setLoadAllError(null);
    try {
      const res = await fetch(
        `/api/github/merged-prs?username=${encodeURIComponent(user.login)}&limit=100`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as { prs?: MergedPRItem[]; error?: string };
      if (!res.ok || !json.prs) {
        setLoadAllError(json.error || "Could not load remaining merged PRs.");
      } else {
        setAllPRs(json.prs);
        setLoadedAll(true);
      }
    } catch {
      setLoadAllError("Network error while loading merged PRs.");
    } finally {
      setLoadingAllPRs(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top profile strip */}
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-3.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={user.avatarUrl}
            alt={user.login}
            className="w-14 h-14 rounded-md border border-neutral-200 shrink-0"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-mono text-lg font-bold text-[#111111]">
                {user.name || user.login}
              </h2>
              <a
                href={user.htmlUrl}
                target="_blank"
                rel="noreferrer"
                className="font-mono text-xs text-neutral-500 hover:text-green-600 inline-flex items-center gap-1"
              >
                @{user.login}
                <ExternalLink className="w-3 h-3" />
              </a>
              <span className="font-mono text-[11px] font-semibold px-2 py-0.5 rounded border border-green-600 text-green-700 bg-white">
                Rank {stats.rank.grade} ({stats.rank.score}/100)
              </span>
            </div>
            {user.bio && (
              <p className="font-hand text-base text-[#262626] mt-1 line-clamp-2">{user.bio}</p>
            )}
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-neutral-500 mt-1.5">
              {user.company && <span>{user.company}</span>}
              {user.location && <span>{user.location}</span>}
              {user.blog && (
                <a
                  href={user.blog.startsWith("http") ? user.blog : `https://${user.blog}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-green-700 hover:underline"
                >
                  {user.blog}
                </a>
              )}
              <span>Joined {new Date(user.createdAt).getFullYear()}</span>
              {typeof user.sponsorsCount === "number" && (
                <span>{user.sponsorsCount} sponsors</span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-4 shrink-0 border-t sm:border-t-0 sm:border-l border-neutral-200 pt-3 sm:pt-0 sm:pl-4">
          <div className="text-left sm:text-right">
            <div className="text-[11px] text-neutral-500 flex items-center gap-1 sm:justify-end">
              <OcticonStar className="w-3 h-3 text-green-600" />
              Combined Stars
            </div>
            <div className="font-mono text-lg font-bold text-green-700">
              <AnimatedNumber value={stats.combinedStarsWithContribs} />
            </div>
          </div>
        </div>
      </div>

      {/* Orgs strip */}
      {orgs.length > 0 && (
        <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
          <span className="font-mono text-[11px] font-semibold text-neutral-500 uppercase tracking-wide">
            Organizations
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            {orgs.map((org) => (
              <a
                key={org.login}
                href={org.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-2 py-1 border border-neutral-200 rounded hover:border-green-600 text-xs"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={org.avatarUrl}
                  alt={org.login}
                  className="w-4 h-4 rounded-sm"
                />
                <span className="font-mono text-[11px] text-[#111111]">{org.login}</span>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Primary stats grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard
          label="Own Repo Stars"
          value={stats.totalStars}
          sub={`+${extra.combinedExternalStars.toLocaleString()} external`}
          icon={<OcticonStar className="w-3.5 h-3.5 text-green-600" />}
        />
        <StatCard
          label="Commits"
          value={stats.totalCommits}
          sub={stats.commitsSource === "graphql" ? "Last 12 months" : "Recent activity est."}
          icon={<OcticonCommit className="w-3.5 h-3.5 text-green-600" />}
        />
        <StatCard
          label="Merged PRs"
          value={stats.mergedPRs}
          sub={`${stats.mergeRate}% merge rate · ${stats.openPRs} open`}
          icon={<OcticonGitMerge className="w-3.5 h-3.5 text-green-600" />}
        />
        <StatCard
          label="Followers"
          value={stats.followers}
          sub={`${user.publicRepos} public repos`}
          icon={<OcticonPeople className="w-3.5 h-3.5 text-green-600" />}
        />
      </div>

      {/* Streak + Top Languages row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase tracking-wide text-[#111111] flex items-center gap-1.5">
              <OcticonFlame className="w-3.5 h-3.5 text-green-600" />
              Contribution Streak
            </h3>
            <span className="text-[10px] font-mono text-neutral-500">
              {streak.totalActiveDays} active days
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="relative overflow-hidden border border-neutral-200 rounded p-3 bg-white">
              {/* Rising green tide layers */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 tide-container">
                <svg
                  viewBox="0 0 240 40"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 bottom-0 h-full tide-wave-track-slow text-green-600/10"
                >
                  <path
                    fill="currentColor"
                    d="M0,18 C30,6 60,30 90,18 C120,6 150,30 180,18 C210,6 240,30 240,18 L240,40 L0,40 Z"
                  />
                </svg>
                <svg
                  viewBox="0 0 240 40"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 bottom-0 h-full tide-wave-track text-green-600/15"
                >
                  <path
                    fill="currentColor"
                    d="M0,22 C30,10 60,32 90,22 C120,10 150,32 180,22 C210,10 240,32 240,22 L240,40 L0,40 Z"
                  />
                </svg>
              </div>
              <div className="relative z-10">
                <div className="font-mono text-2xl font-bold text-green-600">
                  <AnimatedNumber value={streak.current} suffix="d" />
                </div>
                <div className="text-xs font-medium text-[#111111] mt-0.5">Current Streak</div>
                <div className="text-[11px] text-neutral-500 font-mono mt-1">
                  {streak.currentStart ? `${streak.currentStart}` : "No active streak"}
                </div>
              </div>
            </div>

            <div className="relative overflow-hidden border border-neutral-200 rounded p-3 bg-white">
              {/* Rising water-blue tide layers */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 tide-container-delayed">
                <svg
                  viewBox="0 0 240 40"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 bottom-0 h-full tide-wave-track-slow text-sky-500/10"
                >
                  <path
                    fill="currentColor"
                    d="M0,18 C30,6 60,30 90,18 C120,6 150,30 180,18 C210,6 240,30 240,18 L240,40 L0,40 Z"
                  />
                </svg>
                <svg
                  viewBox="0 0 240 40"
                  preserveAspectRatio="none"
                  className="absolute inset-x-0 bottom-0 h-full tide-wave-track text-sky-500/15"
                >
                  <path
                    fill="currentColor"
                    d="M0,22 C30,10 60,32 90,22 C120,10 150,32 180,22 C210,10 240,32 240,22 L240,40 L0,40 Z"
                  />
                </svg>
              </div>
              <div className="relative z-10">
                <div className="font-mono text-2xl font-bold text-[#111111]">
                  <AnimatedNumber value={streak.longest} suffix="d" />
                </div>
                <div className="text-xs font-medium text-[#111111] mt-0.5">Longest Streak</div>
                <div className="text-[11px] text-neutral-500 font-mono mt-1">
                  {streak.longestStart ? `${streak.longestStart}` : "—"}
                </div>
              </div>
            </div>
          </div>
          <div className="text-[11px] text-neutral-600 pt-1 border-t border-neutral-200 flex justify-between">
            <span>Avg time to merge PR</span>
            <span className="font-mono font-semibold text-[#111111]">
              {stats.avgDaysToMerge}d
            </span>
          </div>
        </div>

        <TopLanguagesCard languages={languages} publicRepos={user.publicRepos} />
      </div>

      {/* Contribution heatmap */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wide text-[#111111]">
            Contribution Heatmap
          </h3>
          <span className="font-mono text-xs text-green-700 font-semibold">
            <AnimatedNumber value={streak.totalContributions} /> total contributions
          </span>
        </div>
        <HeatmapGraph days={heatmap} source={streak.source} />
      </div>

      {/* Achievements / Trophies */}
      <div className="card p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-green-600" />
            <h3 className="text-xs font-bold uppercase tracking-wide text-black">
              Achievements &amp; Trophies
            </h3>
          </div>
          <span className="text-[11px] text-neutral-500">
            Calculated from live GitHub stats · {trophies.filter((t) => t.unlocked).length}/{trophies.length} unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {trophies.map((t) => {
            const meta = getTrophyMeta(t.id, data);
            const tierStyle =
              t.tier === "S"
                ? { badge: "bg-green-600 text-white", label: "S · Top" }
                : t.tier === "A"
                ? { badge: "bg-black text-white", label: "A · Strong" }
                : t.tier === "B"
                ? { badge: "bg-sky-500 text-white", label: "B · Good" }
                : { badge: "bg-neutral-200 text-neutral-700", label: "C · Starter" };

            return (
              <div
                key={t.id}
                className={`border border-neutral-200 rounded-md p-3.5 flex flex-col justify-between gap-3 bg-white ${
                  !t.unlocked ? "opacity-55" : ""
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="inline-flex items-center justify-center w-8 h-8 rounded-md border border-neutral-200 bg-neutral-50 text-black shrink-0">
                    {meta.icon}
                  </span>
                  <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap ${tierStyle.badge}`}>
                    {tierStyle.label}
                  </span>
                </div>

                <div className="space-y-0.5">
                  <div className="text-sm font-semibold text-black leading-snug">{t.title}</div>
                  <div className="text-xs text-neutral-500">{t.detail}</div>
                </div>

                <div className="space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-neutral-100 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500 bg-green-600"
                      style={{ width: `${meta.pct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-neutral-500">
                    <span>{meta.current.toLocaleString()}</span>
                    <span>{meta.nextLabel}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Merged PR cards with stars */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wide text-[#111111] flex items-center gap-1.5">
            <OcticonPullRequest className="w-3.5 h-3.5 text-green-600" />
            Merged Pull Requests (sorted by repo stars)
          </h3>
          <span className="text-[11px] text-neutral-500">
            Showing {visiblePRs.length} of {stats.mergedPRs}
          </span>
        </div>

        {visiblePRs.length === 0 ? (
          <div className="card p-5 text-xs text-neutral-500 text-center">
            No public merged pull requests found for @{user.login}.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visiblePRs.map((pr) => (
                <div key={`${pr.repoFullName}#${pr.number}`} className="card-hover p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pr.ownerAvatarUrl}
                        alt={pr.repoFullName}
                        className="w-5 h-5 rounded-sm border border-neutral-200 shrink-0"
                      />
                      <button
                        type="button"
                        onClick={() => onInspectRepo(pr.repoFullName)}
                        className="font-mono text-xs font-semibold text-[#111111] hover:text-green-600 truncate cursor-pointer"
                        title="Inspect repo health & maintainer mood"
                      >
                        {pr.repoFullName}#{pr.number}
                      </button>
                    </div>
                    <span className="font-mono text-xs font-bold text-green-700 shrink-0">
                      ★ {pr.repoStars.toLocaleString()}
                    </span>
                  </div>

                  <a
                    href={pr.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-sm font-medium text-[#111111] hover:text-green-700 leading-snug"
                  >
                    {pr.title}
                  </a>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500 pt-1 border-t border-neutral-100">
                    <div className="flex items-center gap-2.5 font-mono">
                      {pr.isExternal && (
                        <span className="text-green-700 font-semibold">external</span>
                      )}
                      <span>{pr.daysToMerge}d to merge</span>
                      {(pr.additions > 0 || pr.deletions > 0) && (
                        <span>
                          <span className="text-green-700">+{pr.additions}</span>{" "}
                          <span className="text-red-600">-{pr.deletions}</span>
                        </span>
                      )}
                    </div>
                    <span>{new Date(pr.mergedAt).toLocaleDateString()}</span>
                  </div>
                </div>
              ))}

              {/* Matching skeleton cards while loading all remaining PRs */}
              {loadingAllPRs &&
                [0, 1, 2, 3].map((i) => (
                  <div key={`pr-sk-${i}`} className="card p-3.5 space-y-2.5" aria-hidden="true">
                    <div className="flex justify-between gap-2">
                      <div className="skeleton h-4 w-44" />
                      <div className="skeleton h-4 w-14" />
                    </div>
                    <div className="skeleton h-4 w-4/5" />
                    <div className="skeleton h-3 w-36" />
                  </div>
                ))}
            </div>

            {loadAllError && (
              <p className="text-xs text-red-700 text-center">{loadAllError}</p>
            )}

            {hasMorePRs && (
              <div className="flex justify-center pt-1">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleShowAllPRs}
                    disabled={loadingAllPRs}
                    className="px-5 py-2 rounded-full border border-neutral-300 bg-white text-xs text-black hover:border-black transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {loadingAllPRs
                      ? "Loading all merged PRs..."
                      : `Show all merged PRs (${stats.mergedPRs})`}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="px-5 py-2 rounded-full bg-black text-white text-xs hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    Sign in to see all merged PRs ({stats.mergedPRs})
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Maintainer quotes */}
      {maintainerQuotes.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wide text-[#111111] flex items-center gap-1.5">
            <Quote className="w-3.5 h-3.5 text-green-600" />
            Maintainer Review Quotes (live from PR reviews)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {maintainerQuotes.map((q, idx) => (
              <div key={idx} className="card p-4 space-y-2.5">
                <p className="text-xs text-[#111111] leading-relaxed italic">
                  &ldquo;{q.body}&rdquo;
                </p>
                <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-2 border-t border-neutral-100">
                  <div className="flex items-center gap-2">
                    {q.authorAvatarUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={q.authorAvatarUrl}
                        alt={q.author}
                        className="w-4 h-4 rounded-full"
                      />
                    )}
                    <span className="font-mono text-[#111111]">@{q.author}</span>
                    {q.authorAssociation && (
                      <span className="text-[10px] uppercase">{q.authorAssociation}</span>
                    )}
                  </div>
                  <a
                    href={q.commentUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono hover:text-green-600"
                  >
                    {q.repoFullName}#{q.prNumber}
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Featured / Pinned Repos */}
      {featuredRepos.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-mono text-xs font-bold uppercase tracking-wide text-[#111111]">
            {pinnedRepos.length > 0 ? "Pinned Repositories" : "Top Repositories"}
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {featuredRepos.slice(0, 6).map((repo) => (
              <div key={repo.fullName} className="card-hover p-3.5 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <a
                    href={repo.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="font-mono text-xs font-bold text-[#111111] hover:text-green-600 truncate"
                  >
                    {repo.name}
                  </a>
                  <button
                    type="button"
                    onClick={() => onInspectRepo(repo.fullName)}
                    className="text-[10px] font-mono px-1.5 py-0.5 border border-neutral-200 rounded hover:border-green-600 hover:text-green-700 cursor-pointer shrink-0"
                  >
                    Health
                  </button>
                </div>
                <p className="font-hand text-base text-[#262626] line-clamp-2">
                  {repo.description || "No description provided."}
                </p>
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono text-neutral-500">
                  {repo.language && <span>{repo.language}</span>}
                  <span>★ {repo.stars.toLocaleString()}</span>
                  <span>forks {repo.forks.toLocaleString()}</span>
                  {repo.license && <span>{repo.license}</span>}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function getTrophyMeta(id: string, data: ProfilePayload): {
  icon: React.ReactNode;
  current: number;
  pct: number;
  nextLabel: string;
} {
  const compute = (val: number, thresholds: [number, number, number]) => {
    const [b, a, s] = thresholds;
    if (val >= s) return { pct: 100, nextLabel: "Max tier (S)" };
    if (val >= a) return { pct: Math.min(99, Math.round((val / s) * 100)), nextLabel: `${s.toLocaleString()} for S` };
    if (val >= b) return { pct: Math.min(99, Math.round((val / a) * 100)), nextLabel: `${a.toLocaleString()} for A` };
    return { pct: Math.max(4, Math.min(99, Math.round((val / b) * 100))), nextLabel: `${b.toLocaleString()} for B` };
  };

  switch (id) {
    case "stars": {
      const val = data.stats.totalStars;
      return { icon: <OcticonStar className="w-4 h-4" />, current: val, ...compute(val, [15, 100, 500]) };
    }
    case "commits": {
      const val = data.stats.totalCommits;
      return { icon: <OcticonCommit className="w-4 h-4" />, current: val, ...compute(val, [100, 500, 1500]) };
    }
    case "prs": {
      const val = data.stats.mergedPRs;
      return { icon: <OcticonGitMerge className="w-4 h-4" />, current: val, ...compute(val, [5, 30, 100]) };
    }
    case "streak": {
      const val = data.streak.longest;
      return { icon: <OcticonFlame className="w-4 h-4" />, current: val, ...compute(val, [7, 30, 100]) };
    }
    case "oss": {
      const val = data.extra.externalReposContributed;
      return { icon: <OcticonGlobe className="w-4 h-4" />, current: val, ...compute(val, [1, 5, 15]) };
    }
    case "polyglot": {
      const val = data.languages.length;
      return { icon: <Code2 className="w-4 h-4" />, current: val, ...compute(val, [3, 5, 8]) };
    }
    case "followers": {
      const val = data.stats.followers;
      return { icon: <OcticonPeople className="w-4 h-4" />, current: val, ...compute(val, [20, 100, 500]) };
    }
    case "repos":
    default: {
      const val = data.user.publicRepos;
      return { icon: <OcticonRepo className="w-4 h-4" />, current: val, ...compute(val, [8, 20, 50]) };
    }
  }
}

function StatCard({
  label,
  value,
  sub,
  icon,
}: {
  label: string;
  value: number;
  sub: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="card p-3.5 space-y-1">
      <div className="flex items-center justify-between text-[11px] text-neutral-500">
        <span>{label}</span>
        {icon}
      </div>
      <div className="font-mono text-xl font-bold text-[#111111]">
        <AnimatedNumber value={value} />
      </div>
      <div className="text-[11px] text-neutral-500 truncate">{sub}</div>
    </div>
  );
}
