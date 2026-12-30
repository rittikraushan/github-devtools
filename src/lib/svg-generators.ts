import { ProfilePayload } from "./types";
import { CardTheme, escapeXml, formatCompactNumber } from "./svg-themes";
import { sanitizeHexColor } from "./security";

function shortDate(iso?: string | null): string {
  if (!iso) return "—";
  const dt = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function renderStatsSVG(data: ProfilePayload, theme: CardTheme): string {
  const { user, stats, streak } = data;
  const displayName = escapeXml(user.name || user.login);
  const handle = escapeXml(`@${user.login}`);

  return `<svg xmlns="http://www.w3.org/2000/svg" width="520" height="210" viewBox="0 0 520 210" fill="none">
  <rect x="0.5" y="0.5" width="519" height="209" rx="8" fill="${theme.bg}" stroke="${theme.border}" />
  <text x="24" y="34" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="16" font-weight="700" fill="${theme.text}">${displayName}</text>
  <text x="24" y="54" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="12" fill="${theme.muted}">${handle} · live GitHub stats</text>

  <rect x="432" y="20" width="64" height="40" rx="8" fill="${theme.accentSoft}" stroke="${theme.ring}" />
  <text x="464" y="42" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="18" font-weight="700" fill="${theme.ring}">${escapeXml(stats.rank.grade)}</text>
  <text x="464" y="54" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="9" fill="${theme.text}">${stats.rank.score}/100</text>

  <line x1="24" y1="72" x2="496" y2="72" stroke="${theme.border}" />

  <g font-family="'Segoe UI', Inter, Arial, sans-serif">
    <text x="24" y="102" font-size="10.5" fill="${theme.muted}">COMBINED STARS</text>
    <text x="24" y="126" font-size="20" font-weight="700" fill="${theme.text}">${formatCompactNumber(stats.combinedStarsWithContribs)}</text>

    <text x="150" y="102" font-size="10.5" fill="${theme.muted}">MERGED PRS</text>
    <text x="150" y="126" font-size="20" font-weight="700" fill="${theme.text}">${formatCompactNumber(stats.mergedPRs)}</text>

    <text x="276" y="102" font-size="10.5" fill="${theme.muted}">COMMITS</text>
    <text x="276" y="126" font-size="20" font-weight="700" fill="${theme.text}">${formatCompactNumber(stats.totalCommits)}</text>

    <text x="394" y="102" font-size="10.5" fill="${theme.muted}">MERGE RATE</text>
    <text x="394" y="126" font-size="20" font-weight="700" fill="${theme.ring}">${stats.mergeRate}%</text>

    <text x="24" y="162" font-size="10.5" fill="${theme.muted}">CURRENT STREAK</text>
    <text x="24" y="184" font-size="15" font-weight="700" fill="${theme.streakNum}">${streak.current}d</text>

    <text x="150" y="162" font-size="10.5" fill="${theme.muted}">LONGEST STREAK</text>
    <text x="150" y="184" font-size="15" font-weight="700" fill="${theme.text}">${streak.longest}d</text>

    <text x="276" y="162" font-size="10.5" fill="${theme.muted}">FOLLOWERS</text>
    <text x="276" y="184" font-size="15" font-weight="700" fill="${theme.text}">${formatCompactNumber(stats.followers)}</text>

    <text x="394" y="162" font-size="10.5" fill="${theme.muted}">PUBLIC REPOS</text>
    <text x="394" y="184" font-size="15" font-weight="700" fill="${theme.text}">${formatCompactNumber(user.publicRepos)}</text>
  </g>
</svg>`;
}

export function renderReceiptSVG(data: ProfilePayload, theme: CardTheme): string {
  const prs = data.mergedPRs.slice(0, 5);
  const height = 190 + prs.length * 36;
  const rows = prs
    .map((pr, idx) => {
      const y = 118 + idx * 36;
      const title = escapeXml(pr.title.length > 34 ? `${pr.title.slice(0, 34)}...` : pr.title);
      const repo = escapeXml(`${pr.repoFullName}#${pr.number}`);
      const stars = `★ ${formatCompactNumber(pr.repoStars)}`;
      return `
  <text x="24" y="${y}" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="11.5" font-weight="700" fill="${theme.text}">${repo}</text>
  <text x="396" y="${y}" text-anchor="end" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="11.5" font-weight="700" fill="${theme.accent}">${stars}</text>
  <text x="24" y="${y + 15}" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="10.5" fill="${theme.muted}">${title}</text>`;
    })
    .join("\n");

  const emptyNote =
    prs.length === 0
      ? `<text x="24" y="124" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="11" fill="${theme.muted}">No merged PRs returned for this user yet.</text>`
      : "";

  const footerY = height - 48;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="${height}" viewBox="0 0 420 ${height}" fill="none">
  <rect x="0.5" y="0.5" width="419" height="${height - 1}" rx="8" fill="${theme.bg}" stroke="${theme.border}" />
  <text x="210" y="32" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="${theme.text}">CONTRIBUTION RECEIPT</text>
  <text x="210" y="50" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="11" fill="${theme.muted}">@${escapeXml(data.user.login)} · ${escapeXml(data.fetchedAt.slice(0, 10))}</text>
  <line x1="24" y1="68" x2="396" y2="68" stroke="${theme.border}" stroke-dasharray="4 4" />
  <text x="24" y="88" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="10" fill="${theme.muted}">MERGED PULL REQUEST</text>
  <text x="396" y="88" text-anchor="end" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="10" fill="${theme.muted}">REPO STARS</text>
  <line x1="24" y1="96" x2="396" y2="96" stroke="${theme.border}" />
  ${rows}${emptyNote}
  <line x1="24" y1="${footerY - 12}" x2="396" y2="${footerY - 12}" stroke="${theme.border}" stroke-dasharray="4 4" />
  <text x="24" y="${footerY + 8}" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="12" font-weight="700" fill="${theme.text}">TOTAL MERGED: ${data.stats.mergedPRs}</text>
  <text x="396" y="${footerY + 8}" text-anchor="end" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="12" font-weight="700" fill="${theme.accent}">★ ${formatCompactNumber(data.stats.combinedStarsWithContribs)}</text>
  <text x="210" y="${footerY + 30}" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="9.5" fill="${theme.muted}">LIVE FROM GITHUB API · GITHUB DEVTOOLS</text>
</svg>`;
}

export function renderLanguagesSVG(
  data: ProfilePayload,
  theme: CardTheme,
  layout: "compact" | "donut" = "compact"
): string {
  const langs = data.languages.slice(0, 6);

  if (layout === "donut") {
    const r = 48;
    const circ = 2 * Math.PI * r;
    let offset = 0;
    const rings = langs
      .map((l) => {
        const dash = (l.percentage / 100) * circ;
        const safeColor = sanitizeHexColor(l.color);
        const seg = `<circle cx="305" cy="96" r="${r}" fill="none" stroke="${safeColor}" stroke-width="14" stroke-dasharray="${dash.toFixed(2)} ${(circ - dash).toFixed(2)}" stroke-dashoffset="${(-offset).toFixed(2)}" transform="rotate(-90 305 96)" />`;
        offset += dash;
        return seg;
      })
      .join("\n  ");

    const rows = langs
      .map((l, i) => {
        const y = 62 + i * 24;
        const safeColor = sanitizeHexColor(l.color);
        return `<circle cx="30" cy="${y - 4}" r="5" fill="${safeColor}" />
  <text x="44" y="${y}" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="12.5" fill="${theme.text}">${escapeXml(l.name)} ${l.percentage}%</text>`;
      })
      .join("\n  ");

    return `<svg xmlns="http://www.w3.org/2000/svg" width="388" height="196" viewBox="0 0 388 196" fill="none">
  <rect x="0.5" y="0.5" width="387" height="195" rx="8" fill="${theme.bg}" stroke="${theme.border}" />
  <text x="24" y="32" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="16" font-weight="700" fill="${theme.accent}">Most Used Languages</text>
  <circle cx="305" cy="96" r="${r}" fill="none" stroke="${theme.barBg}" stroke-width="14" />
  ${rings}
  ${rows || `<text x="24" y="80" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="12" fill="${theme.muted}">No language data available</text>`}
</svg>`;
  }

  const barWidth = 340;
  let offset = 0;
  const stackedRects = langs
    .map((l) => {
      const w = Math.max(4, (l.percentage / 100) * barWidth);
      const safeColor = sanitizeHexColor(l.color);
      const rect = `<rect x="${24 + offset}" y="52" width="${w}" height="10" fill="${safeColor}" />`;
      offset += w;
      return rect;
    })
    .join("");

  const legend = langs
    .map((l, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const x = 24 + col * 180;
      const y = 90 + row * 24;
      const safeColor = sanitizeHexColor(l.color);
      return `<circle cx="${x + 5}" cy="${y - 4}" r="4.5" fill="${safeColor}" />
  <text x="${x + 16}" y="${y}" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="12" fill="${theme.text}">${escapeXml(l.name)} ${l.percentage}%</text>`;
    })
    .join("\n  ");

  const height = 98 + Math.ceil(Math.max(1, langs.length) / 2) * 24 + 14;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="388" height="${height}" viewBox="0 0 388 ${height}" fill="none">
  <rect x="0.5" y="0.5" width="387" height="${height - 1}" rx="8" fill="${theme.bg}" stroke="${theme.border}" />
  <text x="24" y="34" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="16" font-weight="700" fill="${theme.accent}">Most Used Languages</text>
  <clipPath id="lang-bar"><rect x="24" y="52" width="${barWidth}" height="10" rx="5" /></clipPath>
  <rect x="24" y="52" width="${barWidth}" height="10" rx="5" fill="${theme.barBg}" />
  <g clip-path="url(#lang-bar)">${stackedRects}</g>
  ${legend || `<text x="24" y="92" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="12" fill="${theme.muted}">No language data available</text>`}
</svg>`;
}

/** Iconic Streak SVG with circular ring + flame icon */
export function renderStreakSVG(data: ProfilePayload, theme: CardTheme): string {
  const { streak, user } = data;
  const totalRange = `${escapeXml(shortDate(user.createdAt))} - Present`;
  const currentRange = streak.currentStart
    ? `${escapeXml(shortDate(streak.currentStart))} - ${escapeXml(shortDate(streak.currentEnd || streak.currentStart))}`
    : "No active streak";
  const longestRange = streak.longestStart
    ? `${escapeXml(shortDate(streak.longestStart))} - ${escapeXml(shortDate(streak.longestEnd || streak.longestStart))}`
    : "—";

  return `<svg xmlns="http://www.w3.org/2000/svg" width="540" height="200" viewBox="0 0 540 200" fill="none">
  <rect x="0.5" y="0.5" width="539" height="199" rx="8" fill="${theme.bg}" stroke="${theme.border}" />

  <!-- Dividers -->
  <line x1="180" y1="32" x2="180" y2="168" stroke="${theme.border}" stroke-width="1" />
  <line x1="360" y1="32" x2="360" y2="168" stroke="${theme.border}" stroke-width="1" />

  <!-- Left: Total Contributions -->
  <g font-family="'Segoe UI', Inter, Arial, sans-serif" text-anchor="middle">
    <text x="90" y="92" font-size="30" font-weight="700" fill="${theme.text}">${formatCompactNumber(streak.totalContributions)}</text>
    <text x="90" y="122" font-size="13.5" font-weight="600" fill="${theme.text}">Total Contributions</text>
    <text x="90" y="146" font-size="11.5" fill="${theme.muted}">${totalRange}</text>
  </g>

  <!-- Center: Current Streak Ring + Flame -->
  <g>
    <!-- Open arc ring leaving gap at top for flame -->
    <path d="M 248 41 A 42 42 0 1 0 292 41" fill="none" stroke="${theme.ring}" stroke-width="5" stroke-linecap="round" />
    <!-- Flame icon at top -->
    <g transform="translate(260, 14) scale(1.25)">
      <path d="M9.533.753V.747c.206 1.564.94 2.86 1.842 4.027.272.352.567.69.873 1.015.724.769 1.494 1.585 2.025 2.55.573 1.044.756 2.138.49 3.314-.268 1.186-.982 2.252-1.994 3.012-1.017.764-2.297 1.21-3.658 1.298-.11.007-.221.012-.333.015-.062.002-.125.002-.188.002-1.477 0-2.852-.43-3.963-1.196-1.12-.773-1.954-1.884-2.346-3.204-.401-1.351-.29-2.813.347-4.08.39-.778.938-1.49 1.576-2.104a.75.75 0 0 1 1.26.645c-.068.524-.031 1.028.117 1.443.112.312.275.565.471.751.23-.807.568-1.644 1.07-2.463C6.814 3.237 7.775 1.855 8.85.502a.75.75 0 0 1 .683.251Z" fill="none" stroke="${theme.fire}" stroke-width="1.4" />
    </g>
    <text x="270" y="92" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="30" font-weight="700" fill="${theme.streakNum}">${streak.current}</text>
    <text x="270" y="142" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="${theme.streakNum}">Current Streak</text>
    <text x="270" y="166" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="11.5" fill="${theme.muted}">${currentRange}</text>
  </g>

  <!-- Right: Longest Streak -->
  <g font-family="'Segoe UI', Inter, Arial, sans-serif" text-anchor="middle">
    <text x="450" y="92" font-size="30" font-weight="700" fill="${theme.text}">${streak.longest}</text>
    <text x="450" y="122" font-size="13.5" font-weight="600" fill="${theme.text}">Longest Streak</text>
    <text x="450" y="146" font-size="11.5" fill="${theme.muted}">${longestRange}</text>
  </g>
</svg>`;
}

/** Smooth curved spline Activity Graph SVG (last 30 days) */
export function renderActivitySVG(data: ProfilePayload, theme: CardTheme): string {
  const days = data.heatmap.slice(-30);
  const w = 680;
  const h = 230;
  const padL = 46;
  const padR = 24;
  const padT = 48;
  const padB = 42;
  const chartW = w - padL - padR;
  const chartH = h - padT - padB;

  const maxCount = Math.max(4, ...days.map((d) => d.count));
  const niceMax = Math.ceil(maxCount / 2) * 2;
  const pts = days.map((d, i) => {
    const x = padL + (days.length > 1 ? (i / (days.length - 1)) * chartW : chartW / 2);
    const y = padT + chartH - (d.count / niceMax) * chartH;
    return { x, y, count: d.count, dayNum: Number(d.date.slice(8, 10)) || i + 1 };
  });

  // Smooth cubic bezier curve
  let linePath = "";
  if (pts.length > 0) {
    linePath = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      linePath += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
    }
  }
  const areaPath =
    pts.length > 0
      ? `${linePath} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + chartH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + chartH).toFixed(1)} Z`
      : "";

  const gridLines = [0, 0.25, 0.5, 0.75, 1]
    .map((f) => {
      const y = padT + chartH - f * chartH;
      const val = Math.round(niceMax * f);
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="${theme.border}" stroke-dasharray="3 3" stroke-width="0.9" />
  <text x="${padL - 8}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="10" fill="${theme.muted}">${val}</text>`;
    })
    .join("\n  ");

  const xLabels = pts
    .filter((_, i) => i % 2 === 0 || i === pts.length - 1)
    .map(
      (p) =>
        `<text x="${p.x.toFixed(1)}" y="${h - 20}" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="10" fill="${theme.muted}">${p.dayNum}</text>`
    )
    .join("\n  ");

  const dots = pts
    .map(
      (p) =>
        `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.2" fill="#ffffff" stroke="${theme.line}" stroke-width="1.6" />`
    )
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none">
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="8" fill="${theme.bg}" stroke="${theme.border}" />
  <text x="${w / 2}" y="28" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="14" font-weight="700" fill="${theme.text}">Activity Graph · @${escapeXml(data.user.login)}</text>
  ${gridLines}
  <path d="${areaPath}" fill="${theme.line}" fill-opacity="0.16" />
  <path d="${linePath}" fill="none" stroke="${theme.line}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" />
  ${dots}
  ${xLabels}
  <text x="${w / 2}" y="${h - 6}" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="10" fill="${theme.muted}">Last 30 Days</text>
</svg>`;
}

export function renderTrophiesSVG(data: ProfilePayload, theme: CardTheme): string {
  const trophies = data.trophies.slice(0, 8);
  const cols = 4;
  const cardW = 112;
  const cardH = 66;
  const gap = 10;

  const boxes = trophies
    .map((t, i) => {
      const c = i % cols;
      const r = Math.floor(i / cols);
      const x = 18 + c * (cardW + gap);
      const y = 48 + r * (cardH + gap);
      const tierColor = t.tier === "S" ? theme.ring : t.tier === "A" ? theme.text : theme.muted;
      return `
  <rect x="${x}" y="${y}" width="${cardW}" height="${cardH}" rx="6" fill="${theme.cardBg}" stroke="${t.unlocked ? theme.border : theme.barBg}" />
  <text x="${x + cardW / 2}" y="${y + 22}" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="${tierColor}">${t.tier}</text>
  <text x="${x + cardW / 2}" y="${y + 40}" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="10.5" font-weight="600" fill="${theme.text}">${escapeXml(t.title)}</text>
  <text x="${x + cardW / 2}" y="${y + 55}" text-anchor="middle" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="9" fill="${theme.muted}">${escapeXml(t.detail)}</text>`;
    })
    .join("\n");

  const width = 18 * 2 + cols * cardW + (cols - 1) * gap;
  const height = 48 + 2 * cardH + gap + 18;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">
  <rect x="0.5" y="0.5" width="${width - 1}" height="${height - 1}" rx="8" fill="${theme.bg}" stroke="${theme.border}" />
  <text x="18" y="30" font-family="'Segoe UI', Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="${theme.text}">Achievements &amp; Trophies · @${escapeXml(data.user.login)}</text>
  ${boxes}
</svg>`;
}
