"use client";

import { useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Check, Code2, Copy, Download, Receipt } from "lucide-react";
import { ProfilePayload } from "@/lib/types";
import { CARD_THEMES, CardThemeId } from "@/lib/svg-themes";
import { useCooldown } from "@/lib/use-cooldown";

interface ShareAndCardsTabProps {
  data: ProfilePayload;
}

const EMBED_CARDS = [
  { id: "streak", label: "Streak Ring" },
  { id: "activity", label: "Activity Graph" },
  { id: "stats", label: "Stats Card" },
  { id: "languages", label: "Top Languages" },
  { id: "receipt", label: "Receipt" },
  { id: "trophies", label: "Trophies" },
] as const;

export function ShareAndCardsTab({ data }: ShareAndCardsTabProps) {
  const [themeId, setThemeId] = useState<CardThemeId>("dark");
  const [activeEmbed, setActiveEmbed] = useState<(typeof EMBED_CARDS)[number]["id"]>("streak");
  const [langLayout, setLangLayout] = useState<"compact" | "donut">("donut");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const receiptRef = useRef<HTMLDivElement>(null);
  const pngCooldown = useCooldown(2500);

  const theme = CARD_THEMES[themeId];
  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://your-domain.com";

  const layoutQuery = activeEmbed === "languages" && langLayout === "donut" ? "&layout=donut" : "";
  const svgUrl = `${origin}/api/svg/${activeEmbed}/${encodeURIComponent(data.user.login)}?theme=${themeId}${layoutQuery}`;
  const markdownCode = `[![${data.user.login} GitHub ${activeEmbed}](${svgUrl})](${origin}/?user=${encodeURIComponent(data.user.login)})`;
  const htmlCode = `<a href="${origin}/?user=${encodeURIComponent(data.user.login)}"><img src="${svgUrl}" alt="${data.user.login} GitHub ${activeEmbed}" /></a>`;

  async function copyText(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {
      // ignore clipboard errors
    }
  }

  async function handleDownloadReceiptPNG() {
    if (!receiptRef.current) return;
    if (!pngCooldown.trigger()) return;
    setDownloading(true);
    try {
      const dataUrl = await toPng(receiptRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: theme.bg,
      });
      const link = document.createElement("a");
      link.download = `${data.user.login}-contribution-receipt.png`;
      link.href = dataUrl;
      link.click();
    } finally {
      setDownloading(false);
    }
  }

  const receiptPRs = data.mergedPRs.slice(0, 6);

  return (
    <div className="space-y-6">
      {/* Theme selector */}
      <div className="card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="font-mono text-xs font-bold uppercase text-[#111111]">
            Card &amp; SVG Embed Theme
          </h2>
          <p className="text-[11px] text-neutral-500 mt-0.5">
            Applies to the downloadable receipt card and all live README SVG embeds.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Object.values(CARD_THEMES).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setThemeId(t.id)}
              className={`px-2.5 py-1.5 rounded-full text-[11px] border cursor-pointer inline-flex items-center gap-1.5 transition-colors ${
                themeId === t.id
                  ? "border-black text-black font-semibold bg-white"
                  : "border-neutral-200 text-neutral-600 hover:border-neutral-400"
              }`}
            >
              <span
                className="w-2.5 h-2.5 rounded-full border border-black/15 shrink-0"
                style={{ backgroundColor: t.bg }}
              />
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contribution Receipt + README Embeds */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Receipt Card Preview & PNG Download */}
        <div className="lg:col-span-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-mono text-xs font-bold uppercase text-[#111111] flex items-center gap-1.5">
              <Receipt className="w-3.5 h-3.5 text-green-600" />
              Contribution Receipt
            </h3>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={handleDownloadReceiptPNG}
                disabled={downloading || pngCooldown.coolingDown}
                className="px-2.5 py-1.5 bg-green-600 text-white rounded text-[11px] font-mono font-semibold hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                {downloading ? "Exporting..." : pngCooldown.coolingDown ? `${pngCooldown.secondsLeft}s` : "PNG"}
              </button>
              <a
                href={`/api/svg/receipt/${encodeURIComponent(data.user.login)}?theme=${themeId}`}
                download={`${data.user.login}-contribution-receipt.svg`}
                className="px-2.5 py-1.5 border border-neutral-300 rounded text-[11px] font-mono hover:border-[#111111] inline-flex items-center gap-1"
              >
                <Download className="w-3 h-3" />
                SVG
              </a>
            </div>
          </div>

          <div
            ref={receiptRef}
            className="p-5 rounded-md border font-mono"
            style={{
              backgroundColor: theme.bg,
              borderColor: theme.border,
              color: theme.text,
            }}
          >
            <div className="text-center pb-3 border-b border-dashed" style={{ borderColor: theme.border }}>
              <div className="text-sm font-bold tracking-wider">CONTRIBUTION RECEIPT</div>
              <div className="text-[11px] mt-1" style={{ color: theme.muted }}>
                @{data.user.login} · {new Date(data.fetchedAt).toISOString().slice(0, 10)}
              </div>
              <div className="text-[10px] mt-0.5" style={{ color: theme.muted }}>
                RANK {data.stats.rank.grade} · {data.stats.rank.score}/100
              </div>
            </div>

            <div className="flex justify-between text-[10px] py-2 border-b" style={{ borderColor: theme.border, color: theme.muted }}>
              <span>MERGED PULL REQUEST</span>
              <span>REPO STARS</span>
            </div>

            <div className="divide-y" style={{ borderColor: theme.border }}>
              {receiptPRs.length === 0 ? (
                <p className="text-xs py-4 text-center" style={{ color: theme.muted }}>
                  No merged PRs returned yet.
                </p>
              ) : (
                receiptPRs.map((pr) => (
                  <div key={`${pr.repoFullName}#${pr.number}`} className="py-2.5 space-y-0.5">
                    <div className="flex items-start justify-between gap-2 text-xs">
                      <span className="font-bold truncate">
                        {pr.repoFullName}#{pr.number}
                      </span>
                      <span className="font-bold shrink-0" style={{ color: theme.accent }}>
                        ★ {pr.repoStars.toLocaleString()}
                      </span>
                    </div>
                    <div className="text-[11px] font-sans line-clamp-1" style={{ color: theme.muted }}>
                      {pr.title}
                    </div>
                    <div className="text-[10px]" style={{ color: theme.muted }}>
                      {pr.daysToMerge}d merge · +{pr.additions}/-{pr.deletions}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="pt-3 mt-2 border-t border-dashed space-y-1 text-xs" style={{ borderColor: theme.border }}>
              <div className="flex justify-between font-bold">
                <span>TOTAL MERGED PRS</span>
                <span>{data.stats.mergedPRs}</span>
              </div>
              <div className="flex justify-between font-bold">
                <span>COMBINED STARS</span>
                <span style={{ color: theme.accent }}>
                  ★ {data.stats.combinedStarsWithContribs.toLocaleString()}
                </span>
              </div>
              <div className="flex justify-between text-[11px]" style={{ color: theme.muted }}>
                <span>LONGEST STREAK</span>
                <span>{data.streak.longest} days</span>
              </div>
              <div className="text-center text-[10px] pt-3" style={{ color: theme.muted }}>
                LIVE FROM GITHUB API · GITHUB DEVTOOLS
              </div>
            </div>
          </div>
        </div>

        {/* README SVG Embed Generator */}
        <div className="lg:col-span-7 space-y-4">
          <div className="card p-4 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-xs font-bold uppercase text-[#111111] flex items-center gap-1.5">
                <Code2 className="w-3.5 h-3.5 text-green-600" />
                Live README SVG Embed Code
              </h3>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EMBED_CARDS.map((card) => (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => setActiveEmbed(card.id)}
                  className={`px-2.5 py-1.5 rounded text-[11px] font-mono border cursor-pointer ${
                    activeEmbed === card.id
                      ? "bg-[#111111] text-white border-[#111111]"
                      : "bg-white text-neutral-600 border-neutral-200 hover:border-neutral-400"
                  }`}
                >
                  {card.label}
                </button>
              ))}
            </div>

            {activeEmbed === "languages" && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-neutral-500">Layout:</span>
                {(["compact", "donut"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setLangLayout(opt)}
                    className={`px-2.5 py-1 rounded-full border cursor-pointer capitalize ${
                      langLayout === opt
                        ? "border-black text-black bg-white"
                        : "border-neutral-200 text-neutral-500 hover:text-black"
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            )}

            <div className="border border-neutral-200 rounded p-4 bg-neutral-50 flex items-center justify-center overflow-x-auto">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                key={`${activeEmbed}-${themeId}-${langLayout}-${data.user.login}`}
                src={`/api/svg/${activeEmbed}/${encodeURIComponent(data.user.login)}?theme=${themeId}${layoutQuery}`}
                alt={`Live ${activeEmbed} SVG embed`}
                className="max-w-full h-auto"
              />
            </div>

            <div className="rounded-md border border-green-200 bg-green-50/40 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-black block">
                    Markdown (GitHub README.md)
                  </span>
                  <span className="text-[11px] text-neutral-500">
                    Copy &amp; paste this directly into your profile README.md
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText("md", markdownCode)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-green-600 text-white text-xs hover:bg-green-700 transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === "md" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === "md" ? "Copied!" : "Copy Markdown"}
                </button>
              </div>
              <pre className="p-2.5 text-[11px] bg-white text-black border border-neutral-200 rounded overflow-x-auto whitespace-pre-wrap break-all select-all">
                {markdownCode}
              </pre>
            </div>

            <div className="rounded-md border border-neutral-200 bg-neutral-50 p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-xs font-semibold text-black block">HTML Embed</span>
                  <span className="text-[11px] text-neutral-500">
                    Use when embedding inside custom HTML or portfolio pages
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText("html", htmlCode)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black text-white text-xs hover:bg-neutral-800 transition-colors cursor-pointer shrink-0"
                >
                  {copiedKey === "html" ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === "html" ? "Copied!" : "Copy HTML"}
                </button>
              </div>
              <pre className="p-2.5 text-[11px] bg-white text-black border border-neutral-200 rounded overflow-x-auto whitespace-pre-wrap break-all select-all">
                {htmlCode}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
