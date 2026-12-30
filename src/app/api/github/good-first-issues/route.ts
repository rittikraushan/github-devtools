import { NextResponse } from "next/server";
import { resolveGitHubAuth } from "@/lib/auth";
import { fetchGoodFirstIssues, GitHubAPIError } from "@/lib/github";
import {
  checkRateLimit,
  parseSafeRepo,
  sanitizeLanguage,
  sanitizeSearchQuery,
} from "@/lib/security";

export async function GET(request: Request) {
  const rl = checkRateLimit(request, "good-first-issues", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const rawRepo = searchParams.get("repo")?.trim();
  const repo = rawRepo ? parseSafeRepo(rawRepo) ?? undefined : undefined;
  if (rawRepo && !repo) {
    return NextResponse.json(
      { error: "Provide a valid repo in owner/repo format." },
      { status: 400 }
    );
  }
  const language = sanitizeLanguage(searchParams.get("language"));
  const query = sanitizeSearchQuery(searchParams.get("q"));
  const sortParam = searchParams.get("sort");
  const sort =
    sortParam === "created" || sortParam === "comments" || sortParam === "updated"
      ? sortParam
      : "updated";
  const pageParam = Number(searchParams.get("page") ?? "1");
  const page = Number.isFinite(pageParam) && pageParam >= 1 ? Math.floor(pageParam) : 1;

  try {
    const auth = await resolveGitHubAuth(request);
    const data = await fetchGoodFirstIssues({ language, query, repo, sort, page }, auth);
    return NextResponse.json(data, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof GitHubAPIError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Failed to fetch good first issues." },
      { status: 500 }
    );
  }
}
