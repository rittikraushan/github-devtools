import { NextResponse } from "next/server";
import { resolveGitHubAuth } from "@/lib/auth";
import { checkRepoCLA, GitHubAPIError } from "@/lib/github";
import { checkRateLimit, parseSafeRepo } from "@/lib/security";

export async function GET(request: Request) {
  const rl = checkRateLimit(request, "cla-check", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const safeRepo = parseSafeRepo(searchParams.get("repo") ?? "");
  if (!safeRepo) {
    return NextResponse.json(
      { error: "Provide a valid repo in owner/repo format." },
      { status: 400 }
    );
  }

  try {
    const auth = await resolveGitHubAuth(request);
    const result = await checkRepoCLA(safeRepo, auth);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    if (err instanceof GitHubAPIError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "CLA check failed." },
      { status: 500 }
    );
  }
}
