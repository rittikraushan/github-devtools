import {
  CLACheckResult,
  CIStatus,
  CommitTimingInsight,
  ContributionDay,
  GoodFirstIssueItem,
  GoodFirstIssuesPayload,
  LanguageStat,
  MaintainerQuote,
  MergedPRItem,
  OpenPRHealthItem,
  OrgItem,
  PRHealthPayload,
  ProfilePayload,
  RankInfo,
  RateLimitInfo,
  RepoCard,
  RepoHealthPayload,
  StreakStats,
  TrophyItem,
} from "./types";
import { getCachedValue, setCachedValue } from "./store";
import { parseSafeRepo, sanitizeLanguage, sanitizeSearchQuery } from "./security";

const GITHUB_API = "https://api.github.com";
const GITHUB_GRAPHQL = "https://api.github.com/graphql";

// Official GitHub Linguist colors for popular languages
const LANGUAGE_COLORS: Record<string, string> = {
  TypeScript: "#3178c6",
  JavaScript: "#f1e05a",
  Python: "#3572a5",
  Go: "#00add8",
  Rust: "#dea584",
  Java: "#b07219",
  "C++": "#f34b7d",
  C: "#555555",
  "C#": "#178600",
  Ruby: "#701516",
  PHP: "#4f5d95",
  Swift: "#f05138",
  Kotlin: "#a97bff",
  HTML: "#e34c26",
  CSS: "#563d7c",
  SCSS: "#c6538c",
  Shell: "#89e051",
  Bash: "#89e051",
  PowerShell: "#012456",
  Dart: "#00b4ab",
  Vue: "#41b883",
  Svelte: "#ff3e00",
  SQL: "#e38c00",
  "Jupyter Notebook": "#da5b0b",
  Scala: "#c22d40",
  R: "#198ce7",
  Lua: "#000080",
  Perl: "#0298c3",
  Elixir: "#6e4a7e",
  Haskell: "#5e5086",
  Clojure: "#db5855",
  Zig: "#ec915c",
  ObjectiveC: "#438eff",
  "Objective-C": "#438eff",
  Assembly: "#6e4c13",
  Dockerfile: "#384d54",
  Makefile: "#427819",
  GraphQL: "#e10098",
  Solidity: "#aa6746",
  Astro: "#ff5a03",
  MDX: "#fcb32c",
  MATLAB: "#e16737",
};

const FALLBACK_PALETTE = [
  "#0ea5e9",
  "#14b8a6",
  "#f97316",
  "#ec4899",
  "#8b5cf6",
  "#84cc16",
  "#06b6d4",
  "#ef4444",
  "#eab308",
  "#6366f1",
  "#10b981",
  "#d946ef",
  "#64748b",
  "#f43f5e",
];

function getLanguageColor(name: string, usedColors: Set<string>): string {
  const known = LANGUAGE_COLORS[name];
  if (known) {
    usedColors.add(known.toLowerCase());
    return known;
  }
  const available = FALLBACK_PALETTE.filter((c) => !usedColors.has(c.toLowerCase()));
  const pool = available.length > 0 ? available : FALLBACK_PALETTE;
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }
  const picked = pool[hash % pool.length];
  usedColors.add(picked.toLowerCase());
  return picked;
}

export interface AuthContext {
  token: string | null;
  source: "oauth" | "pat" | "server-token" | "anonymous";
}

class GitHubAPIError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export { GitHubAPIError };

function makeRateLimitTracker(auth: AuthContext) {
  const info: RateLimitInfo = {
    limit: auth.token ? 5000 : 60,
    remaining: auth.token ? 5000 : 60,
    resetAt: new Date(Date.now() + 3600_000).toISOString(),
    authenticated: Boolean(auth.token),
    source: auth.source,
  };

  const update = (res: Response) => {
    const limit = Number(res.headers.get("x-ratelimit-limit"));
    const remaining = Number(res.headers.get("x-ratelimit-remaining"));
    const reset = Number(res.headers.get("x-ratelimit-reset"));
    if (Number.isFinite(limit) && limit > 0) info.limit = limit;
    if (Number.isFinite(remaining) && remaining >= 0) info.remaining = remaining;
    if (Number.isFinite(reset) && reset > 0) info.resetAt = new Date(reset * 1000).toISOString();
  };

  return { info, update };
}

function buildHeaders(auth: AuthContext, extra?: Record<string, string>): HeadersInit {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "User-Agent": "github-devtools-intelligence",
    "X-GitHub-Api-Version": "2022-11-28",
    ...extra,
  };
  if (auth.token) {
    headers.Authorization = `Bearer ${auth.token}`;
  }
  return headers;
}

