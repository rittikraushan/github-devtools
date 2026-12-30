"use client";

import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  ExternalLink,
  XCircle,
} from "lucide-react";
import { OcticonGitMerge } from "./GitHubIcons";
import { PRHealthPayload } from "@/lib/types";
import { AnimatedNumber } from "./AnimatedNumber";
import { PRHealthSkeleton } from "./Skeletons";

interface PRHealthTabProps {
  username: string;
  data: PRHealthPayload | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
  onInspectRepo: (repoFullName: string) => void;
}

export function PRHealthTab({
  username,
  data,
  loading,
  error,
  onRefresh,
  onInspectRepo,
}: PRHealthTabProps) {
  if (loading) {
    return <PRHealthSkeleton />;
  }

  if (error) {
    return (
      <div className="card p-5 border-red-200 bg-red-50 text-xs text-red-700 space-y-2">
        <p className="font-mono font-bold">Could not load PR Health</p>
        <p>{error}</p>
        <button
          type="button"
          onClick={onRefresh}
          className="px-3 py-1.5 bg-white border border-red-300 rounded font-mono text-xs hover:border-red-500 cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="card p-8 text-center space-y-3">
        <p className="text-xs text-neutral-600">
          Load live open PR health, merge conflicts, CI status, and review wait times for{" "}
          <span className="font-mono font-semibold text-[#111111]">@{username}</span>.
        </p>
        <button
          type="button"
          onClick={onRefresh}
          className="px-4 py-2 bg-green-600 text-white rounded font-mono text-xs font-semibold hover:bg-green-700 cursor-pointer"
        >
          Run PR Health Check
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Summary KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card p-3.5">
          <div className="text-[11px] text-neutral-500">PR Health Score</div>
          <div className="font-mono text-2xl font-bold text-green-600">
            <AnimatedNumber value={data.overallScore} />
            <span className="text-xs text-neutral-400 font-normal">/100</span>
          </div>
        </div>
        <div className="card p-3.5">
          <div className="text-[11px] text-neutral-500">Open PRs</div>
          <div className="font-mono text-2xl font-bold text-[#111111]">
            <AnimatedNumber value={data.totalOpen} />
          </div>
        </div>
        <div className="card p-3.5">
          <div className="text-[11px] text-neutral-500">Conflicts</div>
          <div className="font-mono text-2xl font-bold text-[#111111]">
            <AnimatedNumber value={data.conflictCount} />
          </div>
        </div>
        <div className="card p-3.5">
          <div className="text-[11px] text-neutral-500">Failing CI</div>
          <div className="font-mono text-2xl font-bold text-[#111111]">
            <AnimatedNumber value={data.failingCICount} />
          </div>
        </div>
      </div>

      {data.warnings.length > 0 && (
        <div className="card p-3 text-[11px] text-neutral-600">
          {data.warnings.join(" ")}
        </div>
      )}

      {/* PR list */}
      {data.prs.length === 0 ? (
        <div className="card p-8 text-center text-xs text-neutral-500">
          Zero open pull requests found for @{username}. Clean inbox!
        </div>
      ) : (
        <div className="space-y-3">
          {data.prs.map((pr) => (
            <div key={pr.key} className="card p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onInspectRepo(pr.repoFullName)}
                      className="font-mono text-xs font-bold text-[#111111] hover:text-green-600 cursor-pointer"
                    >
                      {pr.repoFullName}#{pr.number}
                    </button>
                    <span className="font-mono text-[11px] text-neutral-500">
                      ★ {pr.repoStars.toLocaleString()}
                    </span>
                    {pr.draft && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 border border-neutral-300 rounded text-neutral-600">
                        DRAFT
                      </span>
                    )}
                  </div>
                  <a
                    href={pr.htmlUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-[#111111] hover:text-green-700"
                  >
                    {pr.title}
                    <ExternalLink className="w-3 h-3 text-neutral-400 shrink-0" />
                  </a>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <div className="text-[10px] font-mono text-neutral-500 uppercase">Score</div>
                    <div
                      className={`font-mono text-lg font-bold ${
                        pr.healthScore >= 75
                          ? "text-green-600"
                          : pr.healthScore >= 50
                          ? "text-[#111111]"
                          : "text-red-700"
                      }`}
                    >
                      {pr.healthScore}
                    </div>
                  </div>
                </div>
              </div>

              {/* Status badges grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div className="border border-neutral-200 rounded px-2.5 py-2 flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[10px] text-neutral-500">Review Wait</div>
                    <div className="font-mono text-[11px] font-semibold truncate text-[#111111]">
                      {pr.reviewsCount === 0
                        ? `${Math.floor(pr.daysOpen)}d (no review)`
                        : `${pr.reviewDecision.replace("_", " ")} (${pr.reviewsCount})`}
                    </div>
                  </div>
                </div>

                <div className="border border-neutral-200 rounded px-2.5 py-2 flex items-center gap-2">
                  <OcticonGitMerge
                    className={`w-3.5 h-3.5 shrink-0 ${
                      pr.hasConflict ? "text-red-600" : "text-green-600"
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-[10px] text-neutral-500">Conflicts</div>
                    <div className="font-mono text-[11px] font-semibold truncate text-[#111111]">
                      {pr.hasConflict
                        ? "Conflict found"
                        : pr.mergeable === true
                        ? "Clean merge"
                        : pr.mergeableState}
                    </div>
                  </div>
                </div>

                <div className="border border-neutral-200 rounded px-2.5 py-2 flex items-center gap-2">
                  {pr.ciStatus === "success" ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-green-600 shrink-0" />
                  ) : pr.ciStatus === "failure" ? (
                    <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="text-[10px] text-neutral-500">CI Status</div>
                    <div className="font-mono text-[11px] font-semibold truncate text-[#111111]">
                      {pr.ciSummary}
                    </div>
                  </div>
                </div>

                <div className="border border-neutral-200 rounded px-2.5 py-2">
                  <div className="text-[10px] text-neutral-500">Diff Size</div>
                  <div className="font-mono text-[11px] font-semibold text-[#111111]">
                    <span className="text-green-700">+{pr.additions}</span>{" "}
                    <span className="text-red-600">-{pr.deletions}</span>{" "}
                    <span className="text-neutral-500">({pr.changedFiles}f)</span>
                  </div>
                </div>
              </div>

              <div className="pt-1 text-[11px] text-neutral-600 border-t border-neutral-100">
                <span>{pr.healthReasons.join(" · ")}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
