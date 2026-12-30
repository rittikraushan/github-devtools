"use client";

import { useState } from "react";
import { AlignLeft, BarChart3, CircleDot, PieChart, SlidersHorizontal } from "lucide-react";
import { LanguageStat } from "@/lib/types";

type ChartMode = "bar" | "donut" | "pie" | "columns" | "rows";

const CHART_MODES: Array<{ id: ChartMode; label: string }> = [
  { id: "bar", label: "Bar" },
  { id: "donut", label: "Donut" },
  { id: "pie", label: "Pie" },
  { id: "columns", label: "Columns" },
  { id: "rows", label: "Rows" },
];

interface TopLanguagesCardProps {
  languages: LanguageStat[];
  publicRepos: number;
}

function describePieSlice(cx: number, cy: number, r: number, startAngle: number, endAngle: number): string {
  const rad = (deg: number) => ((deg - 90) * Math.PI) / 180;
  const x1 = cx + r * Math.cos(rad(startAngle));
  const y1 = cy + r * Math.sin(rad(startAngle));
  const x2 = cx + r * Math.cos(rad(endAngle));
  const y2 = cy + r * Math.sin(rad(endAngle));
  const largeArc = endAngle - startAngle > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2} Z`;
}

export function TopLanguagesCard({ languages, publicRepos }: TopLanguagesCardProps) {
  const [mode, setMode] = useState<ChartMode>("bar");

  function cycleMode() {
    const idx = CHART_MODES.findIndex((m) => m.id === mode);
    setMode(CHART_MODES[(idx + 1) % CHART_MODES.length].id);
  }

  const currentMode = CHART_MODES.find((m) => m.id === mode) ?? CHART_MODES[0];
  const maxPct = Math.max(1, ...languages.map((l) => l.percentage));

  // Donut SVG geometry
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let donutOffset = 0;

  // Pie SVG cumulative angle
  let pieAngle = 0;

  return (
    <div className="card p-4 lg:col-span-2 flex flex-col justify-between gap-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wide text-black">
            Top Languages
          </h3>
          <span className="text-[11px] text-neutral-500">
            Across {publicRepos} owned repos
          </span>
        </div>

        {languages.length === 0 ? (
          <p className="text-xs text-neutral-500 py-4">No language data found.</p>
        ) : mode === "bar" ? (
          <div className="space-y-3">
            <div className="w-full h-3.5 rounded-full overflow-hidden flex gap-[2px] border border-neutral-200 bg-white p-[1px]">
              {languages.map((lang) => (
                <div
                  key={lang.name}
                  title={`${lang.name}: ${lang.percentage}%`}
                  className="h-full first:rounded-l-full last:rounded-r-full transition-all duration-300"
                  style={{ width: `${lang.percentage}%`, backgroundColor: lang.color }}
                />
              ))}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 pt-1">
              {languages.slice(0, 8).map((lang) => (
                <div
                  key={lang.name}
                  className="flex items-center justify-between gap-2 text-xs border border-neutral-200 rounded px-2.5 py-1.5"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: lang.color }}
                    />
                    <span className="truncate text-black">{lang.name}</span>
                  </span>
                  <span className="text-[11px] text-neutral-500">{lang.percentage}%</span>
                </div>
              ))}
            </div>
          </div>
        ) : mode === "donut" ? (
          <div className="flex flex-col sm:flex-row items-center gap-6 py-1">
            <div className="relative w-32 h-32 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90">
                <circle cx="70" cy="70" r={radius} fill="none" stroke="#f1f5f9" strokeWidth="16" />
                {languages.map((lang) => {
                  const dash = (lang.percentage / 100) * circumference;
                  const gap = languages.length > 1 ? 2 : 0;
                  const segment = Math.max(0, dash - gap);
                  const currentOffset = donutOffset;
                  donutOffset += dash;
                  return (
                    <circle
                      key={lang.name}
                      cx="70"
                      cy="70"
                      r={radius}
                      fill="none"
                      stroke={lang.color}
                      strokeWidth="16"
                      strokeDasharray={`${segment} ${circumference - segment}`}
                      strokeDashoffset={-currentOffset}
                      className="transition-all duration-300"
                    >
                      <title>{`${lang.name}: ${lang.percentage}%`}</title>
                    </circle>
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
                <span className="text-lg font-bold text-black leading-none">{languages.length}</span>
                <span className="text-[10px] text-neutral-500 mt-0.5">
                  {languages.length === 1 ? "lang" : "langs"}
                </span>
              </div>
            </div>

            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
              {languages.slice(0, 8).map((lang) => (
                <div
                  key={lang.name}
                  className="flex items-center justify-between gap-2 text-xs border border-neutral-200 rounded px-2.5 py-1.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: lang.color }}
                    />
                    <span className="truncate text-black">{lang.name}</span>
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    {lang.percentage}% ({lang.repoCount})
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : mode === "pie" ? (
          <div className="flex flex-col sm:flex-row items-center gap-6 py-1">
            <div className="w-32 h-32 shrink-0">
              <svg viewBox="0 0 140 140" className="w-full h-full">
                {languages.length === 1 ? (
                  <circle cx="70" cy="70" r="62" fill={languages[0].color}>
                    <title>{`${languages[0].name}: ${languages[0].percentage}%`}</title>
                  </circle>
                ) : (
                  languages.map((lang) => {
                    const sweep = (lang.percentage / 100) * 360;
                    const start = pieAngle;
                    const end = pieAngle + sweep;
                    pieAngle = end;
                    return (
                      <path
                        key={lang.name}
                        d={describePieSlice(70, 70, 62, start, Math.min(start + 359.99, end))}
                        fill={lang.color}
                        stroke="#ffffff"
                        strokeWidth="2"
                      >
                        <title>{`${lang.name}: ${lang.percentage}%`}</title>
                      </path>
                    );
                  })
                )}
              </svg>
            </div>

            <div className="flex-1 w-full grid grid-cols-1 sm:grid-cols-2 gap-2">
              {languages.slice(0, 8).map((lang) => (
                <div
                  key={lang.name}
                  className="flex items-center justify-between gap-2 text-xs border border-neutral-200 rounded px-2.5 py-1.5"
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: lang.color }}
                    />
                    <span className="truncate text-black">{lang.name}</span>
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    {lang.percentage}% ({lang.repoCount})
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : mode === "columns" ? (
          <div className="pt-2">
            <div className="flex items-end gap-3 h-32 px-1 border-b border-neutral-200">
              {languages.slice(0, 8).map((lang) => {
                const heightPct = Math.max(8, Math.round((lang.percentage / maxPct) * 100));
                return (
                  <div
                    key={lang.name}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-1 min-w-0"
                    title={`${lang.name}: ${lang.percentage}% (${lang.repoCount} repos)`}
                  >
                    <span className="text-[10px] text-neutral-600 tabular-nums">
                      {lang.percentage}%
                    </span>
                    <div
                      className="w-full max-w-14 rounded-t-[4px] transition-all duration-300"
                      style={{ height: `${heightPct}%`, backgroundColor: lang.color }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="flex gap-3 px-1 pt-1.5">
              {languages.slice(0, 8).map((lang) => (
                <div
                  key={lang.name}
                  className="flex-1 min-w-0 text-center text-[11px] text-neutral-700 truncate"
                >
                  {lang.name}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2.5 py-0.5">
            {languages.slice(0, 6).map((lang) => (
              <div key={lang.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 text-black">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: lang.color }}
                    />
                    {lang.name}
                  </span>
                  <span className="text-[11px] text-neutral-500 tabular-nums">
                    {lang.percentage}% · {lang.repoCount} {lang.repoCount === 1 ? "repo" : "repos"}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-neutral-100 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{ width: `${lang.percentage}%`, backgroundColor: lang.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Single cycle button showing current chart type */}
      {languages.length > 0 && (
        <div className="flex items-center justify-between pt-2 border-t border-neutral-100">
          <span className="text-[11px] text-neutral-500">Click to switch chart</span>
          <button
            type="button"
            onClick={cycleMode}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-neutral-200 bg-white text-xs text-black hover:border-black transition-colors cursor-pointer"
            title="Switch chart type"
          >
            {mode === "bar" ? (
              <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-600" />
            ) : mode === "donut" ? (
              <CircleDot className="w-3.5 h-3.5 text-neutral-600" />
            ) : mode === "pie" ? (
              <PieChart className="w-3.5 h-3.5 text-neutral-600" />
            ) : mode === "columns" ? (
              <BarChart3 className="w-3.5 h-3.5 text-neutral-600" />
            ) : (
              <AlignLeft className="w-3.5 h-3.5 text-neutral-600" />
            )}
            <span>{currentMode.label}</span>
          </button>
        </div>
      )}
    </div>
  );
}