async function ghFetch<T>(
  path: string,
  auth: AuthContext,
  tracker: ReturnType<typeof makeRateLimitTracker>,
  extraHeaders?: Record<string, string>
): Promise<T> {
  const url = path.startsWith("http") ? path : `${GITHUB_API}${path}`;
  if (!url.startsWith(`${GITHUB_API}/`)) {
    throw new GitHubAPIError("Blocked invalid upstream URL.", 400);
  }
  const res = await fetch(url, {
    headers: buildHeaders(auth, extraHeaders),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  tracker.update(res);

  if (!res.ok) {
    if (res.status === 404) {
      throw new GitHubAPIError("We couldn't find that user or repository on GitHub.", 404);
    }
    if (res.status === 403 && res.headers.get("x-ratelimit-remaining") === "0") {
      const reset = new Date(tracker.info.resetAt).toLocaleTimeString();
      throw new GitHubAPIError(
        `GitHub API limit reached. Resets at ${reset}. Sign in with GitHub to continue with your own 5,000 req/hr quota.`,
        429
      );
    }
    if (res.status === 403) {
      throw new GitHubAPIError(
        "GitHub temporarily restricted this request. Please wait a moment and try again.",
        403
      );
    }
    if (res.status === 401) {
      throw new GitHubAPIError(
        "Your GitHub session expired or is unavailable. Please sign in again.",
        401
      );
    }
    if (res.status === 422) {
      throw new GitHubAPIError(
        "Invalid search query or username. Please check your input and try again.",
        422
      );
    }
    if (res.status >= 500) {
      throw new GitHubAPIError(
        "GitHub is experiencing temporary issues. Please try again shortly.",
        res.status
      );
    }
    throw new GitHubAPIError(
      "Could not load data from GitHub right now. Please try again.",
      res.status
    );
  }
  return res.json() as Promise<T>;
}

async function ghGraphQL<T>(
  query: string,
  variables: Record<string, unknown>,
  auth: AuthContext,
  tracker: ReturnType<typeof makeRateLimitTracker>
): Promise<T | null> {
  if (!auth.token) return null;
  const res = await fetch(GITHUB_GRAPHQL, {
    method: "POST",
    headers: buildHeaders(auth, { "Content-Type": "application/json" }),
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
  tracker.update(res);
  if (!res.ok) return null;
  const json = (await res.json()) as { data?: T; errors?: unknown[] };
  if (!json.data) return null;
  return json.data;
}

function isLikelyAutomatedReview(body: string): boolean {
  const lower = body.toLowerCase();
  return (
    lower.includes("reviewed via **") ||
    lower.includes("reviewed via gemini") ||
    lower.includes("review: approved reviewer:") ||
    lower.includes("summary by coderabbit") ||
    lower.includes("generated by copilot") ||
    lower.includes("automated review") ||
    (lower.includes("model:") && lower.includes("commit:"))
  );
}

function cleanQuoteText(raw: string, maxLen = 260): string {
  let text = raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1") // [label](url) -> label
    .replace(/```[\s\S]*?```/g, " ") // remove code fences
    .replace(/`([^`]+)`/g, "$1") // inline code -> plain text
    .replace(/\*\*([^*]+)\*\*/g, "$1") // **bold** -> bold
    .replace(/\*([^*]+)\*/g, "$1") // *italic* -> italic
    .replace(/__([^_]+)__/g, "$1") // __bold__ -> bold
    .replace(/^#+\s*/gm, "") // headings
    .replace(/^>\s*/gm, "") // blockquotes
    .replace(/\s+/g, " ")
    .trim();

  if (text.length > maxLen) {
    const cut = text.slice(0, maxLen);
    const lastSpace = cut.lastIndexOf(" ");
    text = `${(lastSpace > 40 ? cut.slice(0, lastSpace) : cut).trimEnd()}…`;
  }
  return text;
}

function isBotLogin(login: string): boolean {
  const l = login.toLowerCase();
  return (
    l.endsWith("[bot]") ||
    l.endsWith("-bot") ||
    l === "dependabot" ||
    l === "renovate" ||
    l === "codecov" ||
    l === "vercel" ||
    l === "netlify" ||
    l === "github-actions" ||
    l === "cla-assistant" ||
    l === "easycla" ||
    l === "coderabbitai"
  );
}

function daysBetween(isoA: string, isoB: string): number {
  const diff = Math.abs(new Date(isoB).getTime() - new Date(isoA).getTime());
  return Math.max(0, Math.round((diff / 86_400_000) * 10) / 10);
}

function hoursBetween(isoA: string, isoB: string): number {
  const diff = Math.abs(new Date(isoB).getTime() - new Date(isoA).getTime());
  return Math.max(0, Math.round((diff / 3_600_000) * 10) / 10);
}

function formatDateUTC(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "UTC",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}

function addCalendarDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

function calendarDayDiff(dateA: string, dateB: string): number {
  const [ya, ma, da] = dateA.split("-").map(Number);
  const [yb, mb, db] = dateB.split("-").map(Number);
  return Math.round(
    (Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86_400_000
  );
}

function computeStreaks(
  days: ContributionDay[],
  source: "graphql" | "events-estimate",
  calendarTotalOverride?: number
): StreakStats {
  const todayUTC = formatDateUTC(new Date());
  const yesterdayUTC = addCalendarDays(todayUTC, -1);

  // Deduplicate/sum by date and ignore any future dates beyond today (UTC)
  const countByDate = new Map<string, number>();
  for (const d of days) {
    if (!d.date || d.date > todayUTC) continue;
    countByDate.set(d.date, (countByDate.get(d.date) ?? 0) + d.count);
  }

  const sortedDates = Array.from(countByDate.keys()).sort((a, b) => a.localeCompare(b));
  let totalContributions = 0;
  let totalActiveDays = 0;

  let longest = 0;
  let longestStart: string | null = null;
  let longestEnd: string | null = null;

  let run = 0;
  let runStart: string | null = null;
  let prevActiveDate: string | null = null;

  for (const date of sortedDates) {
    const count = countByDate.get(date) ?? 0;
    totalContributions += count;
    if (count > 0) {
      totalActiveDays += 1;
      if (prevActiveDate && calendarDayDiff(prevActiveDate, date) === 1) {
        run += 1;
      } else {
        run = 1;
        runStart = date;
      }
      prevActiveDate = date;
      if (run >= longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = date;
      }
    } else {
      run = 0;
      runStart = null;
      prevActiveDate = null;
    }
  }

  // Current streak anchored to UTC today (allow today=0 if yesterday>0)
  let current = 0;
  let currentStart: string | null = null;
  let currentEnd: string | null = null;

  let cursor: string | null = null;
  if ((countByDate.get(todayUTC) ?? 0) > 0) {
    cursor = todayUTC;
  } else if ((countByDate.get(yesterdayUTC) ?? 0) > 0) {
    cursor = yesterdayUTC;
  }

  while (cursor && (countByDate.get(cursor) ?? 0) > 0) {
    if (currentEnd === null) currentEnd = cursor;
    currentStart = cursor;
    current += 1;
    cursor = addCalendarDays(cursor, -1);
  }

  return {
    current,
    longest,
    totalActiveDays,
    currentStart,
    currentEnd,
    longestStart,
    longestEnd,
    totalContributions:
      typeof calendarTotalOverride === "number" ? calendarTotalOverride : totalContributions,
    source,
  };
}

function computeRank(params: {
  totalStars: number;
  totalCommits: number;
  mergedPRs: number;
  followers: number;
  totalReviews: number;
  longestStreak: number;
}): RankInfo {
  const { totalStars, totalCommits, mergedPRs, followers, totalReviews, longestStreak } = params;
  const scoreRaw =
    Math.min(28, Math.log10(totalStars + 1) * 9) +
    Math.min(22, Math.log10(totalCommits + 1) * 7.2) +
    Math.min(20, Math.log10(mergedPRs + 1) * 9.5) +
    Math.min(12, Math.log10(followers + 1) * 5) +
    Math.min(10, Math.log10(totalReviews + 1) * 6) +
    Math.min(8, Math.log10(longestStreak + 1) * 4.5);

  const score = Math.round(Math.min(100, scoreRaw));
  if (score >= 88) return { grade: "S+", score, percentileLabel: "Top 1%" };
  if (score >= 78) return { grade: "S", score, percentileLabel: "Top 5%" };
  if (score >= 68) return { grade: "A+", score, percentileLabel: "Top 12%" };
  if (score >= 56) return { grade: "A", score, percentileLabel: "Top 25%" };
  if (score >= 44) return { grade: "B+", score, percentileLabel: "Top 40%" };
  if (score >= 30) return { grade: "B", score, percentileLabel: "Active" };
  return { grade: "C", score, percentileLabel: "Rising" };
}

function buildTrophies(params: {
  totalStars: number;
  totalCommits: number;
  mergedPRs: number;
  longestStreak: number;
  followers: number;
  publicRepos: number;
  externalReposContributed: number;
  languagesCount: number;
}): TrophyItem[] {
  const items: TrophyItem[] = [
    {
      id: "stars",
      title: "Star Collector",
      tier:
        params.totalStars >= 500
          ? "S"
          : params.totalStars >= 100
          ? "A"
          : params.totalStars >= 15
          ? "B"
          : "C",
      detail: `${params.totalStars.toLocaleString()} own repo stars`,
      unlocked: params.totalStars >= 1,
    },
    {
      id: "commits",
      title: "Commit Engine",
      tier:
        params.totalCommits >= 1500
          ? "S"
          : params.totalCommits >= 500
          ? "A"
          : params.totalCommits >= 100
          ? "B"
          : "C",
      detail: `${params.totalCommits.toLocaleString()} commits tracked`,
      unlocked: params.totalCommits >= 1,
    },
    {
      id: "prs",
      title: "PR Closer",
      tier:
        params.mergedPRs >= 100
          ? "S"
          : params.mergedPRs >= 30
          ? "A"
          : params.mergedPRs >= 5
          ? "B"
          : "C",
      detail: `${params.mergedPRs.toLocaleString()} merged PRs`,
      unlocked: params.mergedPRs >= 1,
    },
    {
      id: "streak",
      title: "Streak Builder",
      tier:
        params.longestStreak >= 100
          ? "S"
          : params.longestStreak >= 30
          ? "A"
          : params.longestStreak >= 7
          ? "B"
          : "C",
      detail: `${params.longestStreak} day longest streak`,
      unlocked: params.longestStreak >= 2,
    },
    {
      id: "oss",
      title: "External OSS",
      tier:
        params.externalReposContributed >= 15
          ? "S"
          : params.externalReposContributed >= 5
          ? "A"
          : params.externalReposContributed >= 1
          ? "B"
          : "C",
      detail: `${params.externalReposContributed} external repos`,
      unlocked: params.externalReposContributed >= 1,
    },
    {
      id: "polyglot",
      title: "Polyglot",
      tier:
        params.languagesCount >= 8
          ? "S"
          : params.languagesCount >= 5
          ? "A"
          : params.languagesCount >= 3
          ? "B"
          : "C",
      detail: `${params.languagesCount} languages used`,
      unlocked: params.languagesCount >= 2,
    },
    {
      id: "followers",
      title: "Community Pull",
      tier:
        params.followers >= 500
          ? "S"
          : params.followers >= 100
          ? "A"
          : params.followers >= 20
          ? "B"
          : "C",
      detail: `${params.followers.toLocaleString()} followers`,
      unlocked: params.followers >= 1,
    },
    {
      id: "repos",
      title: "Builder Ship",
      tier:
        params.publicRepos >= 50
          ? "S"
          : params.publicRepos >= 20
          ? "A"
          : params.publicRepos >= 8
          ? "B"
          : "C",
      detail: `${params.publicRepos} public repos`,
      unlocked: params.publicRepos >= 1,
    },
  ];
  return items;
}

function buildCommitTimingFromEvents(
  events: Array<{ type: string; created_at: string; payload?: { commits?: unknown[] } }>
): CommitTimingInsight {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const dayCounts = new Array<number>(7).fill(0);
  const hourCounts = new Array<number>(24).fill(0);
  let sampleSize = 0;

  for (const ev of events) {
    if (!ev.created_at) continue;
    const weight = ev.type === "PushEvent" ? Math.max(1, ev.payload?.commits?.length ?? 1) : 1;
    const dt = new Date(ev.created_at);
    dayCounts[dt.getUTCDay()] += weight;
    hourCounts[dt.getUTCHours()] += weight;
    sampleSize += weight;
  }

  let peakDayIdx = 0;
  for (let i = 1; i < 7; i++) {
    if (dayCounts[i] > dayCounts[peakDayIdx]) peakDayIdx = i;
  }
  let peakHourUtc = 0;
  for (let i = 1; i < 24; i++) {
    if (hourCounts[i] > hourCounts[peakHourUtc]) peakHourUtc = i;
  }

  return {
    byDayOfWeek: days.map((day, idx) => ({ day, count: dayCounts[idx] })),
    byHourUtc: hourCounts.map((count, hour) => ({ hour, count })),
    peakDay: days[peakDayIdx],
    peakHourUtc,
    sampleSize,
  };
}

function buildHeatmapFromEvents(
  events: Array<{ type: string; created_at: string; payload?: { commits?: unknown[] } }>
): ContributionDay[] {
  const countsByDate = new Map<string, number>();
  for (const ev of events) {
    if (!ev.created_at) continue;
    const day = formatDateUTC(ev.created_at);
    const weight = ev.type === "PushEvent" ? Math.max(1, ev.payload?.commits?.length ?? 1) : 1;
    countsByDate.set(day, (countsByDate.get(day) ?? 0) + weight);
  }

  const days: ContributionDay[] = [];
  const todayUTC = formatDateUTC(new Date());
  const maxDays = 140; // last 20 weeks for unauthenticated events fallback
  for (let i = maxDays - 1; i >= 0; i--) {
    const key = addCalendarDays(todayUTC, -i);
    const count = countsByDate.get(key) ?? 0;
    const level: 0 | 1 | 2 | 3 | 4 =
      count === 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 9 ? 3 : 4;
    days.push({ date: key, count, level });
  }
  return days;
}

interface RawGitHubUser {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  company: string | null;
  location: string | null;
  blog: string | null;
  twitter_username: string | null;
  email: string | null;
  hireable: boolean | null;
  followers: number;
  following: number;
  public_repos: number;
  public_gists: number;
  created_at: string;
  html_url: string;
}

interface RawGitHubRepo {
  name: string;
  full_name: string;
  owner: { login: string; avatar_url: string };
  description: string | null;
  html_url: string;
  language: string | null;
  stargazers_count: number;
  forks_count: number;
  open_issues_count: number;
  watchers_count: number;
  topics?: string[];
  license: { spdx_id?: string; name?: string } | null;
  pushed_at: string;
  updated_at: string;
  created_at: string;
  fork: boolean;
  archived: boolean;
  homepage: string | null;
  default_branch: string;
}

interface RawGitHubOrg {
  login: string;
  avatar_url: string;
  description: string | null;
}

interface RawSearchIssues {
  total_count: number;
  items: Array<{
    id: number;
    number: number;
    title: string;
    html_url: string;
    repository_url: string;
    created_at: string;
    updated_at: string;
    closed_at: string | null;
    comments: number;
    draft?: boolean;
    assignee?: unknown;
    labels: Array<{ name: string }>;
    pull_request?: { merged_at?: string | null; html_url?: string };
  }>;
}

interface GraphQLUserContribution {
  user: {
    sponsors?: { totalCount: number };
    sponsoring?: { totalCount: number };
    status?: { message: string | null } | null;
    pinnedItems?: {
      nodes: Array<{
        name: string;
        nameWithOwner: string;
        owner: { login: string };
        description: string | null;
        url: string;
        primaryLanguage: { name: string; color: string } | null;
        stargazerCount: number;
        forkCount: number;
        issues: { totalCount: number };
        watchers: { totalCount: number };
        pushedAt: string;
        updatedAt: string;
        isFork: boolean;
        isArchived: boolean;
        homepageUrl: string | null;
        defaultBranchRef: { name: string } | null;
        licenseInfo: { spdxId: string | null } | null;
        repositoryTopics: { nodes: Array<{ topic: { name: string } }> };
      }>;
    };
    contributionsCollection: {
      totalCommitContributions: number;
      totalPullRequestContributions: number;
      totalPullRequestReviewContributions: number;
      totalIssueContributions: number;
      restrictedContributionsCount: number;
      contributionCalendar: {
        totalContributions: number;
        weeks: Array<{
          contributionDays: Array<{
            date: string;
            contributionCount: number;
            contributionLevel: string;
          }>;
        }>;
      };
    };
  } | null;
}

export async function fetchProfileData(
  rawUsername: string,
  auth: AuthContext,
  options?: { forceRefresh?: boolean; skipIncrementView?: boolean }
): Promise<ProfilePayload> {
  const username = rawUsername.trim();
  const cacheKey = `profile:v11:${username.toLowerCase()}:${auth.token ? "auth" : "anon"}`;

  if (!options?.forceRefresh) {
    const cached = await getCachedValue<ProfilePayload>(cacheKey);
    if (cached) {
      return {
        ...cached,
        cached: true,
      };
    }
  }

  const tracker = makeRateLimitTracker(auth);
  const warnings: string[] = [];

  // Core parallel fetches
  const [userRaw, reposRaw, orgsRaw, eventsRaw] = await Promise.all([
    ghFetch<RawGitHubUser>(`/users/${encodeURIComponent(username)}`, auth, tracker),
    ghFetch<RawGitHubRepo[]>(
      `/users/${encodeURIComponent(username)}/repos?per_page=100&sort=updated&type=owner`,
      auth,
      tracker
    ).catch((err) => {
      warnings.push(`Could not load repositories: ${err.message}`);
      return [] as RawGitHubRepo[];
    }),
    ghFetch<RawGitHubOrg[]>(`/users/${encodeURIComponent(username)}/orgs`, auth, tracker).catch(
      () => [] as RawGitHubOrg[]
    ),
    ghFetch<Array<{ type: string; created_at: string; payload?: { commits?: unknown[] } }>>(
      `/users/${encodeURIComponent(username)}/events/public?per_page=100`,
      auth,
      tracker
    ).catch(() => []),
  ]);

  // Search API counts (merged PRs, open PRs, issues) — graceful on rate limits
  const [mergedSearch, openPRSearch, allPRSearch, issuesSearch] = await Promise.all([
    ghFetch<RawSearchIssues>(
      `/search/issues?q=${encodeURIComponent(`author:${userRaw.login} type:pr is:merged`)}&sort=updated&order=desc&per_page=25`,
      auth,
      tracker
    ).catch((err) => {
      warnings.push(`Merged PR search limited: ${err.message}`);
      return null;
    }),
    ghFetch<RawSearchIssues>(
      `/search/issues?q=${encodeURIComponent(`author:${userRaw.login} type:pr is:open`)}&per_page=1`,
      auth,
      tracker
    ).catch(() => null),
    ghFetch<RawSearchIssues>(
      `/search/issues?q=${encodeURIComponent(`author:${userRaw.login} type:pr`)}&per_page=1`,
      auth,
      tracker
    ).catch(() => null),
    ghFetch<RawSearchIssues>(
      `/search/issues?q=${encodeURIComponent(`author:${userRaw.login} type:issue`)}&per_page=1`,
      auth,
      tracker
    ).catch(() => null),
  ]);

  // GraphQL for full year heatmap, exact commit count, reviews, pinned repos & sponsors
  const gqlData = await ghGraphQL<GraphQLUserContribution>(
    `query ($login: String!) {
      user(login: $login) {
        sponsors { totalCount }
        sponsoring { totalCount }
        status { message }
        pinnedItems(first: 6, types: REPOSITORY) {
          nodes {
            ... on Repository {
              name
              nameWithOwner
              owner { login }
              description
              url
              primaryLanguage { name color }
              stargazerCount
              forkCount
              issues(states: OPEN) { totalCount }
              watchers { totalCount }
              pushedAt
              updatedAt
              isFork
              isArchived
              homepageUrl
              defaultBranchRef { name }
              licenseInfo { spdxId }
              repositoryTopics(first: 6) { nodes { topic { name } } }
            }
          }
        }
        contributionsCollection {
          totalCommitContributions
          totalPullRequestContributions
          totalPullRequestReviewContributions
          totalIssueContributions
          restrictedContributionsCount
          contributionCalendar {
            totalContributions
            weeks {
              contributionDays {
                date
                contributionCount
                contributionLevel
              }
            }
          }
        }
      }
    }`,
    { login: userRaw.login },
    auth,
    tracker
  );

  // Build heatmap & streaks
  let heatmap: ContributionDay[] = [];
  let streakSource: "graphql" | "events-estimate" = "events-estimate";

  if (gqlData?.user?.contributionsCollection?.contributionCalendar) {
    streakSource = "graphql";
    const levelMap: Record<string, 0 | 1 | 2 | 3 | 4> = {
      NONE: 0,
      FIRST_QUARTILE: 1,
      SECOND_QUARTILE: 2,
      THIRD_QUARTILE: 3,
      FOURTH_QUARTILE: 4,
    };
    heatmap = gqlData.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) =>
      w.contributionDays.map((d) => ({
        date: d.date,
        count: d.contributionCount,
        level: levelMap[d.contributionLevel] ?? 0,
      }))
    );
  } else {
    heatmap = buildHeatmapFromEvents(eventsRaw);
    warnings.push(
      "Using public GitHub events for heatmap & commit estimate (last ~90 days). Sign in or add a GitHub token for the full 365-day GraphQL contribution calendar & exact commits."
    );
  }

  const gqlCalendar = gqlData?.user?.contributionsCollection?.contributionCalendar;
  const streak = computeStreaks(heatmap, streakSource, gqlCalendar?.totalContributions);

  // Aggregate repo stats
  const ownRepos = reposRaw.filter((r) => !r.fork);
  const ownStars = ownRepos.reduce((sum, r) => sum + r.stargazers_count, 0);
  const totalForks = ownRepos.reduce((sum, r) => sum + r.forks_count, 0);
  const totalWatchers = ownRepos.reduce((sum, r) => sum + r.watchers_count, 0);
  const totalOpenIssuesAcrossRepos = ownRepos.reduce((sum, r) => sum + r.open_issues_count, 0);

  const avgRepoAgeDays =
    ownRepos.length > 0
      ? Math.round(
          ownRepos.reduce((sum, r) => sum + daysBetween(r.created_at, new Date().toISOString()), 0) /
            ownRepos.length
        )
      : 0;

  // Language distribution across own repos (weighted by size proxy via stars+1/count)
  const langBytes = new Map<string, { bytes: number; repoCount: number }>();
  for (const r of ownRepos) {
    if (!r.language) continue;
    const prev = langBytes.get(r.language) ?? { bytes: 0, repoCount: 0 };
    langBytes.set(r.language, {
      bytes: prev.bytes + 1,
      repoCount: prev.repoCount + 1,
    });
  }
  const totalLangUnits = Array.from(langBytes.values()).reduce((s, v) => s + v.bytes, 0) || 1;
  const usedLangColors = new Set<string>(
    Object.values(LANGUAGE_COLORS).map((c) => c.toLowerCase())
  );
  const languages: LanguageStat[] = Array.from(langBytes.entries())
    .map(([name, v]) => ({
      name,
      bytes: v.bytes,
      repoCount: v.repoCount,
      percentage: Math.round((v.bytes / totalLangUnits) * 1000) / 10,
      color: getLanguageColor(name, usedLangColors),
    }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 10);

  // Topics cloud
  const topicCounts = new Map<string, number>();
  for (const r of ownRepos) {
    for (const t of r.topics ?? []) {
      topicCounts.set(t, (topicCounts.get(t) ?? 0) + 1);
    }
  }
  const topicsCloud = Array.from(topicCounts.entries())
    .map(([topic, count]) => ({ topic, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 14);

  // Top repos
  const topRepos: RepoCard[] = [...ownRepos]
    .sort((a, b) => b.stargazers_count - a.stargazers_count)
    .slice(0, 8)
    .map((r) => ({
      name: r.name,
      fullName: r.full_name,
      owner: r.owner.login,
      description: r.description,
      htmlUrl: r.html_url,
      language: r.language,
      stars: r.stargazers_count,
      forks: r.forks_count,
      openIssues: r.open_issues_count,
      watchers: r.watchers_count,
      topics: r.topics ?? [],
      license: r.license?.spdx_id ?? r.license?.name ?? null,
      pushedAt: r.pushed_at,
      updatedAt: r.updated_at,
      isFork: r.fork,
      isArchived: r.archived,
      homepage: r.homepage,
      defaultBranch: r.default_branch,
    }));

  // Pinned repos from GraphQL if available
  const pinnedRepos: RepoCard[] =
    gqlData?.user?.pinnedItems?.nodes?.map((p) => ({
      name: p.name,
      fullName: p.nameWithOwner,
      owner: p.owner.login,
      description: p.description,
      htmlUrl: p.url,
      language: p.primaryLanguage?.name ?? null,
      stars: p.stargazerCount,
      forks: p.forkCount,
      openIssues: p.issues?.totalCount ?? 0,
      watchers: p.watchers?.totalCount ?? 0,
      topics: p.repositoryTopics?.nodes?.map((n) => n.topic.name) ?? [],
      license: p.licenseInfo?.spdxId ?? null,
      pushedAt: p.pushedAt,
      updatedAt: p.updatedAt,
      isFork: p.isFork,
      isArchived: p.isArchived,
      homepage: p.homepageUrl,
      defaultBranch: p.defaultBranchRef?.name ?? "main",
      pinned: true,
    })) ?? [];

  // Enrich top merged PRs (limit calls carefully for unauthenticated users)
  const mergedCandidates = (mergedSearch?.items ?? []).slice(0, auth.token ? 20 : 5);
  const repoCache = new Map<string, { stars: number; language: string | null; ownerAvatar: string; url: string }>();

  const mergedPRs: MergedPRItem[] = [];
  const maintainerQuotes: MaintainerQuote[] = [];
  const seenQuoteAuthors = new Set<string>();
  let totalAdditionsRecent = 0;
  let totalDeletionsRecent = 0;

  for (const item of mergedCandidates) {
    const repoFullName = item.repository_url.replace(`${GITHUB_API}/repos/`, "");
    const owner = repoFullName.split("/")[0] || "";
    const isExternal = owner.toLowerCase() !== userRaw.login.toLowerCase();

    if (!repoCache.has(repoFullName)) {
      try {
        const repoData = await ghFetch<RawGitHubRepo>(`/repos/${repoFullName}`, auth, tracker);
        repoCache.set(repoFullName, {
          stars: repoData.stargazers_count,
          language: repoData.language,
          ownerAvatar: repoData.owner.avatar_url,
          url: repoData.html_url,
        });
      } catch {
        repoCache.set(repoFullName, {
          stars: 0,
          language: null,
          ownerAvatar: `https://github.com/${owner}.png?size=64`,
          url: `https://github.com/${repoFullName}`,
        });
      }
    }

    const rInfo = repoCache.get(repoFullName)!;
    let additions = 0;
    let deletions = 0;
    let changedFiles = 0;
    let mergedAt = item.pull_request?.merged_at || item.closed_at || item.updated_at;

    if (auth.token || mergedPRs.length < 3) {
      try {
        const prDetail = await ghFetch<{
          additions: number;
          deletions: number;
          changed_files: number;
          merged_at: string | null;
        }>(`/repos/${repoFullName}/pulls/${item.number}`, auth, tracker);
        additions = prDetail.additions ?? 0;
        deletions = prDetail.deletions ?? 0;
        changedFiles = prDetail.changed_files ?? 0;
        if (prDetail.merged_at) mergedAt = prDetail.merged_at;
      } catch {
        // non-fatal
      }
    }

    totalAdditionsRecent += additions;
    totalDeletionsRecent += deletions;

    mergedPRs.push({
      number: item.number,
      title: item.title,
      repoFullName,
      repoStars: rInfo.stars,
      repoLanguage: rInfo.language,
      repoUrl: rInfo.url,
      htmlUrl: item.html_url,
      createdAt: item.created_at,
      mergedAt,
      daysToMerge: daysBetween(item.created_at, mergedAt),
      additions,
      deletions,
      changedFiles,
      commentsCount: item.comments,
      ownerAvatarUrl: rInfo.ownerAvatar,
      isExternal,
    });

    // Fetch real maintainer review/comment quotes for top few PRs
    if (maintainerQuotes.length < 4 && (auth.token || mergedPRs.length <= 2)) {
      try {
        const reviews = await ghFetch<
          Array<{
            body: string | null;
            html_url: string;
            submitted_at: string;
            author_association: string;
            user: { login: string; avatar_url: string } | null;
          }>
        >(`/repos/${repoFullName}/pulls/${item.number}/reviews`, auth, tracker);

        for (const rev of reviews) {
          const author = rev.user?.login ?? "";
          if (
            !rev.body ||
            rev.body.trim().length < 40 ||
            author.toLowerCase() === userRaw.login.toLowerCase() ||
            seenQuoteAuthors.has(author.toLowerCase()) ||
            isBotLogin(author) ||
            isLikelyAutomatedReview(rev.body)
          ) {
            continue;
          }
          const cleanedBody = cleanQuoteText(rev.body, 260);
          if (cleanedBody.length < 40) continue;
          const assoc = rev.author_association || "";
          if (["OWNER", "MEMBER", "COLLABORATOR", "CONTRIBUTOR"].includes(assoc) || reviews.length <= 3) {
            seenQuoteAuthors.add(author.toLowerCase());
            maintainerQuotes.push({
              author,
              authorAvatarUrl: rev.user?.avatar_url ?? "",
              authorAssociation: assoc,
              body: cleanedBody,
              repoFullName,
              prNumber: item.number,
              prUrl: item.html_url,
              commentUrl: rev.html_url,
              createdAt: rev.submitted_at,
            });
            break;
          }
        }
      } catch {
        // non-fatal
      }
    }
  }

  // Sort merged PRs by repo stars descending so best contributions stand out
  mergedPRs.sort((a, b) => b.repoStars - a.repoStars);

  // Recent releases across top 3 own repos
  const recentReleases: ProfilePayload["extra"]["recentReleases"] = [];
  for (const repo of topRepos.slice(0, auth.token ? 4 : 2)) {
    try {
      const rels = await ghFetch<
        Array<{ tag_name: string; name: string | null; published_at: string; html_url: string }>
      >(`/repos/${repo.fullName}/releases?per_page=2`, auth, tracker);
      for (const rel of rels) {
        recentReleases.push({
          repoFullName: repo.fullName,
          tagName: rel.tag_name,
          name: rel.name || rel.tag_name,
          publishedAt: rel.published_at,
          htmlUrl: rel.html_url,
        });
      }
    } catch {
      // non-fatal
    }
  }
  recentReleases.sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

  // External repos contributed & combined stars
  const externalRepoMap = new Map<string, number>();
  for (const pr of mergedPRs) {
    if (pr.isExternal) {
      externalRepoMap.set(pr.repoFullName, pr.repoStars);
    }
  }
  const combinedExternalStars = Array.from(externalRepoMap.values()).reduce((s, v) => s + v, 0);
  const combinedAllStars = ownStars + combinedExternalStars;

  // Commits calculation
  let totalCommits = 0;
  let commitsSource: "graphql" | "search-api" | "events" = "events";
  if (gqlData?.user?.contributionsCollection) {
    totalCommits =
      gqlData.user.contributionsCollection.totalCommitContributions +
      (gqlData.user.contributionsCollection.restrictedContributionsCount ?? 0);
    commitsSource = "graphql";
  } else {
    totalCommits = eventsRaw.reduce(
      (sum, ev) => (ev.type === "PushEvent" ? sum + Math.max(1, ev.payload?.commits?.length ?? 1) : sum),
      0
    );
    commitsSource = "events";
  }

  const mergedCount = mergedSearch?.total_count ?? mergedPRs.length;
  const openCount = openPRSearch?.total_count ?? 0;
  const totalPRs = allPRSearch?.total_count ?? mergedCount + openCount;
  const closedUnmerged = Math.max(0, totalPRs - mergedCount - openCount);
  const mergeRate = totalPRs > 0 ? Math.round((mergedCount / Math.max(1, totalPRs - openCount)) * 100) : 0;
  const avgDaysToMerge =
    mergedPRs.length > 0
      ? Math.round((mergedPRs.reduce((s, p) => s + p.daysToMerge, 0) / mergedPRs.length) * 10) / 10
      : 0;
  const totalReviews = gqlData?.user?.contributionsCollection?.totalPullRequestReviewContributions ?? 0;
  const totalIssuesOpened =
    gqlData?.user?.contributionsCollection?.totalIssueContributions ?? issuesSearch?.total_count ?? 0;

  const rank = computeRank({
    totalStars: combinedAllStars,
    totalCommits,
    mergedPRs: mergedCount,
    followers: userRaw.followers,
    totalReviews,
    longestStreak: streak.longest,
  });

  const trophies = buildTrophies({
    totalStars: ownStars,
    totalCommits,
    mergedPRs: mergedCount,
    longestStreak: streak.longest,
    followers: userRaw.followers,
    publicRepos: userRaw.public_repos,
    externalReposContributed: externalRepoMap.size,
    languagesCount: languages.length,
  });

  const orgs: OrgItem[] = orgsRaw.map((o) => ({
    login: o.login,
    avatarUrl: o.avatar_url,
    description: o.description,
    url: `https://github.com/${o.login}`,
  }));

  const commitTiming = buildCommitTimingFromEvents(eventsRaw);

  const payload: ProfilePayload = {
    user: {
      login: userRaw.login,
      name: userRaw.name,
      avatarUrl: userRaw.avatar_url,
      bio: userRaw.bio,
      company: userRaw.company,
      location: userRaw.location,
      blog: userRaw.blog,
      twitterUsername: userRaw.twitter_username,
      email: userRaw.email,
      hireable: userRaw.hireable,
      followers: userRaw.followers,
      following: userRaw.following,
      publicRepos: userRaw.public_repos,
      publicGists: userRaw.public_gists,
      createdAt: userRaw.created_at,
      htmlUrl: userRaw.html_url,
      sponsorsCount: gqlData?.user?.sponsors?.totalCount,
      sponsoringCount: gqlData?.user?.sponsoring?.totalCount,
      statusMessage: gqlData?.user?.status?.message ?? null,
    },
    stats: {
      totalStars: ownStars,
      combinedStarsWithContribs: combinedAllStars,
      totalCommits,
      commitsSource,
      totalPRs,
      mergedPRs: mergedCount,
      openPRs: openCount,
      closedPRsUnmerged: closedUnmerged,
      totalIssuesOpened,
      totalReviews,
      mergeRate,
      avgDaysToMerge,
      followers: userRaw.followers,
      rank,
    },
    streak,
    heatmap,
    languages,
    trophies,
    orgs,
    topRepos,
    pinnedRepos,
    mergedPRs,
    maintainerQuotes,
    extra: {
      commitTiming,
      externalReposContributed: externalRepoMap.size,
      combinedExternalStars,
      ownStars,
      combinedAllStars,
      totalForks,
      totalWatchers,
      totalOpenIssuesAcrossRepos,
      avgRepoAgeDays,
      recentReleases: recentReleases.slice(0, 6),
      codeVelocity: {
        totalAdditionsRecent,
        totalDeletionsRecent,
        netLinesRecent: totalAdditionsRecent - totalDeletionsRecent,
        samplePRs: mergedPRs.length,
      },
      topicsCloud,
    },
    rateLimit: tracker.info,
    fetchedAt: new Date().toISOString(),
    cached: false,
    warnings,
  };

  await setCachedValue(cacheKey, payload, auth.token ? 300 : 600);
  return payload;
}

