"use client";

import { useState } from "react";
import {
  Activity,
  Check,
  ExternalLink,
  FileCheck2,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { RepoHealthSkeleton } from "./Skeletons";
import { GoodFirstIssuesPayload, RepoHealthPayload } from "@/lib/types";
import { useCooldown } from "@/lib/use-cooldown";

interface RepoToolsTabProps {
  initialRepo: string;
  repoHealth: RepoHealthPayload | null;
  repoLoading: boolean;
  repoError: string | null;
  onFetchRepo: (repo: string) => void;
  isAuthenticated?: boolean;
  onOpenAuth?: () => void;
}

const LANGUAGES = [
  "all",
  "TypeScript",
  "JavaScript",
  "Python",
  "Go",
  "Rust",
  "Java",
  "C++",
  "C",
  "Ruby",
  "PHP",
];

export function RepoToolsTab({
  initialRepo,
  repoHealth,
  repoLoading,
  repoError,
  onFetchRepo,
  isAuthenticated = false,
  onOpenAuth,
}: RepoToolsTabProps) {
  const [repoInput, setRepoInput] = useState(initialRepo || "vercel/next.js");

  // Good first issues finder state
  const [gfiLang, setGfiLang] = useState("TypeScript");
  const [gfiQuery, setGfiQuery] = useState("");
  const [gfiRepo, setGfiRepo] = useState("");
  const [gfiSort, setGfiSort] = useState<"updated" | "created" | "comments">("updated");
  const [gfiData, setGfiData] = useState<GoodFirstIssuesPayload | null>(null);
  const [gfiPage, setGfiPage] = useState(1);
  const [gfiLoadingMore, setGfiLoadingMore] = useState(false);
  const [gfiLoading, setGfiLoading] = useState(false);
  const [gfiError, setGfiError] = useState<string | null>(null);
  const repoCooldown = useCooldown(3000);
  const gfiCooldown = useCooldown(3000);

  async function handleRepoSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!repoInput.trim()) return;
    repoCooldown.trigger(() => onFetchRepo(repoInput.trim()));
  }

  async function fetchIssuesPage(targetPage: number, append: boolean) {
    const params = new URLSearchParams();
    if (gfiLang && gfiLang !== "all") params.set("language", gfiLang);
    if (gfiQuery.trim()) params.set("q", gfiQuery.trim());
    if (gfiRepo.trim()) params.set("repo", gfiRepo.trim());
    params.set("sort", gfiSort);
    params.set("page", String(targetPage));

    const res = await fetch(`/api/github/good-first-issues?${params.toString()}`);
    const json = (await res.json()) as GoodFirstIssuesPayload & { error?: string };
    if (!res.ok) {
      setGfiError(json.error || "Failed to load good first issues.");
      return;
    }
    setGfiPage(targetPage);
    setGfiData((prev) => {
      if (!append || !prev) return json;
      const seen = new Set(prev.items.map((it) => it.id));
      const merged = [...prev.items, ...json.items.filter((it) => !seen.has(it.id))];
      return { ...json, items: merged };
    });
  }

  async function handleSearchGFI(e: React.FormEvent) {
    e.preventDefault();
    if (!gfiCooldown.trigger()) return;
    setGfiLoading(true);
    setGfiError(null);
    try {
      await fetchIssuesPage(1, false);
    } catch {
      setGfiError("Network error while searching issues.");
    } finally {
      setGfiLoading(false);
    }
  }

  async function handleLoadMoreGFI() {
    if (gfiLoadingMore || !gfiData) return;
    setGfiLoadingMore(true);
    setGfiError(null);
    try {
      await fetchIssuesPage(gfiPage + 1, true);
    } catch {
      setGfiError("Network error while loading more issues.");
    } finally {
      setGfiLoadingMore(false);
    }
  }

  const visibleGfiItems = gfiData
    ? isAuthenticated
      ? gfiData.items
      : gfiData.items.slice(0, 6)
    : [];
  const hasMoreGfi = gfiData
    ? isAuthenticated
      ? gfiData.items.length < gfiData.totalCount && gfiPage < 20
      : gfiData.totalCount > 6
    : false;

  return (
    <div className="space-y-6">
      {/* Repo Health + Maintainer Mood Meter + CLA Checker */}
      <section className="space-y-4">
        <div className="card p-4 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-mono text-sm font-bold text-[#111111] flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-green-600" />
                Maintainer Mood Meter, Repo Health &amp; CLA Check
              </h2>
              <p className="text-xs text-neutral-500 mt-0.5">
                Enter any GitHub repo to inspect last 30d merges, median response time, community standards, bus factor, release cadence, and CLA/DCO requirements.
              </p>
            </div>
          </div>

          <form onSubmit={handleRepoSubmit} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={repoInput}
              onChange={(e) => setRepoInput(e.target.value)}
              placeholder="owner/repo (e.g. facebook/react or vercel/next.js)"
              className="flex-1 px-3 py-2 text-xs font-mono border border-neutral-300 rounded focus:outline-none focus:border-green-600"
            />
            <button
              type="submit"
              disabled={repoLoading || repoCooldown.coolingDown}
              className="px-4 py-2 bg-green-600 text-white rounded font-mono text-xs font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5"
            >
              {!repoLoading && <Search className="w-3.5 h-3.5" />}
              {repoLoading
                ? "Analyzing..."
                : repoCooldown.coolingDown
                ? `Wait ${repoCooldown.secondsLeft}s`
                : "Analyze Repo"}
            </button>
          </form>

          {repoError && (
            <div className="border border-red-200 bg-red-50 text-red-700 text-xs rounded p-3">
              {repoError}
            </div>
          )}
        </div>

        {repoLoading && <RepoHealthSkeleton />}

        {!repoLoading && repoHealth && (
          <div className="space-y-4">
            {/* Repo header + Mood meter */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <div className="card p-4 lg:col-span-2 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <a
                      href={repoHealth.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-base font-bold text-[#111111] hover:text-green-600 inline-flex items-center gap-1.5"
                    >
                      {repoHealth.repoFullName}
                      <ExternalLink className="w-3.5 h-3.5 text-neutral-400" />
                    </a>
                    <p className="text-xs text-neutral-600 mt-1">
                      {repoHealth.description || "No description provided."}
                    </p>
                  </div>
                  <div className="border border-green-600 rounded px-3 py-1.5 text-center">
                    <div className="text-[10px] font-mono text-neutral-500">HEALTH</div>
                    <div className="font-mono text-lg font-bold text-green-700">
                      {repoHealth.healthScore}/100
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs pt-2 border-t border-neutral-100">
                  <MiniMetric label="Stars" value={repoHealth.stars.toLocaleString()} />
                  <MiniMetric label="Forks" value={repoHealth.forks.toLocaleString()} />
                  <MiniMetric label="Open Issues" value={repoHealth.openIssues.toLocaleString()} />
                  <MiniMetric label="License" value={repoHealth.license || "None"} />
                </div>

                {/* Release cadence & code freq */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-100 text-xs">
                  <div>
                    <span className="text-neutral-500 block text-[11px]">Release Cadence</span>
                    <span className="font-mono text-[#111111] font-semibold">
                      {repoHealth.releaseCadence.avgDaysBetweenReleases !== null
                        ? `~${repoHealth.releaseCadence.avgDaysBetweenReleases}d between releases`
                        : "No regular releases"}
                    </span>
                    {repoHealth.releaseCadence.latestRelease && (
                      <a
                        href={repoHealth.releaseCadence.latestRelease.htmlUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-[11px] font-mono text-green-700 hover:underline mt-0.5"
                      >
                        Latest: {repoHealth.releaseCadence.latestRelease.tagName}
                      </a>
                    )}
                  </div>
                  <div>
                    <span className="text-neutral-500 block text-[11px]">
                      Code Velocity (last {repoHealth.codeFrequencyRecent.weeksSampled || 0} wks)
                    </span>
                    <span className="font-mono font-semibold">
                      <span className="text-green-700">
                        +{repoHealth.codeFrequencyRecent.additions.toLocaleString()}
                      </span>{" "}
                      <span className="text-red-600">
                        -{repoHealth.codeFrequencyRecent.deletions.toLocaleString()}
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Maintainer Mood Meter card */}
              <div className="card p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-xs font-bold uppercase text-[#111111]">
                    Maintainer Mood Meter
                  </h3>
                  <span className="font-mono text-[11px] font-bold text-green-700">
                    {repoHealth.moodMeter.label}
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-neutral-500">Responsiveness Score</span>
                    <span className="font-mono font-bold text-[#111111]">
                      {repoHealth.moodMeter.score}/100
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-neutral-100 border border-neutral-200 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-green-600"
                      style={{ width: `${repoHealth.moodMeter.score}%` }}
                    />
                  </div>
                </div>

                <div className="space-y-1.5 text-xs pt-1 border-t border-neutral-100">
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Merged (last 30d)</span>
                    <span className="font-mono font-semibold text-[#111111]">
                      {repoHealth.moodMeter.mergedLast30Days} PRs
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">30d Merge Rate</span>
                    <span className="font-mono font-semibold text-green-700">
                      {repoHealth.moodMeter.mergeRateLast30Days}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Median Response</span>
                    <span className="font-mono font-semibold text-[#111111]">
                      {repoHealth.moodMeter.medianResponseHours !== null
                        ? `${repoHealth.moodMeter.medianResponseHours}h`
                        : "N/A"}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-neutral-500">Avg Time to Merge</span>
                    <span className="font-mono font-semibold text-[#111111]">
                      {repoHealth.moodMeter.avgMergeHours !== null
                        ? `${repoHealth.moodMeter.avgMergeHours}h`
                        : "N/A"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Community standards + CLA Check + Bus Factor */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="card p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-xs font-bold uppercase text-[#111111]">
                    Community Standards
                  </h3>
                  <span className="font-mono text-xs font-bold text-green-700">
                    {repoHealth.communityStandards.scorePercent}%
                  </span>
                </div>
                <div className="space-y-1.5 text-xs">
                  <CheckRow label="README" ok={repoHealth.communityStandards.hasReadme} />
                  <CheckRow label="LICENSE" ok={repoHealth.communityStandards.hasLicense} />
                  <CheckRow label="CONTRIBUTING.md" ok={repoHealth.communityStandards.hasContributing} />
                  <CheckRow label="Code of Conduct" ok={repoHealth.communityStandards.hasCodeOfConduct} />
                  <CheckRow label="Issue Templates" ok={repoHealth.communityStandards.hasIssueTemplates} />
                  <CheckRow label="PR Template" ok={repoHealth.communityStandards.hasPrTemplate} />
                  <CheckRow label="SECURITY.md" ok={repoHealth.communityStandards.hasSecurityPolicy} />
                </div>
              </div>

              <div className="card p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-xs font-bold uppercase text-[#111111] flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-green-600" />
                    CLA / DCO Check
                  </h3>
                  <span
                    className={`font-mono text-[10px] px-1.5 py-0.5 rounded border ${
                      repoHealth.claInfo.detected
                        ? "border-green-600 text-green-700"
                        : "border-neutral-300 text-neutral-600"
                    }`}
                  >
                    {repoHealth.claInfo.type}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {repoHealth.claInfo.note}
                </p>
                {repoHealth.claInfo.signals.length > 0 && (
                  <ul className="space-y-1 text-[11px] font-mono text-[#111111] border-t border-neutral-100 pt-2">
                    {repoHealth.claInfo.signals.map((sig, i) => (
                      <li key={i}>• {sig}</li>
                    ))}
                  </ul>
                )}
                {repoHealth.claInfo.recentBotHints.length > 0 && (
                  <div className="text-[11px] font-mono text-neutral-500 pt-1">
                    Recent hints: {repoHealth.claInfo.recentBotHints.join(", ")}
                  </div>
                )}
              </div>

              <div className="card p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-xs font-bold uppercase text-[#111111]">
                    Top Contributors &amp; Bus Factor
                  </h3>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded border border-neutral-300 text-[#111111]">
                    Risk: {repoHealth.contributorStats.busFactorRisk}
                  </span>
                </div>
                <div className="space-y-2">
                  {repoHealth.contributorStats.topContributors.map((c) => (
                    <a
                      key={c.login}
                      href={c.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="flex items-center justify-between text-xs hover:text-green-600"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={c.avatarUrl}
                          alt={c.login}
                          className="w-5 h-5 rounded-full border border-neutral-200"
                        />
                        <span className="font-mono truncate">{c.login}</span>
                      </span>
                      <span className="font-mono text-[11px] text-neutral-500">
                        {c.contributions.toLocaleString()}
                      </span>
                    </a>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Good First Issue Finder */}
      <section className="card p-4 space-y-4">
        <div>
          <h2 className="font-mono text-sm font-bold text-[#111111] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-green-600" />
            Good First Issue Finder (unassigned &amp; open)
          </h2>
          <p className="text-xs text-neutral-500 mt-0.5">
            Find live beginner-friendly issues straight from GitHub Search API.
          </p>
        </div>

        <form onSubmit={handleSearchGFI} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <select
            value={gfiLang}
            onChange={(e) => setGfiLang(e.target.value)}
            className="px-2.5 py-2 text-xs font-mono border border-neutral-300 rounded bg-white focus:outline-none focus:border-green-600"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l === "all" ? "Any language" : l}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={gfiQuery}
            onChange={(e) => setGfiQuery(e.target.value)}
            placeholder="keyword (e.g. docs, cli, bug)"
            className="px-2.5 py-2 text-xs font-mono border border-neutral-300 rounded focus:outline-none focus:border-green-600"
          />
          <input
            type="text"
            value={gfiRepo}
            onChange={(e) => setGfiRepo(e.target.value)}
            placeholder="optional owner/repo"
            className="px-2.5 py-2 text-xs font-mono border border-neutral-300 rounded focus:outline-none focus:border-green-600"
          />
          <select
            value={gfiSort}
            onChange={(e) => setGfiSort(e.target.value as "updated" | "created" | "comments")}
            className="px-2.5 py-2 text-xs font-mono border border-neutral-300 rounded bg-white focus:outline-none focus:border-green-600"
          >
            <option value="updated">Sort: Recently updated</option>
            <option value="created">Sort: Newest</option>
            <option value="comments">Sort: Most discussed</option>
          </select>
          <button
            type="submit"
            disabled={gfiLoading || gfiCooldown.coolingDown}
            className="px-4 py-2 bg-[#111111] text-white rounded font-mono text-xs font-semibold hover:bg-neutral-800 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-1.5"
          >
            {!gfiLoading && <Search className="w-3.5 h-3.5" />}
            {gfiLoading
              ? "Searching..."
              : gfiCooldown.coolingDown
              ? `Wait ${gfiCooldown.secondsLeft}s`
              : "Find Issues"}
          </button>
        </form>

        {gfiError && (
          <div className="border border-red-200 bg-red-50 text-red-700 text-xs rounded p-3">
            {gfiError}
          </div>
        )}

        {gfiData && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
              <span>
                Found <strong className="font-mono text-[#111111]">{gfiData.totalCount.toLocaleString()}</strong> matching open issues
              </span>
              <span className="font-mono truncate max-w-full">{gfiData.queryUsed}</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {visibleGfiItems.map((item) => (
                <div key={item.id} className="card-hover p-3.5 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setRepoInput(item.repoFullName);
                        onFetchRepo(item.repoFullName);
                      }}
                      className="font-mono text-[11px] font-semibold text-neutral-600 hover:text-green-600 truncate cursor-pointer"
                    >
                      {item.repoFullName}#{item.number}
                    </button>
                    {item.repoStars !== null && (
                      <span className="font-mono text-[11px] font-bold text-green-700 shrink-0">
                        ★ {item.repoStars.toLocaleString()}
                      </span>
                    )}
                  </div>
                  <a
                    href={item.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="block text-xs font-medium text-[#111111] hover:text-green-700 leading-snug"
                  >
                    {item.title}
                  </a>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.labels.slice(0, 4).map((l) => (
                      <span
                        key={l}
                        className="text-[10px] font-mono px-1.5 py-0.5 border border-neutral-200 rounded text-neutral-600"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 pt-1 border-t border-neutral-100">
                    <span>{item.language || "—"}</span>
                    <span>
                      {item.comments} comments · {item.ageDays}d old
                    </span>
                  </div>
                </div>
              ))}

              {gfiLoadingMore &&
                [0, 1, 2, 3].map((i) => (
                  <div key={`gfi-sk-${i}`} className="card p-3.5 space-y-2.5" aria-hidden="true">
                    <div className="flex justify-between gap-2">
                      <div className="skeleton h-3.5 w-44" />
                      <div className="skeleton h-3.5 w-12" />
                    </div>
                    <div className="skeleton h-4 w-4/5" />
                    <div className="flex gap-1.5">
                      <div className="skeleton h-5 w-16" />
                      <div className="skeleton h-5 w-20" />
                    </div>
                    <div className="skeleton h-3 w-36" />
                  </div>
                ))}
            </div>

            {hasMoreGfi && (
              <div className="flex justify-center pt-2">
                {isAuthenticated ? (
                  <button
                    type="button"
                    onClick={handleLoadMoreGFI}
                    disabled={gfiLoadingMore}
                    className="px-5 py-2 rounded-full border border-neutral-300 bg-white text-xs text-black hover:border-black transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {gfiLoadingMore ? "Loading more issues..." : "Load more issues"}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenAuth}
                    className="px-5 py-2 rounded-full bg-black text-white text-xs hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    Sign in to see more issues
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

function MiniMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="border border-neutral-200 rounded px-2.5 py-2">
      <div className="text-[10px] text-neutral-500">{label}</div>
      <div className="font-mono text-xs font-bold text-[#111111] truncate">{value}</div>
    </div>
  );
}

function CheckRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-neutral-700">{label}</span>
      {ok ? (
        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-green-700">
          <Check className="w-3.5 h-3.5" /> Yes
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-neutral-400">
          <X className="w-3.5 h-3.5" /> Missing
        </span>
      )}
    </div>
  );
}
