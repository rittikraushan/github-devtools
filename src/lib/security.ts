const GITHUB_USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;
const GITHUB_REPO_RE = /^[a-zA-Z0-9._-]{1,100}$/;
const LANGUAGE_RE = /^[a-zA-Z0-9#+._ -]{1,32}$/;
const HEX_COLOR_RE = /^#[0-9a-fA-F]{3,8}$/;

export function isValidGitHubUsername(value: string): boolean {
  return GITHUB_USERNAME_RE.test(value);
}

export function parseSafeRepo(raw: string): string | null {
  const cleaned = raw
    .trim()
    .replace(/^https?:\/\/github\.com\//i, "")
    .replace(/\.git$/i, "")
    .replace(/\/+$/, "");

  const parts = cleaned.split("/");
  if (parts.length !== 2) return null;

  const [owner, repo] = parts;
  if (!owner || !repo) return null;
  if (!isValidGitHubUsername(owner)) return null;
  if (!GITHUB_REPO_RE.test(repo)) return null;
  if (repo === "." || repo === "..") return null;

  return `${owner}/${repo}`;
}

export function sanitizeLanguage(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed || trimmed.toLowerCase() === "all") return undefined;
  if (!LANGUAGE_RE.test(trimmed)) return undefined;
  return trimmed;
}

export function sanitizeSearchQuery(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  // Remove control chars, quotes, and block search qualifier overrides
  const cleaned = raw
    .replace(/[\u0000-\u001F\u007F"]/g, " ")
    .replace(/\b(?:org|user|repo|owner|is|visibility|type|author|assignee|label):[^\s]*/gi, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100);
  return cleaned || undefined;
}

export function sanitizeHexColor(color: string, fallback = "#16a34a"): string {
  return HEX_COLOR_RE.test(color) ? color : fallback;
}

interface RateBucket {
  count: number;
  resetAt: number;
}

const rateBuckets = new Map<string, RateBucket>();

function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}

export function checkRateLimit(
  request: Request,
  bucketName: string,
  maxRequests: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const ip = getClientIp(request);
  const key = `${bucketName}:${ip}`;
  const now = Date.now();
  const existing = rateBuckets.get(key);

  if (!existing || now >= existing.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + windowMs });
    if (rateBuckets.size > 2000) {
      for (const [k, v] of rateBuckets) {
        if (now >= v.resetAt) rateBuckets.delete(k);
        if (rateBuckets.size <= 1500) break;
      }
    }
    return { allowed: true, retryAfterSec: 0 };
  }

  if (existing.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
    };
  }

  existing.count += 1;
  return { allowed: true, retryAfterSec: 0 };
}
