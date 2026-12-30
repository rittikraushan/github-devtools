import { resolveGitHubAuth } from "@/lib/auth";
import { fetchProfileData } from "@/lib/github";
import {
  renderActivitySVG,
  renderLanguagesSVG,
  renderReceiptSVG,
  renderStatsSVG,
  renderStreakSVG,
  renderTrophiesSVG,
} from "@/lib/svg-generators";
import { escapeXml, resolveCardTheme } from "@/lib/svg-themes";
import { checkRateLimit, isValidGitHubUsername } from "@/lib/security";

export async function GET(
  request: Request,
  context: { params: Promise<{ card: string; username: string }> }
) {
  const rl = checkRateLimit(request, "svg", 60, 60_000);
  if (!rl.allowed) {
    return new Response("Too many requests", {
      status: 429,
      headers: { "Retry-After": String(rl.retryAfterSec) },
    });
  }

  const { card, username } = await context.params;
  const { searchParams } = new URL(request.url);
  const theme = resolveCardTheme(searchParams.get("theme"));
  const layout = searchParams.get("layout") === "donut" ? "donut" : "compact";

  const cleanUser = username.replace(/\.svg$/i, "").trim();
  if (!cleanUser || !isValidGitHubUsername(cleanUser)) {
    return new Response("Invalid username", { status: 400 });
  }

  try {
    const auth = await resolveGitHubAuth(request);
    const data = await fetchProfileData(cleanUser, auth);

    let svg: string;
    switch (card.toLowerCase()) {
      case "stats":
        svg = renderStatsSVG(data, theme);
        break;
      case "receipt":
        svg = renderReceiptSVG(data, theme);
        break;
      case "languages":
        svg = renderLanguagesSVG(data, theme, layout);
        break;
      case "streak":
        svg = renderStreakSVG(data, theme);
        break;
      case "activity":
        svg = renderActivitySVG(data, theme);
        break;
      case "trophies":
        svg = renderTrophiesSVG(data, theme);
        break;
      default:
        svg = renderStatsSVG(data, theme);
        break;
    }

    return new Response(svg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
        "Cache-Control": "public, max-age=300, s-maxage=600, stale-while-revalidate=1200",
      },
    });
  } catch (err) {
    const msg = escapeXml(
      err instanceof Error ? err.message.slice(0, 72) : "Unable to load GitHub data"
    );
    const errorSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="460" height="86" viewBox="0 0 460 86" fill="none">
  <rect x="0.5" y="0.5" width="459" height="85" rx="6" fill="#ffffff" stroke="#e5e5e5" />
  <text x="20" y="34" font-family="'JetBrains Mono', ui-monospace, monospace" font-size="12" font-weight="700" fill="#111111">GitHub DevTools · SVG embed unavailable</text>
  <text x="20" y="56" font-family="Inter, ui-sans-serif, sans-serif" font-size="11" fill="#525252">${msg}</text>
</svg>`;
    return new Response(errorSvg, {
      status: 200,
      headers: {
        "Content-Type": "image/svg+xml; charset=utf-8",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'",
        "Cache-Control": "no-store",
      },
    });
  }
}
