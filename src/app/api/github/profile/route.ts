import { NextResponse } from "next/server";
import { resolveGitHubAuth, SESSION_COOKIE_NAME } from "@/lib/auth";
import { fetchProfileData, GitHubAPIError } from "@/lib/github";
import { extractGitHubUsername } from "@/lib/parse-github";
import { checkRateLimit, isValidGitHubUsername } from "@/lib/security";

export async function GET(request: Request) {
  const rl = checkRateLimit(request, "profile", 30, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const username = extractGitHubUsername(searchParams.get("username") ?? "");
  const requestedRefresh = searchParams.get("refresh") === "1";

  if (!username) {
    return NextResponse.json({ error: "Query param `username` is required." }, { status: 400 });
  }
  if (!isValidGitHubUsername(username)) {
    return NextResponse.json({ error: "Invalid GitHub username format." }, { status: 400 });
  }

  try {
    const auth = await resolveGitHubAuth(request);
    // Only allow forced cache bypass with a stricter limit for unauthenticated visitors
    let forceRefresh = false;
    if (requestedRefresh) {
      if (auth.source === "oauth") {
        forceRefresh = true;
      } else {
        const refreshRl = checkRateLimit(request, "profile-refresh", 3, 60_000);
        forceRefresh = refreshRl.allowed;
      }
    }
    const data = await fetchProfileData(username, auth, { forceRefresh });
    return NextResponse.json(data, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    if (err instanceof GitHubAPIError) {
      const res = NextResponse.json({ error: err.message }, { status: err.status });
      if (err.status === 401) {
        res.cookies.delete(SESSION_COOKIE_NAME);
      }
      return res;
    }
    return NextResponse.json(
      { error: "Failed to fetch GitHub profile." },
      { status: 500 }
    );
  }
}