export async function fetchPRHealth(
  rawUsername: string,
  auth: AuthContext
): Promise<PRHealthPayload> {
  const username = rawUsername.trim();
  const tracker = makeRateLimitTracker(auth);
  const warnings: string[] = [];

  const search = await ghFetch<RawSearchIssues>(
    `/search/issues?q=${encodeURIComponent(`author:${username} type:pr is:open`)}&sort=updated&order=asc&per_page=20`,
    auth,
    tracker
  );

  const limitCount = auth.token ? 12 : 6;
  const items = search.items.slice(0, limitCount);
  if (search.items.length > limitCount) {
    warnings.push(
      `Showing detailed health for ${limitCount} of ${search.total_count} open PRs to respect rate limits. Add a GitHub token to inspect more.`
    );
  }

  const prs: OpenPRHealthItem[] = [];
  const repoStarCache = new Map<string, number>();

  for (const item of items) {
    const repoFullName = item.repository_url.replace(`${GITHUB_API}/repos/`, "");
    const key = `${repoFullName}#${item.number}`;
    const nowIso = new Date().toISOString();
    const daysOpen = daysBetween(item.created_at, nowIso);

    let repoStars = repoStarCache.get(repoFullName) ?? 0;
    if (!repoStarCache.has(repoFullName)) {
      try {
        const repoData = await ghFetch<RawGitHubRepo>(`/repos/${repoFullName}`, auth, tracker);
        repoStars = repoData.stargazers_count;
        repoStarCache.set(repoFullName, repoStars);
      } catch {
        repoStarCache.set(repoFullName, 0);
      }
    }

    let mergeable: boolean | null = null;
    let mergeableState = "unknown";
    let additions = 0;
    let deletions = 0;
    let changedFiles = 0;
    let headSha = "";
    let draft = Boolean(item.draft);

    try {
      const pr = await ghFetch<{
        mergeable: boolean | null;
        mergeable_state: string;
        additions: number;
        deletions: number;
        changed_files: number;
        draft: boolean;
        head: { sha: string };
      }>(`/repos/${repoFullName}/pulls/${item.number}`, auth, tracker);
      mergeable = pr.mergeable;
      mergeableState = pr.mergeable_state || "unknown";
      additions = pr.additions ?? 0;
      deletions = pr.deletions ?? 0;
      changedFiles = pr.changed_files ?? 0;
      headSha = pr.head?.sha ?? "";
      draft = Boolean(pr.draft);
    } catch {
      // keep defaults
    }

    let reviewsCount = 0;
    let reviewDecision: OpenPRHealthItem["reviewDecision"] = "none";
    let firstReviewAt: string | null = null;
    let lastReviewAt: string | null = null;

    try {
      const reviews = await ghFetch<
        Array<{ state: string; submitted_at: string; user: { login: string } | null }>
      >(`/repos/${repoFullName}/pulls/${item.number}/reviews`, auth, tracker);
      const nonAuthor = reviews.filter(
        (r) => r.user?.login && r.user.login.toLowerCase() !== username.toLowerCase()
      );
      reviewsCount = nonAuthor.length;
      if (nonAuthor.length > 0) {
        firstReviewAt = nonAuthor[0].submitted_at;
        lastReviewAt = nonAuthor[nonAuthor.length - 1].submitted_at;
        const latestState = nonAuthor[nonAuthor.length - 1].state;
        if (latestState === "APPROVED") reviewDecision = "approved";
        else if (latestState === "CHANGES_REQUESTED") reviewDecision = "changes_requested";
        else reviewDecision = "commented";
      } else {
        reviewDecision = "pending";
      }
    } catch {
      reviewDecision = "pending";
    }

    let ciStatus: CIStatus = "unknown";
    let ciSummary = "Unavailable";
    if (headSha) {
      try {
        const combined = await ghFetch<{
          state: string;
          total_count: number;
          statuses: Array<{ state: string; context: string }>;
        }>(`/repos/${repoFullName}/commits/${headSha}/status`, auth, tracker);
        if (combined.total_count > 0) {
          if (combined.state === "success") {
            ciStatus = "success";
            ciSummary = `${combined.total_count} status check(s) passed`;
          } else if (combined.state === "failure" || combined.state === "error") {
            ciStatus = "failure";
            ciSummary = `${combined.statuses.filter((s) => s.state !== "success").length} check(s) failing`;
          } else {
            ciStatus = "pending";
            ciSummary = `${combined.total_count} check(s) running`;
          }
        } else {
          // Check GitHub Actions check-runs
          const runs = await ghFetch<{
            total_count: number;
            check_runs: Array<{ conclusion: string | null; status: string }>;
          }>(`/repos/${repoFullName}/commits/${headSha}/check-runs`, auth, tracker);
          if (runs.total_count === 0) {
            ciStatus = "none";
            ciSummary = "No CI checks reported";
          } else {
            const failed = runs.check_runs.filter(
              (c) => c.conclusion === "failure" || c.conclusion === "timed_out" || c.conclusion === "action_required"
            ).length;
            const pending = runs.check_runs.filter((c) => c.status !== "completed").length;
            if (failed > 0) {
              ciStatus = "failure";
              ciSummary = `${failed}/${runs.total_count} checks failed`;
            } else if (pending > 0) {
              ciStatus = "pending";
              ciSummary = `${pending}/${runs.total_count} checks running`;
            } else {
              ciStatus = "success";
              ciSummary = `${runs.total_count}/${runs.total_count} checks passed`;
            }
          }
        }
      } catch {
        ciStatus = "unknown";
        ciSummary = "CI status restricted";
      }
    }

    const hasConflict = mergeable === false || mergeableState === "dirty";
    const lastRefDate = lastReviewAt || item.created_at;
    const daysSinceLastReviewOrActivity = daysBetween(lastRefDate, nowIso);
    const reviewWaitHours = firstReviewAt
      ? hoursBetween(item.created_at, firstReviewAt)
      : hoursBetween(item.created_at, nowIso);

    let healthScore = 100;
    const healthReasons: string[] = [];

    if (hasConflict) {
      healthScore -= 35;
      healthReasons.push("Merge conflict detected");
    }
    if (ciStatus === "failure") {
      healthScore -= 30;
      healthReasons.push("CI checks failing");
    } else if (ciStatus === "pending") {
      healthScore -= 8;
      healthReasons.push("CI checks still running");
    }
    if (reviewDecision === "changes_requested") {
      healthScore -= 20;
      healthReasons.push("Changes requested by reviewer");
    } else if (reviewsCount === 0 && daysOpen >= 7) {
      healthScore -= 22;
      healthReasons.push(`No review for ${Math.floor(daysOpen)} days`);
    } else if (reviewsCount === 0 && daysOpen >= 3) {
      healthScore -= 10;
      healthReasons.push(`Waiting ${Math.floor(daysOpen)} days for first review`);
    }
    if (draft) {
      healthReasons.push("Draft PR");
    }
    if (healthReasons.length === 0) {
      healthReasons.push("Healthy — ready for review or merge");
    }

    healthScore = Math.max(0, Math.min(100, healthScore));

    prs.push({
      key,
      number: item.number,
      title: item.title,
      repoFullName,
      repoStars,
      htmlUrl: item.html_url,
      createdAt: item.created_at,
      updatedAt: item.updated_at,
      draft,
      daysOpen,
      daysSinceLastReviewOrActivity,
      reviewWaitHours,
      reviewDecision,
      reviewsCount,
      commentsCount: item.comments,
      mergeable,
      mergeableState,
      hasConflict,
      ciStatus,
      ciSummary,
      additions,
      deletions,
      changedFiles,
      healthScore,
      healthReasons,
      labels: item.labels.map((l) => l.name),
    });
  }

  // Sort worst health first
  prs.sort((a, b) => a.healthScore - b.healthScore);

  const overallScore =
    prs.length > 0 ? Math.round(prs.reduce((s, p) => s + p.healthScore, 0) / prs.length) : 100;

  return {
    username,
    overallScore,
    totalOpen: search.total_count,
    conflictCount: prs.filter((p) => p.hasConflict).length,
    failingCICount: prs.filter((p) => p.ciStatus === "failure").length,
    waitingReviewCount: prs.filter((p) => p.reviewsCount === 0).length,
    prs,
    rateLimit: tracker.info,
    fetchedAt: new Date().toISOString(),
    warnings,
  };
}

