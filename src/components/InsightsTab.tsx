"use client";

import { Clock, Code, ExternalLink, Package, Tag } from "lucide-react";
import { ProfilePayload } from "@/lib/types";
import { AnimatedNumber } from "./AnimatedNumber";

interface InsightsTabProps {
  data: ProfilePayload;
}

export function InsightsTab({ data }: InsightsTabProps) {
  const { extra } = data;
  const maxDayCount = Math.max(1, ...extra.commitTiming.byDayOfWeek.map((d) => d.count));
  const maxHourCount = Math.max(1, ...extra.commitTiming.byHourUtc.map((h) => h.count));

  return (
    <div className="space-y-5">
      {/* Extra KPI row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="card p-3.5">
          <div className="text-[11px] text-neutral-500">Total Forks (own repos)</div>
          <div className="font-mono text-xl font-bold text-[#111111]">
            <AnimatedNumber value={extra.totalForks} />
          </div>
        </div>
        <div className="card p-3.5">
          <div className="text-[11px] text-neutral-500">Avg Repo Age</div>
          <div className="font-mono text-xl font-bold text-[#111111]">
            <AnimatedNumber value={Math.round(extra.avgRepoAgeDays / 30)} suffix=" mo" />
          </div>
          <div className="text-[10px] text-neutral-500 font-mono">
            {extra.avgRepoAgeDays} days
          </div>
        </div>
        <div className="card p-3.5">
          <div className="text-[11px] text-neutral-500">External Repos Merged</div>
          <div className="font-mono text-xl font-bold text-green-700">
            <AnimatedNumber value={extra.externalReposContributed} />
          </div>
          <div className="text-[10px] text-neutral-500 font-mono">
            ★ {extra.combinedExternalStars.toLocaleString()} stars
          </div>
        </div>
        <div className="card p-3.5">
          <div className="text-[11px] text-neutral-500">Net Lines (recent PRs)</div>
          <div className="font-mono text-xl font-bold text-[#111111]">
            <AnimatedNumber
              value={extra.codeVelocity.netLinesRecent}
              prefix={extra.codeVelocity.netLinesRecent >= 0 ? "+" : ""}
            />
          </div>
          <div className="text-[10px] font-mono">
            <span className="text-green-700">
              +{extra.codeVelocity.totalAdditionsRecent.toLocaleString()}
            </span>{" "}
            <span className="text-red-600">
              -{extra.codeVelocity.totalDeletionsRecent.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* Commit timing breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase text-[#111111] flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-green-600" />
              Activity by Day of Week (UTC)
            </h3>
            <span className="font-mono text-[11px] text-green-700">
              Peak: {extra.commitTiming.peakDay}
            </span>
          </div>
          <div className="space-y-2">
            {extra.commitTiming.byDayOfWeek.map((d) => (
              <div key={d.day} className="flex items-center gap-2.5 text-xs">
                <span className="w-8 font-mono text-neutral-600">{d.day}</span>
                <div className="flex-1 h-3 bg-neutral-100 border border-neutral-200 rounded-sm overflow-hidden">
                  <div
                    className="h-full bg-green-600"
                    style={{ width: `${Math.round((d.count / maxDayCount) * 100)}%` }}
                  />
                </div>
                <span className="w-8 text-right font-mono text-[11px] text-[#111111]">
                  {d.count}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase text-[#111111] flex items-center gap-1.5">
              <Code className="w-3.5 h-3.5 text-green-600" />
              Activity by Hour (UTC)
            </h3>
            <span className="font-mono text-[11px] text-green-700">
              Peak: {String(extra.commitTiming.peakHourUtc).padStart(2, "0")}:00 UTC
            </span>
          </div>
          <div className="flex items-end gap-[3px] h-36 pt-2">
            {extra.commitTiming.byHourUtc.map((h) => {
              const pct = Math.max(4, Math.round((h.count / maxHourCount) * 100));
              return (
                <div
                  key={h.hour}
                  className="flex-1 flex flex-col items-center justify-end h-full"
                  title={`${String(h.hour).padStart(2, "0")}:00 UTC — ${h.count} events`}
                >
                  <div
                    className={`w-full rounded-t-[2px] ${
                      h.hour === extra.commitTiming.peakHourUtc ? "bg-green-700" : "bg-green-600/80"
                    }`}
                    style={{ height: `${h.count === 0 ? 3 : pct}%`, opacity: h.count === 0 ? 0.25 : 1 }}
                  />
                </div>
              );
            })}
          </div>
          <div className="flex justify-between text-[10px] font-mono text-neutral-500 border-t border-neutral-100 pt-1">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span>23:00</span>
          </div>
          <p className="text-[11px] text-neutral-500">
            Based on {extra.commitTiming.sampleSize} recent public GitHub events.
          </p>
        </div>
      </div>

      {/* Recent releases + Topics cloud */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card p-4 space-y-3">
          <h3 className="font-mono text-xs font-bold uppercase text-[#111111] flex items-center gap-1.5">
            <Package className="w-3.5 h-3.5 text-green-600" />
            Recent Releases
          </h3>
          {extra.recentReleases.length === 0 ? (
            <p className="text-xs text-neutral-500 py-3">
              No published releases found on top owned repos.
            </p>
          ) : (
            <div className="divide-y divide-neutral-100">
              {extra.recentReleases.map((rel, i) => (
                <div key={i} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="min-w-0">
                    <a
                      href={rel.htmlUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono font-semibold text-[#111111] hover:text-green-600 inline-flex items-center gap-1"
                    >
                      {rel.repoFullName} · {rel.tagName}
                      <ExternalLink className="w-3 h-3 text-neutral-400" />
                    </a>
                    <div className="text-[11px] text-neutral-500 truncate">{rel.name}</div>
                  </div>
                  <span className="font-mono text-[10px] text-neutral-500 shrink-0">
                    {new Date(rel.publishedAt).toLocaleDateString()}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-4 space-y-3">
          <h3 className="font-mono text-xs font-bold uppercase text-[#111111] flex items-center gap-1.5">
            <Tag className="w-3.5 h-3.5 text-green-600" />
            Repository Topics
          </h3>
          {extra.topicsCloud.length === 0 ? (
            <p className="text-xs text-neutral-500 py-3">No topics set on owned repositories.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {extra.topicsCloud.map((t) => (
                <span
                  key={t.topic}
                  className="font-mono text-xs px-2.5 py-1 border border-neutral-200 rounded text-[#111111]"
                >
                  {t.topic}
                  <span className="text-neutral-400 ml-1">({t.count})</span>
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
