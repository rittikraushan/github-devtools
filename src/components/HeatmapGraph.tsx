"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { ContributionDay } from "@/lib/types";

interface HeatmapGraphProps {
  days: ContributionDay[];
  source: "graphql" | "events-estimate";
}

const LEVEL_COLORS: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: "#f1f5f9",
  1: "#bbf7d0",
  2: "#4ade80",
  3: "#16a34a",
  4: "#15803d",
};

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function formatFullDate(dateStr: string): string {
  const dt = new Date(`${dateStr}T00:00:00Z`);
  return dt.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function HeatmapGraph({ days, source }: HeatmapGraphProps) {
  const [hovered, setHovered] = useState<{
    day: ContributionDay;
    x: number;
    y: number;
  } | null>(null);

  if (!days || days.length === 0) {
    return (
      <div className="text-xs text-neutral-500 py-6 text-center">
        No contribution activity data available.
      </div>
    );
  }

  // Group into columns of 7 days (Sun..Sat)
  const weeks: ContributionDay[][] = [];
  let currentWeek: ContributionDay[] = [];

  const firstDayOfWeek = new Date(`${days[0].date}T00:00:00Z`).getUTCDay();
  for (let i = 0; i < firstDayOfWeek; i++) {
    currentWeek.push({ date: "", count: -1, level: 0 });
  }

  for (const d of days) {
    currentWeek.push(d);
    if (currentWeek.length === 7) {
      weeks.push(currentWeek);
      currentWeek = [];
    }
  }
  if (currentWeek.length > 0) {
    while (currentWeek.length < 7) {
      currentWeek.push({ date: "", count: -1, level: 0 });
    }
    weeks.push(currentWeek);
  }

  // Compute month labels aligned to week columns
  const monthLabels: Array<{ col: number; label: string }> = [];
  let lastMonth = -1;
  weeks.forEach((week, colIdx) => {
    const firstValid = week.find((d) => d.count >= 0 && d.date);
    if (!firstValid) return;
    const m = Number(firstValid.date.slice(5, 7)) - 1;
    if (m !== lastMonth) {
      monthLabels.push({ col: colIdx, label: MONTH_NAMES[m] });
      lastMonth = m;
    }
  });

  function updateTooltip(e: React.MouseEvent, day: ContributionDay) {
    setHovered({ day, x: e.clientX, y: e.clientY });
  }

  // Keep floating tooltip inside viewport
  const flipLeft =
    typeof window !== "undefined" && hovered ? hovered.x > window.innerWidth - 190 : false;
  const flipDown = hovered ? hovered.y < 90 : false;

  return (
    <div className="space-y-3">
      <div className="scroll-x-clean pb-1 px-0.5">
        <div className="w-full min-w-[700px] flex gap-2">
          {/* Weekday labels */}
          <div className="flex flex-col justify-between pt-5 pb-0.5 text-[10px] text-neutral-400 shrink-0 w-7 select-none">
            <span className="h-[14px] leading-none" />
            <span className="leading-none">Mon</span>
            <span className="h-[14px] leading-none" />
            <span className="leading-none">Wed</span>
            <span className="h-[14px] leading-none" />
            <span className="leading-none">Fri</span>
            <span className="h-[14px] leading-none" />
          </div>

          {/* Month labels + full-width grid */}
          <div className="flex-1 min-w-0">
            <div
              className="grid gap-[3px] mb-1.5 text-[10px] text-neutral-500 h-3.5"
              style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
            >
              {weeks.map((_, idx) => {
                const match = monthLabels.find((m) => m.col === idx);
                return (
                  <span key={idx} className="leading-none whitespace-nowrap overflow-visible">
                    {match ? match.label : ""}
                  </span>
                );
              })}
            </div>

            <div
              className="grid gap-[3px]"
              style={{ gridTemplateColumns: `repeat(${weeks.length}, minmax(0, 1fr))` }}
              onMouseLeave={() => setHovered(null)}
            >
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((day, dIdx) =>
                    day.count < 0 ? (
                      <div key={dIdx} className="w-full aspect-square" />
                    ) : (
                      <div
                        key={day.date}
                        onMouseEnter={(e) => updateTooltip(e, day)}
                        onMouseMove={(e) => updateTooltip(e, day)}
                        className={`w-full aspect-square rounded-[3px] border transition-colors cursor-pointer ${
                          hovered?.day.date === day.date
                            ? "border-black/75 ring-1 ring-inset ring-black/20"
                            : "border-black/5"
                        }`}
                        style={{ backgroundColor: LEVEL_COLORS[day.level] }}
                      />
                    )
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-500">
        <span>
          Source:{" "}
          <span className="text-black">
            {source === "graphql"
              ? "Live 365-day calendar"
              : "Public Events API (recent ~90-140d)"}
          </span>
        </span>
        <div className="flex items-center gap-1">
          <span>Less</span>
          {([0, 1, 2, 3, 4] as const).map((lvl) => (
            <span
              key={lvl}
              className="inline-block w-[11px] h-[11px] rounded-[2px] border border-black/5"
              style={{ backgroundColor: LEVEL_COLORS[lvl] }}
            />
          ))}
          <span>More</span>
        </div>
      </div>
      {/* Floating cursor-following tooltip box portaled to document.body (zero layout shift) */}
      {hovered &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed z-50 pointer-events-none bg-white border border-neutral-200 rounded-md px-3 py-2 shadow-md"
            style={{
              left: flipLeft ? hovered.x - 14 : hovered.x + 14,
              top: flipDown ? hovered.y + 14 : hovered.y - 12,
              transform: `translate(${flipLeft ? "-100%" : "0"}, ${flipDown ? "0" : "-100%"})`,
            }}
          >
            <div className="flex items-center gap-2 text-xs text-black leading-tight whitespace-nowrap">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    hovered.day.count > 0 ? LEVEL_COLORS[hovered.day.level] : "#cbd5e1",
                }}
              />
              <span className="font-semibold">
                {hovered.day.count} contribution{hovered.day.count === 1 ? "" : "s"}
              </span>
            </div>
            <div className="text-[11px] text-neutral-500 mt-1 whitespace-nowrap">
              {formatFullDate(hovered.day.date)}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