export async function checkRepoCLA(
  repoFullName: string,
  auth: AuthContext,
  tracker?: ReturnType<typeof makeRateLimitTracker>
): Promise<CLACheckResult> {
  const localTracker = tracker ?? makeRateLimitTracker(auth);
  const signals: string[] = [];
  const filesFound: string[] = [];
  const recentBotHints: string[] = [];

  try {
    const rootItems = await ghFetch<Array<{ name: string; path: string }>>(
      `/repos/${repoFullName}/contents`,
      auth,
      localTracker
    );
    for (const f of rootItems) {
      const lower = f.name.toLowerCase();
      if (lower.includes("cla") && !lower.includes("class") && !lower.includes("clang")) {
        filesFound.push(f.path);
        signals.push(`Found root file: ${f.path}`);
      }
      if (lower.includes("dco")) {
        filesFound.push(f.path);
        signals.push(`Found DCO file: ${f.path}`);
      }
    }
  } catch {
    // non-fatal
  }

  try {
    const ghFolder = await ghFetch<Array<{ name: string; path: string }>>(
      `/repos/${repoFullName}/contents/.github`,
      auth,
      localTracker
    );
    for (const f of ghFolder) {
      const lower = f.name.toLowerCase();
      if (lower.includes("cla") || lower.includes("dco")) {
        filesFound.push(f.path);
        signals.push(`Found .github config: ${f.path}`);
      }
    }
  } catch {
    // folder may not exist
  }

  // Check CONTRIBUTING.md snippet for CLA / DCO mentions
  try {
    const contributing = await ghFetch<{ content?: string; encoding?: string }>(
      `/repos/${repoFullName}/contents/CONTRIBUTING.md`,
      auth,
      localTracker
    );
    if (contributing.content && contributing.encoding === "base64") {
      const text = Buffer.from(contributing.content, "base64").toString("utf8").toLowerCase();
      if (text.includes("contributor license agreement") || text.includes("sign the cla") || text.includes("easycla") || text.includes("cla assistant")) {
        signals.push("CONTRIBUTING.md mentions a Contributor License Agreement (CLA)");
      }
      if (text.includes("developer certificate of origin") || text.includes("signed-off-by") || text.includes("git commit -s")) {
        signals.push("CONTRIBUTING.md mentions DCO sign-off (git commit -s)");
      }
    }
  } catch {
    // may not exist
  }

  // Check recent PRs for CLA/DCO labels or bot comments
  try {
    const recentPRs = await ghFetch<
      Array<{
        number: number;
        labels: Array<{ name: string }>;
      }>
    >(`/repos/${repoFullName}/pulls?state=all&sort=updated&direction=desc&per_page=8`, auth, localTracker);
    for (const pr of recentPRs) {
      for (const l of pr.labels) {
        const ln = l.name.toLowerCase();
        if (ln.includes("cla") || ln.includes("dco")) {
          const hint = `PR #${pr.number} label: "${l.name}"`;
          if (!recentBotHints.includes(hint)) recentBotHints.push(hint);
        }
      }
    }
  } catch {
    // non-fatal
  }

  const allText = [...signals, ...recentBotHints].join(" ").toLowerCase();
  const hasCLA = allText.includes("cla");
  const hasDCO = allText.includes("dco") || allText.includes("signed-off-by");

  const type: CLACheckResult["type"] =
    hasCLA && hasDCO ? "CLA + DCO" : hasCLA ? "CLA" : hasDCO ? "DCO" : "None detected";
  const detected = hasCLA || hasDCO;
  const confidence: CLACheckResult["confidence"] =
    signals.length + recentBotHints.length >= 2
      ? "High"
      : signals.length + recentBotHints.length === 1
      ? "Medium"
      : "Low";

  return {
    repoFullName,
    detected,
    type,
    confidence,
    signals,
    filesFound,
    recentBotHints,
    note: detected
      ? "Make sure to sign the required CLA or add `Signed-off-by` before opening a PR."
      : "No explicit CLA/DCO files or labels found in public checks. Always skim CONTRIBUTING.md before your first PR.",
  };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round(((sorted[mid - 1] + sorted[mid]) / 2) * 10) / 10;
  }
  return Math.round(sorted[mid] * 10) / 10;
}

