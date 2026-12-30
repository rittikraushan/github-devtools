"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeftRight, ArrowUpRight, Trophy } from "lucide-react";
import { PageShell } from "@/components/PageShell";
import { AnimatedNumber } from "@/components/AnimatedNumber";
import { HeatmapGraph } from "@/components/HeatmapGraph";
import { RefreshButton } from "@/components/RefreshButton";
import { extractGitHubUsername } from "@/lib/parse-github";
import { useCooldown } from "@/lib/use-cooldown";
import { useSessionInfo } from "@/lib/use-github-profile";
import { ProfilePayload } from "@/lib/types";

const SAMPLE_MATCHUPS: Array<[string, string]> = [
  ["torvalds", "gaearon"],
  ["sindresorhus", "tj"],
];

interface MetricRow {
  label: string;
  aVal: number;
  bVal: number;
  suffix?: string;
  lowerIsBetter?: boolean;
}

function CompareSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-label="Loading comparison">
      <div className="card p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div className="flex items-center gap-3">
          <div className="skeleton w-14 h-14 rounded-md" />
          <div className="space-y-2">
            <div className="skeleton h-5 w-32" />
            <div className="skeleton h-3.5 w-24" />
          </div>
        </div>
        <div className="space-y-2">
          <div className="skeleton h-6 w-20 mx-auto" />
          <div className="skeleton h-2.5 w-full rounded-full" />
        </div>
        <div className="flex items-center justify-end gap-3">
          <div className="space-y-2 items-end flex flex-col">
            <div className="skeleton h-5 w-32" />
            <div className="skeleton h-3.5 w-24" />
          </div>
          <div className="skeleton w-14 h-14 rounded-md" />
        </div>
      </div>

      {/* 2-column VS breakdown cards skeleton (10 metrics) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <div className="skeleton h-3.5 w-24" />
          <div className="skeleton h-3.5 w-36" />
          <div className="skeleton h-3.5 w-24" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
            <div key={i} className="card p-4 space-y-3 bg-white">
              <div className="flex items-center justify-between gap-2">
                <div className="skeleton h-3.5 w-28" />
                <div className="skeleton h-5 w-24 rounded-full" />
              </div>
              <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                <div className="skeleton h-14 w-full rounded-md" />
                <div className="skeleton h-3 w-4" />
                <div className="skeleton h-14 w-full rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Languages side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="card p-4 space-y-3">
            <div className="skeleton h-4 w-40" />
            <div className="skeleton h-3 w-full rounded-full" />
            <div className="grid grid-cols-2 gap-2">
              {[0, 1, 2, 3].map((j) => (
                <div key={j} className="skeleton h-6 w-full rounded" />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Heatmaps side-by-side */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div key={i} className="card p-4 space-y-3">
            <div className="skeleton h-4 w-44" />
            <div className="skeleton h-28 w-full rounded" />
          </div>
        ))}
      </div>
    </div>
  );
}

function CompareContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const urlA = searchParams.get("a")?.trim() || "";
  const urlB = searchParams.get("b")?.trim() || "";

  const { session, reloadSession } = useSessionInfo();
  const { coolingDown, trigger } = useCooldown(2500);

  const [inputA, setInputA] = useState(urlA);
  const [inputB, setInputB] = useState(urlB);
  const [dataA, setDataA] = useState<ProfilePayload | null>(null);
  const [dataB, setDataB] = useState<ProfilePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadBoth = useCallback(async (userA: string, userB: string, refresh = false) => {
    const cleanA = extractGitHubUsername(userA);
    const cleanB = extractGitHubUsername(userB);
    if (!cleanA || !cleanB) return;

    setLoading(true);
    setError(null);
    try {
      const qs = refresh ? "&refresh=1" : "";
      const [resA, resB] = await Promise.all([
        fetch(`/api/github/profile?username=${encodeURIComponent(cleanA)}${qs}`, {
          cache: "no-store",
        }),
        fetch(`/api/github/profile?username=${encodeURIComponent(cleanB)}${qs}`, {
          cache: "no-store",
        }),
      ]);

      const [jsonA, jsonB] = await Promise.all([
        resA.json() as Promise<ProfilePayload & { error?: string }>,
        resB.json() as Promise<ProfilePayload & { error?: string }>,
      ]);

      if (!resA.ok) {
        setError(`@${cleanA}: ${jsonA.error || "Could not load profile."}`);
        setDataA(null);
        setDataB(null);
        return;
      }
      if (!resB.ok) {
        setError(`@${cleanB}: ${jsonB.error || "Could not load profile."}`);
        setDataA(null);
        setDataB(null);
        return;
      }

      setDataA(jsonA);
      setDataB(jsonB);
    } catch {
      setError("Network error while fetching GitHub profiles.");
      setDataA(null);
      setDataB(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setInputA(urlA);
    setInputB(urlB);
    if (urlA && urlB) {
      loadBoth(urlA, urlB);
    } else {
      setDataA(null);
      setDataB(null);
      setError(null);
    }
  }, [urlA, urlB, loadBoth]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanA = extractGitHubUsername(inputA);
    const cleanB = extractGitHubUsername(inputB);
    if (!cleanA || !cleanB) {
      setError("Please enter both GitHub usernames or profile links.");
      return;
    }
    if (cleanA.toLowerCase() === cleanB.toLowerCase()) {
      setError("Please enter two different GitHub usernames to compare.");
      return;
    }
    trigger(() => {
      router.push(`/compare?a=${encodeURIComponent(cleanA)}&b=${encodeURIComponent(cleanB)}`);
    });
  }

  function handleSwap() {
    const prevA = inputA;
    const prevB = inputB;
    setInputA(prevB);
    setInputB(prevA);
    if (urlA && urlB) {
      router.push(`/compare?a=${encodeURIComponent(urlB)}&b=${encodeURIComponent(urlA)}`);
    }
  }

  // Build head-to-head metric rows
  const metrics: MetricRow[] =
    dataA && dataB
      ? [
          { label: "Rank Score", aVal: dataA.stats.rank.score, bVal: dataB.stats.rank.score, suffix: "/100" },
          { label: "Own Repo Stars", aVal: dataA.stats.totalStars, bVal: dataB.stats.totalStars },
          { label: "Combined Stars", aVal: dataA.stats.combinedStarsWithContribs, bVal: dataB.stats.combinedStarsWithContribs },
          { label: "Commits", aVal: dataA.stats.totalCommits, bVal: dataB.stats.totalCommits },
          { label: "Merged PRs", aVal: dataA.stats.mergedPRs, bVal: dataB.stats.mergedPRs },
          { label: "Merge Rate", aVal: dataA.stats.mergeRate, bVal: dataB.stats.mergeRate, suffix: "%" },
          { label: "Current Streak", aVal: dataA.streak.current, bVal: dataB.streak.current, suffix: "d" },
          { label: "Longest Streak", aVal: dataA.streak.longest, bVal: dataB.streak.longest, suffix: "d" },
          { label: "Followers", aVal: dataA.stats.followers, bVal: dataB.stats.followers },
          { label: "Public Repos", aVal: dataA.user.publicRepos, bVal: dataB.user.publicRepos },
        ]
      : [];

  let winsA = 0;
  let winsB = 0;
  for (const m of metrics) {
    if (m.aVal === m.bVal) continue;
    const aWins = m.lowerIsBetter ? m.aVal < m.bVal : m.aVal > m.bVal;
    if (aWins) winsA += 1;
    else winsB += 1;
  }

  const overallWinner =
    dataA && dataB
      ? winsA > winsB
        ? dataA.user.login
        : winsB > winsA
        ? dataB.user.login
        : "Tie"
      : null;

  return (
    <PageShell
      session={session}
      onSessionChanged={reloadSession}
      rateLimit={dataB?.rateLimit || dataA?.rateLimit}
    >
      <div className="space-y-6">
        {/* Header */}
        <div className="border-b border-neutral-200 pb-4 space-y-1">
          <h1 className="text-3xl text-black tracking-tight">Compare Users</h1>
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-neutral-600 min-w-0 flex-1 leading-relaxed">
              Head-to-head live GitHub comparison across stars, commits, merged PRs, streaks, languages, and activity heatmaps.
            </p>
            {urlA && urlB && (
              <RefreshButton
                onRefresh={() => loadBoth(urlA, urlB, true)}
                refreshing={loading}
              />
            )}
          </div>
        </div>

        {/* Comparison input form */}
        <div className="card p-4 sm:p-5 space-y-3">
          <form onSubmit={handleSubmit} className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
            <input
              type="text"
              value={inputA}
              onChange={(e) => setInputA(e.target.value)}
              placeholder="First username or github.com/..."
              className="flex-1 px-3.5 py-2.5 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-green-600 bg-white"
            />

            <button
              type="button"
              onClick={handleSwap}
              title="Swap users"
              aria-label="Swap users"
              className="self-center inline-flex items-center justify-center w-9 h-9 rounded-full border border-neutral-200 bg-neutral-50 text-neutral-600 hover:border-black hover:text-black transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeftRight className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={inputB}
              onChange={(e) => setInputB(e.target.value)}
              placeholder="Second username or github.com/..."
              className="flex-1 px-3.5 py-2.5 text-sm border border-neutral-300 rounded-md focus:outline-none focus:border-black bg-white"
            />

            <button
              type="submit"
              disabled={loading || coolingDown}
              className="px-6 py-2.5 rounded-md bg-green-600 text-white text-sm hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shrink-0 transition-colors"
            >
              {loading ? "Comparing..." : "Compare"}
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 text-xs text-neutral-500">
            <span>Try matchup:</span>
            {SAMPLE_MATCHUPS.map(([a, b]) => (
              <button
                key={`${a}-${b}`}
                type="button"
                onClick={() =>
                  router.push(`/compare?a=${encodeURIComponent(a)}&b=${encodeURIComponent(b)}`)
                }
                className="px-2.5 py-1 rounded-full border border-neutral-200 hover:border-black hover:text-black cursor-pointer transition-colors"
              >
                @{a} vs @{b}
              </button>
            ))}
          </div>
        </div>

        {/* Error banner */}
        {error && (
          <div className="card border-red-300 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Loading skeleton */}
        {loading && <CompareSkeleton />}

        {/* Results */}
        {!loading && dataA && dataB && (
          <div className="space-y-6">
            {/* Scoreboard Banner */}
            <div className="card p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
              {/* User A */}
              <div className="flex items-center gap-3.5 min-w-0">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={dataA.user.avatarUrl}
                  alt={dataA.user.login}
                  className={`w-14 h-14 rounded-md border shrink-0 ${
                    winsA > winsB ? "border-green-600" : "border-neutral-200"
                  }`}
                />
                <div className="min-w-0 space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/overview?user=${encodeURIComponent(dataA.user.login)}`}
                      className="text-base font-semibold text-black hover:text-green-700 truncate inline-flex items-center gap-1"
                    >
                      @{dataA.user.login}
                      <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    </Link>
                  </div>
                  <div className="text-xs text-neutral-500">
                    Rank <span className="text-green-700 font-semibold">{dataA.stats.rank.grade}</span> ({dataA.stats.rank.score}/100)
                  </div>
                  <div className="text-xs text-green-700 font-semibold">
                    {winsA} {winsA === 1 ? "category won" : "categories won"}
                  </div>
                </div>
              </div>

              {/* Center score bar */}
              <div className="text-center space-y-2.5">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border border-neutral-200 bg-neutral-50 text-xs text-black">
                  <Trophy className="w-3.5 h-3.5 text-green-600" />
                  <span>
                    {overallWinner === "Tie" ? "It's a tie!" : `Leader: @${overallWinner}`}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-sm font-bold">
                  <span className="text-green-600 w-7 text-right">
                    <AnimatedNumber value={winsA} durationMs={900} />
                  </span>
                  <div className="flex-1 h-2.5 rounded-full overflow-hidden flex bg-neutral-100 border border-neutral-200">
                    <div
                      className="h-full bg-green-600 transition-all duration-500"
                      style={{
                        width: `${(winsA / Math.max(1, winsA + winsB)) * 100}%`,
                      }}
                    />
                    <div
                      className="h-full bg-black transition-all duration-500"
                      style={{
                        width: `${(winsB / Math.max(1, winsA + winsB)) * 100}%`,
                      }}
                    />
                  </div>
                  <span className="text-black w-7 text-left">
                    <AnimatedNumber value={winsB} durationMs={900} />
                  </span>
                </div>
              </div>

              {/* User B */}
              <div className="flex items-center md:justify-end gap-3.5 min-w-0">
                <div className="min-w-0 space-y-0.5 md:text-right order-2 md:order-1">
                  <div className="flex items-center md:justify-end gap-2">
                    <Link
                      href={`/overview?user=${encodeURIComponent(dataB.user.login)}`}
                      className="text-base font-semibold text-black hover:text-green-700 truncate inline-flex items-center gap-1"
                    >
                      @{dataB.user.login}
                      <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                    </Link>
                  </div>
                  <div className="text-xs text-neutral-500">
                    Rank <span className="text-black font-semibold">{dataB.stats.rank.grade}</span> ({dataB.stats.rank.score}/100)
                  </div>
                  <div className="text-xs text-black font-semibold">
                    {winsB} {winsB === 1 ? "category won" : "categories won"}
                  </div>
                </div>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={dataB.user.avatarUrl}
                  alt={dataB.user.login}
                  className={`w-14 h-14 rounded-md border shrink-0 order-1 md:order-2 ${
                    winsB > winsA ? "border-black" : "border-neutral-200"
                  }`}
                />
              </div>
            </div>

            {/* Head-to-head stat cards grid */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs">
                <span className="inline-flex items-center gap-1.5 text-green-700 font-semibold">
                  <span className="w-2.5 h-2.5 rounded-full bg-green-600" />@{dataA.user.login}
                </span>
                <span className="uppercase tracking-wider text-neutral-500 font-semibold">
                  Head-to-Head Breakdown
                </span>
                <span className="inline-flex items-center gap-1.5 text-black font-semibold">
                  @{dataB.user.login}
                  <span className="w-2.5 h-2.5 rounded-full bg-black" />
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {metrics.map((m) => {
                  const maxVal = Math.max(1, m.aVal, m.bVal);
                  const aFill = (m.aVal / maxVal) * 100;
                  const bFill = (m.bVal / maxVal) * 100;
                  const aWins = m.aVal > m.bVal;
                  const bWins = m.bVal > m.aVal;
                  const diff = Math.abs(m.aVal - m.bVal);

                  return (
                    <div key={m.label} className="card p-4 space-y-3 bg-white">
                      {/* Label + delta pill */}
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-neutral-700 uppercase tracking-wide">
                          {m.label}
                        </span>
                        <span
                          className={`text-[10px] px-2 py-0.5 rounded-full border whitespace-nowrap ${
                            aWins
                              ? "border-green-200 bg-green-50 text-green-700"
                              : bWins
                              ? "border-neutral-300 bg-neutral-100 text-black"
                              : "border-neutral-200 bg-white text-neutral-500"
                          }`}
                        >
                          {aWins
                            ? `@${dataA.user.login} +${diff.toLocaleString()}${m.suffix || ""}`
                            : bWins
                            ? `@${dataB.user.login} +${diff.toLocaleString()}${m.suffix || ""}`
                            : "Tied"}
                        </span>
                      </div>

                      {/* Two value tiles */}
                      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                        <div
                          className={`rounded-md px-3 py-2 border text-left ${
                            aWins
                              ? "border-green-300 bg-green-50/50 text-green-700"
                              : "border-neutral-100 bg-neutral-50 text-neutral-500"
                          }`}
                        >
                          <div className="text-lg sm:text-xl font-bold tabular-nums leading-tight">
                            <AnimatedNumber value={m.aVal} suffix={m.suffix} durationMs={1100} />
                          </div>
                          <div className="mt-1.5 w-full h-1.5 rounded-full bg-white/80 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-green-600 transition-all duration-500"
                              style={{ width: `${aFill}%` }}
                            />
                          </div>
                        </div>

                        <span className="text-[10px] uppercase text-neutral-300 font-semibold">
                          vs
                        </span>

                        <div
                          className={`rounded-md px-3 py-2 border text-right ${
                            bWins
                              ? "border-black bg-neutral-900 text-white"
                              : "border-neutral-100 bg-neutral-50 text-neutral-500"
                          }`}
                        >
                          <div className="text-lg sm:text-xl font-bold tabular-nums leading-tight">
                            <AnimatedNumber value={m.bVal} suffix={m.suffix} durationMs={1100} />
                          </div>
                          <div className="mt-1.5 w-full h-1.5 rounded-full bg-white/20 overflow-hidden flex justify-end">
                            <div
                              className={`h-full rounded-full transition-all duration-500 ${
                                bWins ? "bg-white" : "bg-black/40"
                              }`}
                              style={{ width: `${bFill}%` }}
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Languages side-by-side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {[dataA, dataB].map((p) => (
                <div key={p.user.login} className="card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase text-black">
                      @{p.user.login} · Top Languages
                    </h3>
                    <span className="text-[11px] text-neutral-500">
                      {p.languages.length} langs
                    </span>
                  </div>
                  {p.languages.length === 0 ? (
                    <p className="text-xs text-neutral-500">No language data available.</p>
                  ) : (
                    <>
                      <div className="w-full h-3 rounded-full overflow-hidden flex gap-[2px] border border-neutral-200 bg-white p-[1px]">
                        {p.languages.map((lang) => (
                          <div
                            key={lang.name}
                            title={`${lang.name}: ${lang.percentage}%`}
                            className="h-full first:rounded-l-full last:rounded-r-full"
                            style={{ width: `${lang.percentage}%`, backgroundColor: lang.color }}
                          />
                        ))}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {p.languages.slice(0, 6).map((lang) => (
                          <span
                            key={lang.name}
                            className="inline-flex items-center gap-1.5 text-[11px] px-2 py-1 border border-neutral-200 rounded"
                          >
                            <span
                              className="w-2 h-2 rounded-full"
                              style={{ backgroundColor: lang.color }}
                            />
                            <span className="text-black">{lang.name}</span>
                            <span className="text-neutral-500">{lang.percentage}%</span>
                          </span>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>

            {/* Heatmaps stacked cleanly */}
            <div className="space-y-4">
              {[dataA, dataB].map((p) => (
                <div key={`hm-${p.user.login}`} className="card p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase text-black">
                      @{p.user.login} · Contribution Heatmap
                    </h3>
                    <span className="text-xs text-green-700 font-semibold">
                      {p.streak.totalContributions.toLocaleString()} total contributions
                    </span>
                  </div>
                  <HeatmapGraph days={p.heatmap} source={p.streak.source} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </PageShell>
  );
}

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white text-black px-4 sm:px-6 lg:px-12 py-12">
          <div className="border-b border-neutral-200 pb-4 space-y-1">
            <h1 className="text-3xl text-black tracking-tight">Compare Users</h1>
            <p className="text-sm text-neutral-600">
              Put two GitHub profiles side by side — live stats, rank, streaks, languages, and heatmaps.
            </p>
          </div>
        </div>
      }
    >
      <CompareContent />
    </Suspense>
  );
}
