"use client";

function Sk({ className, style }: { className: string; style?: React.CSSProperties }) {
  return <div className={`skeleton ${className}`} style={style} aria-hidden="true" />;
}

function PageHeaderSkeleton({ titleWidth = "w-44" }: { titleWidth?: string }) {
  return (
    <div className="border-b border-neutral-200 pb-4 space-y-2">
      <Sk className={`h-9 ${titleWidth} max-w-full`} />
      <div className="flex items-start justify-between gap-3">
        <Sk className="h-4 w-96 max-w-full flex-1" />
        <div className="flex items-center gap-2 shrink-0">
          <Sk className="w-9 h-9 rounded-full" />
          <Sk className="h-9 w-24 rounded-full" />
        </div>
      </div>
    </div>
  );
}

export function OverviewSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading GitHub overview">
      <PageHeaderSkeleton titleWidth="w-40" />

      <div className="space-y-5">
        {/* Top profile card (Rank pill inline + Combined Stars single block on right) */}
        <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start sm:items-center gap-3.5 min-w-0">
            <Sk className="w-14 h-14 rounded-md shrink-0" />
            <div className="space-y-2 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <Sk className="h-5 w-40" />
                <Sk className="h-4 w-24" />
                <Sk className="h-5 w-28 rounded" />
              </div>
              <Sk className="h-4 w-64 max-w-full" />
              <Sk className="h-3 w-48 max-w-full" />
            </div>
          </div>
          <div className="shrink-0 border-t sm:border-t-0 sm:border-l border-neutral-200 pt-3 sm:pt-0 sm:pl-4 space-y-1.5 sm:items-end flex flex-col">
            <Sk className="h-3 w-24" />
            <Sk className="h-6 w-20" />
          </div>
        </div>

        {/* Orgs strip */}
        <div className="card px-4 py-3 flex flex-wrap items-center gap-3">
          <Sk className="h-3 w-24" />
          {[0, 1, 2, 3].map((i) => (
            <Sk key={i} className="h-6 w-20 rounded" />
          ))}
        </div>

        {/* 4 KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card p-3.5 space-y-2">
              <Sk className="h-3 w-24" />
              <Sk className="h-7 w-20" />
              <Sk className="h-3 w-28" />
            </div>
          ))}
        </div>

        {/* Streak (1 col) + Top Languages (2 col) */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Sk className="h-4 w-36" />
              <Sk className="h-3 w-20" />
            </div>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <Sk className="h-24 w-full rounded" />
              <Sk className="h-24 w-full rounded" />
            </div>
            <div className="pt-2 border-t border-neutral-200 flex justify-between">
              <Sk className="h-3 w-28" />
              <Sk className="h-3 w-10" />
            </div>
          </div>
          <div className="card p-4 lg:col-span-2 space-y-3">
            <div className="flex items-center justify-between">
              <Sk className="h-4 w-32" />
              <Sk className="h-7 w-24 rounded-full" />
            </div>
            <Sk className="h-3.5 w-full rounded-full" />
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
              {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
                <Sk key={i} className="h-8 w-full rounded" />
              ))}
            </div>
          </div>
        </div>

        {/* Contribution Heatmap */}
        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Sk className="h-4 w-44" />
            <Sk className="h-3.5 w-32" />
          </div>
          <Sk className="h-32 w-full rounded" />
        </div>

        {/* Achievements & Trophies card */}
        <div className="card p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Sk className="h-4 w-48" />
            <Sk className="h-3 w-44" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
              <div key={i} className="border border-neutral-200 rounded-md p-3.5 space-y-3 bg-white">
                <div className="flex items-start justify-between gap-2">
                  <Sk className="w-8 h-8 rounded-md" />
                  <Sk className="h-5 w-16 rounded-full" />
                </div>
                <div className="space-y-1.5">
                  <Sk className="h-4 w-28" />
                  <Sk className="h-3 w-full" />
                </div>
                <div className="space-y-1">
                  <Sk className="h-1.5 w-full rounded-full" />
                  <div className="flex justify-between">
                    <Sk className="h-2.5 w-10" />
                    <Sk className="h-2.5 w-14" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Merged PR cards (2-column grid, 6 cards) */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Sk className="h-4 w-64 max-w-full" />
            <Sk className="h-3 w-24" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="card p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Sk className="w-5 h-5 rounded-sm shrink-0" />
                    <Sk className="h-3.5 w-40" />
                  </div>
                  <Sk className="h-3.5 w-14 shrink-0" />
                </div>
                <Sk className="h-4 w-4/5" />
                <div className="pt-1 border-t border-neutral-100 flex justify-between">
                  <Sk className="h-3 w-28" />
                  <Sk className="h-3 w-16" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Top / Pinned Repos (2-column grid) */}
        <div className="space-y-3">
          <Sk className="h-4 w-40" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="card p-3.5 space-y-2">
                <div className="flex justify-between">
                  <Sk className="h-4 w-36" />
                  <Sk className="h-5 w-12 rounded" />
                </div>
                <Sk className="h-4 w-5/6" />
                <div className="flex gap-3">
                  <Sk className="h-3 w-16" />
                  <Sk className="h-3 w-12" />
                  <Sk className="h-3 w-14" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * NOTE: `pr-health/page.tsx` renders the page header OUTSIDE `<PRHealthTab />`,
 * so this skeleton intentionally contains only the tab body (no duplicate header).
 */