export async function fetchRepoHealth(
  repoInput: string,
  auth: AuthContext
): Promise<RepoHealthPayload> {
  const repoFullName = parseSafeRepo(repoInput);
  if (!repoFullName) {
    throw new GitHubAPIError("Please provide a valid repo in owner/repo format.", 400);
  }
  const tracker = makeRateLimitTracker(auth);
  const warnings: string[] = [];

  const [repoData, communityProfile, releases, contributors, codeFreq, closedPRs, openPRs] =
    await Promise.all([
      ghFetch<RawGitHubRepo>(`/repos/${repoFullName}`, auth, tracker),
      ghFetch<{
        health_percentage: number;
        files?: {
          readme?: unknown;
          license?: unknown;
          contributing?: unknown;
          code_of_conduct?: unknown;
          issue_template?: unknown;
          pull_request_template?: unknown;
        };
      }>(`/repos/${repoFullName}/community/profile`, auth, tracker).catch(() => null),
      ghFetch<
        Array<{ tag_name: string; name: string | null; published_at: string; html_url: string }>
      >(`/repos/${repoFullName}/releases?per_page=10`, auth, tracker).catch(() => []),
      ghFetch<
        Array<{ login: string; avatar_url: string; contributions: number; html_url: string }>
      >(`/repos/${repoFullName}/contributors?per_page=10`, auth, tracker).catch(() => []),
      ghFetch<number[][]>(`/repos/${repoFullName}/stats/code_frequency`, auth, tracker).catch(
        () => [] as number[][]
      ),
      ghFetch<
        Array<{
          number: number;
          created_at: string;
          merged_at: string | null;
          closed_at: string | null;
          user: { login: string } | null;
        }>
      >(`/repos/${repoFullName}/pulls?state=closed&sort=updated&direction=desc&per_page=40`, auth, tracker).catch(
        () => []
      ),
      ghFetch<Array<{ number: number; created_at: string }>>(
        `/repos/${repoFullName}/pulls?state=open&sort=created&direction=desc&per_page=40`,
        auth,
        tracker
      ).catch(() => []),
    ]);

  const cutoff30d = Date.now() - 30 * 86_400_000;
  const mergedLast30 = closedPRs.filter(
    (p) => p.merged_at && new Date(p.merged_at).getTime() >= cutoff30d
  );
  const openedLast30 = [
    ...openPRs.filter((p) => new Date(p.created_at).getTime() >= cutoff30d),
    ...closedPRs.filter((p) => new Date(p.created_at).getTime() >= cutoff30d),
  ];

  // Sample response times from up to 6 recent closed/merged PRs
  const responseHours: number[] = [];
  const samplePRs = closedPRs.slice(0, auth.token ? 8 : 4);
  for (const pr of samplePRs) {
    try {
      const reviews = await ghFetch<
        Array<{ submitted_at: string; user: { login: string } | null }>
      >(`/repos/${repoFullName}/pulls/${pr.number}/reviews`, auth, tracker);
      const firstHuman = reviews.find(
        (r) =>
          r.user?.login &&
          r.user.login.toLowerCase() !== (pr.user?.login ?? "").toLowerCase() &&
          !isBotLogin(r.user.login)
      );
      if (firstHuman?.submitted_at) {
        responseHours.push(hoursBetween(pr.created_at, firstHuman.submitted_at));
      }
    } catch {
      // non-fatal
    }
  }

  const mergeHours = mergedLast30.map((p) => hoursBetween(p.created_at, p.merged_at!));
  const avgResponseHours =
    responseHours.length > 0
      ? Math.round((responseHours.reduce((s, v) => s + v, 0) / responseHours.length) * 10) / 10
      : null;
  const medianResponseHours = median(responseHours);
  const avgMergeHours =
    mergeHours.length > 0
      ? Math.round((mergeHours.reduce((s, v) => s + v, 0) / mergeHours.length) * 10) / 10
      : null;

  const mergeRateLast30 =
    openedLast30.length > 0
      ? Math.min(100, Math.round((mergedLast30.length / openedLast30.length) * 100))
      : mergedLast30.length > 0
      ? 100
      : 0;

  // Mood Meter Score (0..100)
  let moodScore = 40;
  moodScore += Math.min(30, mergedLast30.length * 2.5);
  if (medianResponseHours !== null) {
    if (medianResponseHours <= 12) moodScore += 25;
    else if (medianResponseHours <= 24) moodScore += 20;
    else if (medianResponseHours <= 72) moodScore += 12;
    else if (medianResponseHours <= 168) moodScore += 5;
  }
  moodScore += Math.min(10, mergeRateLast30 * 0.1);
  moodScore = Math.max(5, Math.min(100, Math.round(moodScore)));

  const moodLabel: RepoHealthPayload["moodMeter"]["label"] =
    moodScore >= 82
      ? "Very Active"
      : moodScore >= 66
      ? "Responsive"
      : moodScore >= 48
      ? "Steady"
      : moodScore >= 30
      ? "Slow"
      : "Quiet";

  // Release cadence
  let avgDaysBetweenReleases: number | null = null;
  if (releases.length >= 2) {
    const gaps: number[] = [];
    for (let i = 0; i < releases.length - 1; i++) {
      gaps.push(daysBetween(releases[i + 1].published_at, releases[i].published_at));
    }
    avgDaysBetweenReleases = Math.round(gaps.reduce((s, v) => s + v, 0) / gaps.length);
  }

  // Contributors & bus factor
  const topContributors = contributors.slice(0, 6).map((c) => ({
    login: c.login,
    avatarUrl: c.avatar_url,
    contributions: c.contributions,
    htmlUrl: c.html_url,
  }));
  const totalContribSum = contributors.reduce((s, c) => s + c.contributions, 0) || 1;
  const topShare =
    topContributors.length > 0
      ? Math.round((topContributors[0].contributions / totalContribSum) * 100)
      : 0;
  const busFactorRisk: RepoHealthPayload["contributorStats"]["busFactorRisk"] =
    topContributors.length === 0
      ? "Unknown"
      : topShare >= 70
      ? "High"
      : topShare >= 45
      ? "Moderate"
      : "Low";

  // Code frequency (last 12 weeks)
  const freqArr = Array.isArray(codeFreq) ? codeFreq.slice(-12) : [];
  const additions = freqArr.reduce((s, row) => s + (row[1] ?? 0), 0);
  const deletions = freqArr.reduce((s, row) => s + Math.abs(row[2] ?? 0), 0);

  // CLA Check
  const claInfo = await checkRepoCLA(repoFullName, auth, tracker);

  // Check SECURITY.md existence quickly
  let hasSecurityPolicy = false;
  try {
    await ghFetch(`/repos/${repoFullName}/contents/SECURITY.md`, auth, tracker);
    hasSecurityPolicy = true;
  } catch {
    hasSecurityPolicy = false;
  }

  const cs = {
    hasReadme: Boolean(communityProfile?.files?.readme),
    hasLicense: Boolean(communityProfile?.files?.license || repoData.license),
    hasContributing: Boolean(communityProfile?.files?.contributing),
    hasCodeOfConduct: Boolean(communityProfile?.files?.code_of_conduct),
    hasIssueTemplates: Boolean(communityProfile?.files?.issue_template),
    hasPrTemplate: Boolean(communityProfile?.files?.pull_request_template),
    hasSecurityPolicy,
    scorePercent: communityProfile?.health_percentage ?? 50,
  };

  const healthScore = Math.round(moodScore * 0.55 + cs.scorePercent * 0.45);

  return {
    repoFullName: repoData.full_name,
    htmlUrl: repoData.html_url,
    description: repoData.description,
    stars: repoData.stargazers_count,
    forks: repoData.forks_count,
    openIssues: repoData.open_issues_count,
    watchers: repoData.watchers_count,
    language: repoData.language,
    license: repoData.license?.spdx_id ?? repoData.license?.name ?? null,
    defaultBranch: repoData.default_branch,
    pushedAt: repoData.pushed_at,
    createdAt: repoData.created_at,
    isArchived: repoData.archived,
    healthScore,
    moodMeter: {
      label: moodLabel,
      score: moodScore,
      mergedLast30Days: mergedLast30.length,
      openedLast30Days: openedLast30.length,
      mergeRateLast30Days: mergeRateLast30,
      medianResponseHours,
      avgResponseHours,
      avgMergeHours,
      sampleSize: samplePRs.length,
    },
    communityStandards: cs,
    claInfo,
    releaseCadence: {
      totalSampled: releases.length,
      avgDaysBetweenReleases,
      latestRelease: releases[0]
        ? {
            tagName: releases[0].tag_name,
            name: releases[0].name || releases[0].tag_name,
            publishedAt: releases[0].published_at,
            htmlUrl: releases[0].html_url,
          }
        : null,
    },
    contributorStats: {
      topContributors,
      busFactorRisk,
      topContributorShare: topShare,
    },
    codeFrequencyRecent: {
      additions,
      deletions,
      weeksSampled: freqArr.length,
    },
    rateLimit: tracker.info,
    fetchedAt: new Date().toISOString(),
    warnings,
  };
}

