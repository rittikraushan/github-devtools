import { NextResponse } from "next/server";
import { resolveGitHubAuth } from "@/lib/auth";
import { extractGitHubUsername } from "@/lib/parse-github";
import { checkRateLimit, isValidGitHubUsername } from "@/lib/security";
import { MergedPRItem } from "@/lib/types";

interface GQLSearchPRNode {
  number?: number;
  title?: string;
  url?: string;
  createdAt?: string;
  mergedAt?: string | null;
  additions?: number;
  deletions?: number;
  changedFiles?: number;
  comments?: { totalCount: number };
  repository?: {
    nameWithOwner: string;
    url: string;
    stargazerCount: number;
    primaryLanguage: { name: string } | null;
    owner: { login: string; avatarUrl: string };
  };
}

function daysBetween(isoA: string, isoB: string): number {
  const diff = Math.abs(new Date(isoB).getTime() - new Date(isoA).getTime());
  return Math.max(0, Math.round((diff / 86_400_000) * 10) / 10);
}

export async function GET(request: Request) {
  const rl = checkRateLimit(request, "merged-prs", 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down and try again." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSec) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const username = extractGitHubUsername(searchParams.get("username") ?? "");
  const limitParam = Number(searchParams.get("limit") ?? "100");
  const limit = Math.max(1, Math.min(100, Number.isFinite(limitParam) ? limitParam : 100));

  if (!username) {
    return NextResponse.json({ error: "Query param `username` is required." }, { status: 400 });
  }
  if (!isValidGitHubUsername(username)) {
    return NextResponse.json({ error: "Invalid GitHub username format." }, { status: 400 });
  }

  const auth = await resolveGitHubAuth(request);
  if (auth.source !== "oauth" || !auth.token) {
    return NextResponse.json(
      { error: "Sign in with GitHub to load all merged pull requests." },
      { status: 401 }
    );
  }

  try {
    const query = `query ($q: String!, $first: Int!) {
      search(query: $q, type: ISSUE, first: $first) {
        issueCount
        nodes {
          ... on PullRequest {
            number
            title
            url
            createdAt
            mergedAt
            additions
            deletions
            changedFiles
            comments { totalCount }
            repository {
              nameWithOwner
              url
              stargazerCount
              primaryLanguage { name }
              owner { login avatarUrl }
            }
          }
        }
      }
    }`;

    const res = await fetch("https://api.github.com/graphql", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${auth.token}`,
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        "User-Agent": "github-devtools-intelligence",
      },
      body: JSON.stringify({
        query,
        variables: {
          q: `author:${username} type:pr is:merged`,
          first: limit,
        },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `GitHub GraphQL error (${res.status}).` },
        { status: res.status }
      );
    }

    const json = (await res.json()) as {
      data?: { search?: { issueCount: number; nodes: GQLSearchPRNode[] } };
    };

    const nodes = json.data?.search?.nodes ?? [];
    const totalCount = json.data?.search?.issueCount ?? nodes.length;

    const prs: MergedPRItem[] = nodes
      .filter((n) => n.number && n.repository && n.title && n.url && n.createdAt)
      .map((n) => {
        const repo = n.repository!;
        const mergedAt = n.mergedAt || n.createdAt!;
        return {
          number: n.number!,
          title: n.title!,
          repoFullName: repo.nameWithOwner,
          repoStars: repo.stargazerCount,
          repoLanguage: repo.primaryLanguage?.name ?? null,
          repoUrl: repo.url,
          htmlUrl: n.url!,
          createdAt: n.createdAt!,
          mergedAt,
          daysToMerge: daysBetween(n.createdAt!, mergedAt),
          additions: n.additions ?? 0,
          deletions: n.deletions ?? 0,
          changedFiles: n.changedFiles ?? 0,
          commentsCount: n.comments?.totalCount ?? 0,
          ownerAvatarUrl: repo.owner.avatarUrl,
          isExternal: repo.owner.login.toLowerCase() !== username.toLowerCase(),
        };
      })
      .sort((a, b) => b.repoStars - a.repoStars);

    return NextResponse.json(
      { prs, totalCount },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Failed to load merged PRs." },
      { status: 500 }
    );
  }
}
