import { NextResponse } from "next/server";
import { resolveGitHubAuth } from "@/lib/auth";
import { fetchRepoHealth, GitHubAPIError } from "@/lib/github";
import { checkRateLimit, parseSafeRepo } from "@/lib/security";

export async function GET(request: Request) {
  const rl = checkRateLimit(request, "repo-health", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const repo = parseSafeRepo(searchParams.get("repo") ?? "");

  if (!repo) {
    return NextResponse.json(
      { error: "Provide a valid repo in owner/repo format." },
      { status: 400 }
    );
  }

  try {
    const auth = await resolveGitHubAuth(request);
    const data = await fetchRepoHealth(repo, auth);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof GitHubAPIError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to fetch repository health." },
      { status: 500 }
    );
  }
}
