import { NextResponse } from "next/server";
import { resolveGitHubAuth } from "@/lib/auth";
import { fetchPRHealth, GitHubAPIError } from "@/lib/github";
import { extractGitHubUsername } from "@/lib/parse-github";
import { checkRateLimit, isValidGitHubUsername } from "@/lib/security";

export async function GET(request: Request) {
  const rl = checkRateLimit(request, "pr-health", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const username = extractGitHubUsername(searchParams.get("username") ?? "");

  if (!username) {
    return NextResponse.json({ error: "Query param `username` is required." }, { status: 400 });
  }
  if (!isValidGitHubUsername(username)) {
    return NextResponse.json({ error: "Invalid GitHub username format." }, { status: 400 });
  }

  try {
    const auth = await resolveGitHubAuth(request);
    const data = await fetchPRHealth(username, auth);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof GitHubAPIError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to analyze PR health." },
      { status: 500 }
    );
  }
}
