import { NextResponse } from "next/server";
import { resolveGitHubAuth } from "@/lib/auth";
import { APP_GITHUB_REPO } from "@/lib/repo";
import { checkRateLimit } from "@/lib/security";
import { getCachedValue, setCachedValue } from "@/lib/store";

const CACHE_TTL_SECONDS = 600; // 10 minutes

export async function GET(request: Request) {
  const rl = checkRateLimit(request, "repo-stars", 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { stars: null, repo: APP_GITHUB_REPO },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const cacheKey = `repo-stars:${APP_GITHUB_REPO.toLowerCase()}`;
  const cached = await getCachedValue<{ stars: number; repo: string }>(cacheKey);
  if (cached) {
    return NextResponse.json(cached, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  }

  try {
    const auth = await resolveGitHubAuth(request);
    const headers: Record<string, string> = {
      Accept: "application/vnd.github+json",
      "User-Agent": "github-devtools-intelligence",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    if (auth.token) {
      headers.Authorization = `Bearer ${auth.token}`;
    }

    const res = await fetch(`https://api.github.com/repos/${APP_GITHUB_REPO}`, {
      headers,
      next: { revalidate: 300 },
      signal: AbortSignal.timeout(5000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { stars: null, repo: APP_GITHUB_REPO },
        { status: 200 }
      );
    }

    const json = (await res.json()) as { stargazers_count?: number };
    const stars = typeof json.stargazers_count === "number" ? json.stargazers_count : 0;
    const payload = { stars, repo: APP_GITHUB_REPO };
    await setCachedValue(cacheKey, payload, CACHE_TTL_SECONDS);

    return NextResponse.json(payload, {
      headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" },
    });
  } catch {
    return NextResponse.json(
      { stars: null, repo: APP_GITHUB_REPO },
      { status: 200 }
    );
  }
}