export async function fetchGoodFirstIssues(
  params: {
    language?: string;
    query?: string;
    repo?: string;
    sort?: "created" | "updated" | "comments";
    page?: number;
  },
  auth: AuthContext
): Promise<GoodFirstIssuesPayload> {
  const tracker = makeRateLimitTracker(auth);
  const warnings: string[] = [];

  const qParts = ['label:"good first issue"', "is:issue", "is:open", "no:assignee"];
  const safeRepo = params.repo ? parseSafeRepo(params.repo) : null;
  if (params.repo?.trim() && !safeRepo) {
    throw new GitHubAPIError("Please provide a valid repository in owner/repo format.", 400);
  }
  if (safeRepo) {
    qParts.push(`repo:${safeRepo}`);
  }
  const safeLanguage = sanitizeLanguage(params.language);
  if (safeLanguage) {
    qParts.push(`language:"${safeLanguage}"`);
  }
  const safeQuery = sanitizeSearchQuery(params.query);
  if (safeQuery) {
    qParts.push(safeQuery);
  }

  const queryUsed = qParts.join(" ");
  const sort = params.sort ?? "updated";
  const page = Math.max(1, Math.min(20, params.page ?? 1));
  const search = await ghFetch<RawSearchIssues>(
    `/search/issues?q=${encodeURIComponent(queryUsed)}&sort=${sort}&order=desc&per_page=18&page=${page}`,
    auth,
    tracker
  );

  // Enrich unique repos with star counts (limit to stay gentle on rate limits)
  const uniqueRepos = Array.from(
    new Set(search.items.map((i) => i.repository_url.replace(`${GITHUB_API}/repos/`, "")))
  ).slice(0, auth.token ? 15 : 6);

  const repoMeta = new Map<string, { stars: number; language: string | null }>();
  await Promise.all(
    uniqueRepos.map(async (full) => {
      try {
        const r = await ghFetch<RawGitHubRepo>(`/repos/${full}`, auth, tracker);
        repoMeta.set(full, { stars: r.stargazers_count, language: r.language });
      } catch {
        // non-fatal
      }
    })
  );

  const nowIso = new Date().toISOString();
  const items: GoodFirstIssueItem[] = search.items.map((it) => {
    const repoFullName = it.repository_url.replace(`${GITHUB_API}/repos/`, "");
    const meta = repoMeta.get(repoFullName);
    return {
      id: it.id,
      number: it.number,
      title: it.title,
      repoFullName,
      repoUrl: `https://github.com/${repoFullName}`,
      htmlUrl: it.html_url,
      labels: it.labels.map((l) => l.name),
      comments: it.comments,
      createdAt: it.created_at,
      updatedAt: it.updated_at,
      ageDays: Math.floor(daysBetween(it.created_at, nowIso)),
      language: meta?.language ?? null,
      repoStars: meta?.stars ?? null,
      hasAssignee: Boolean(it.assignee),
    };
  });

  if (!auth.token && search.items.length > 6) {
    warnings.push("Star counts fetched for first 6 repositories to preserve unauthenticated rate limit.");
  }

  return {
    items,
    queryUsed,
    totalCount: search.total_count,
    rateLimit: tracker.info,
    fetchedAt: new Date().toISOString(),
    warnings,
  };
}