export function PRHealthSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading PR health">
      {/* 4 Summary KPI cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="card p-3.5 space-y-2">
            <Sk className="h-3 w-24" />
            <Sk className="h-7 w-14" />
          </div>
        ))}
      </div>

      {/* PR health list */}
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="card p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="space-y-2 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <Sk className="h-3.5 w-40" />
                  <Sk className="h-3.5 w-12" />
                </div>
                <Sk className="h-5 w-3/4" />
              </div>
              <div className="space-y-1 flex flex-col sm:items-end shrink-0">
                <Sk className="h-2.5 w-10" />
                <Sk className="h-6 w-10" />
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              {[0, 1, 2, 3].map((j) => (
                <Sk key={j} className="h-12 w-full rounded" />
              ))}
            </div>
            <div className="pt-1 border-t border-neutral-100">
              <Sk className="h-3 w-2/3" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/**
 * NOTE: `RepoToolsTab` renders the search form header OUTSIDE this skeleton,
 * so this matches the analysis output section directly below the input bar.
 */
export function RepoHealthSkeleton() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading repository health">
      {/* Repo summary (2 cols) + Maintainer Mood Meter (1 col) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="card p-4 lg:col-span-2 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-2 flex-1">
              <Sk className="h-5 w-48" />
              <Sk className="h-3.5 w-72 max-w-full" />
            </div>
            <Sk className="h-12 w-20 rounded shrink-0" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-neutral-100">
            {[0, 1, 2, 3].map((i) => (
              <Sk key={i} className="h-12 w-full rounded" />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-neutral-100">
            <div className="space-y-1.5">
              <Sk className="h-3 w-24" />
              <Sk className="h-4 w-40" />
              <Sk className="h-3 w-28" />
            </div>
            <div className="space-y-1.5">
              <Sk className="h-3 w-32" />
              <Sk className="h-4 w-36" />
            </div>
          </div>
        </div>

        <div className="card p-4 space-y-3">
          <div className="flex items-center justify-between">
            <Sk className="h-4 w-36" />
            <Sk className="h-3.5 w-16" />
          </div>
          <div className="space-y-1.5">
            <div className="flex justify-between">
              <Sk className="h-3 w-28" />
              <Sk className="h-3 w-12" />
            </div>
            <Sk className="h-2.5 w-full rounded-sm" />
          </div>
          <div className="space-y-2 pt-2 border-t border-neutral-100">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="flex justify-between">
                <Sk className="h-3.5 w-28" />
                <Sk className="h-3.5 w-14" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Community Standards + CLA / DCO + Top Contributors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card p-4 space-y-2.5">
          <div className="flex justify-between">
            <Sk className="h-4 w-36" />
            <Sk className="h-4 w-10" />
          </div>
          {[0, 1, 2, 3, 4, 5, 6].map((j) => (
            <Sk key={j} className="h-4 w-full" />
          ))}
        </div>
        <div className="card p-4 space-y-2.5">
          <div className="flex justify-between">
            <Sk className="h-4 w-28" />
            <Sk className="h-4 w-16 rounded" />
          </div>
          <Sk className="h-10 w-full" />
          <Sk className="h-3.5 w-4/5" />
          <Sk className="h-3.5 w-3/4" />
        </div>
        <div className="card p-4 space-y-2.5">
          <div className="flex justify-between">
            <Sk className="h-4 w-40" />
            <Sk className="h-4 w-16 rounded" />
          </div>
          {[0, 1, 2, 3, 4].map((j) => (
            <div key={j} className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sk className="w-5 h-5 rounded-full" />
                <Sk className="h-3.5 w-24" />
              </div>
              <Sk className="h-3.5 w-10" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function CardsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading cards and embeds">
      <PageHeaderSkeleton titleWidth="w-64" />

      {/* Theme selector bar */}
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1.5">
          <Sk className="h-4 w-44" />
          <Sk className="h-3 w-72 max-w-full" />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <Sk key={i} className="h-7 w-20 rounded-full" />
          ))}
        </div>
      </div>

      {/* Receipt Preview (5 cols) + Live README SVG Embed (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-5 space-y-3">
          {/* Header + PNG / SVG buttons above card */}
          <div className="flex items-center justify-between">
            <Sk className="h-4 w-36" />
            <div className="flex items-center gap-1.5">
              <Sk className="h-7 w-14 rounded" />
              <Sk className="h-7 w-14 rounded" />
            </div>
          </div>
          {/* Receipt card itself */}
          <div className="card p-5 space-y-3">
            <div className="space-y-1.5 pb-3 border-b border-dashed border-neutral-200 flex flex-col items-center">
              <Sk className="h-4 w-44" />
              <Sk className="h-3 w-36" />
              <Sk className="h-2.5 w-24" />
            </div>
            <div className="flex justify-between pb-2 border-b border-neutral-200">
              <Sk className="h-2.5 w-28" />
              <Sk className="h-2.5 w-16" />
            </div>
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="py-1.5 space-y-1">
                <div className="flex justify-between gap-2">
                  <Sk className="h-3.5 w-40" />
                  <Sk className="h-3.5 w-12" />
                </div>
                <Sk className="h-3 w-5/6" />
              </div>
            ))}
            <div className="pt-3 border-t border-dashed border-neutral-200 space-y-1.5">
              <div className="flex justify-between">
                <Sk className="h-3.5 w-28" />
                <Sk className="h-3.5 w-10" />
              </div>
              <div className="flex justify-between">
                <Sk className="h-3.5 w-28" />
                <Sk className="h-3.5 w-14" />
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 card p-4 space-y-4">
          <Sk className="h-4 w-52" />
          <div className="flex flex-wrap gap-1.5">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <Sk key={i} className="h-8 w-24 rounded" />
            ))}
          </div>
          <div className="border border-neutral-200 rounded p-4 bg-neutral-50">
            <Sk className="h-48 w-full rounded" />
          </div>
          {/* Markdown copy block */}
          <div className="rounded-md border border-neutral-200 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <Sk className="h-3.5 w-44" />
                <Sk className="h-3 w-64 max-w-full" />
              </div>
              <Sk className="h-8 w-32 rounded-full shrink-0" />
            </div>
            <Sk className="h-12 w-full rounded" />
          </div>
          {/* HTML copy block */}
          <div className="rounded-md border border-neutral-200 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="space-y-1">
                <Sk className="h-3.5 w-28" />
                <Sk className="h-3 w-60 max-w-full" />
              </div>
              <Sk className="h-8 w-28 rounded-full shrink-0" />
            </div>
            <Sk className="h-12 w-full rounded" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function InsightsSkeleton() {
  return (
    <div className="space-y-6" role="status" aria-label="Loading insights">
      <PageHeaderSkeleton titleWidth="w-40" />

      <div className="space-y-5">
        {/* 4 KPI cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="card p-3.5 space-y-2">
              <Sk className="h-3 w-28" />
              <Sk className="h-6 w-20" />
              <Sk className="h-2.5 w-16" />
            </div>
          ))}
        </div>

        {/* Activity by Day + Activity by Hour (24 bars) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Sk className="h-4 w-44" />
              <Sk className="h-3 w-20" />
            </div>
            <div className="space-y-2">
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="flex items-center gap-2.5">
                  <Sk className="h-3 w-8" />
                  <Sk className="h-3 flex-1 rounded-sm" />
                  <Sk className="h-3 w-6" />
                </div>
              ))}
            </div>
          </div>
          <div className="card p-4 space-y-3">
            <div className="flex items-center justify-between">
              <Sk className="h-4 w-36" />
              <Sk className="h-3 w-24" />
            </div>
            <div className="flex items-end gap-[3px] h-36 pt-2">
              {[25, 18, 12, 8, 15, 28, 42, 60, 75, 55, 48, 65, 80, 95, 70, 58, 66, 84, 90, 62, 45, 38, 30, 22].map(
                (h, i) => (
                  <Sk key={i} className="flex-1 rounded-t-[2px]" style={{ height: `${h}%` }} />
                )
              )}
            </div>
            <div className="flex justify-between pt-1 border-t border-neutral-100">
              <Sk className="h-2.5 w-8" />
              <Sk className="h-2.5 w-8" />
              <Sk className="h-2.5 w-8" />
              <Sk className="h-2.5 w-8" />
              <Sk className="h-2.5 w-8" />
            </div>
            <Sk className="h-3 w-52" />
          </div>
        </div>

        {/* Recent Releases + Repository Topics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="card p-4 space-y-3">
            <Sk className="h-4 w-36" />
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="py-1 flex items-center justify-between gap-2">
                <div className="space-y-1 flex-1">
                  <Sk className="h-3.5 w-44" />
                  <Sk className="h-3 w-32" />
                </div>
                <Sk className="h-3 w-16" />
              </div>
            ))}
          </div>
          <div className="card p-4 space-y-3">
            <Sk className="h-4 w-40" />
            <div className="flex flex-wrap gap-2">
              {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                <Sk key={i} className="h-6 w-20 rounded" />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
