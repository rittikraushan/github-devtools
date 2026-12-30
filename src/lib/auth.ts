import crypto from "crypto";
import { cookies } from "next/headers";

export const SESSION_COOKIE_NAME = "pa_gh_session";

export interface SessionData {
  login: string;
  avatarUrl: string;
  accessToken: string;
  source: "oauth";
  exp: number;
}

function getSecret(): string {
  const secret = process.env.SESSION_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("SESSION_SECRET must be set in production.");
  }
  return "github-devtools-dev-only-secret";
}

function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8")
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function base64UrlDecode(input: string): string {
  const padded = input.replace(/-/g, "+").replace(/_/g, "/");
  return Buffer.from(padded, "base64").toString("utf8");
}

function sign(data: string): string {
  return crypto
    .createHmac("sha256", getSecret())
    .update(data)
    .digest("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

function encrypt(plain: string): string {
  const key = crypto.createHash("sha256").update(getSecret()).digest();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${iv.toString("hex")}.${tag.toString("hex")}.${encrypted.toString("hex")}`;
}

function decrypt(payload: string): string | null {
  try {
    const [ivHex, tagHex, encHex] = payload.split(".");
    if (!ivHex || !tagHex || !encHex) return null;
    const key = crypto.createHash("sha256").update(getSecret()).digest();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const dec = Buffer.concat([
      decipher.update(Buffer.from(encHex, "hex")),
      decipher.final(),
    ]);
    return dec.toString("utf8");
  } catch {
    return null;
  }
}

export function encodeSession(session: SessionData): string {
  const enc = encrypt(JSON.stringify(session));
  const payload = base64UrlEncode(enc);
  const sig = sign(payload);
  return `${payload}.${sig}`;
}

export function decodeSession(cookieValue: string | undefined): SessionData | null {
  if (!cookieValue) return null;
  const parts = cookieValue.split(".");
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expected = sign(payload);
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;

  const enc = base64UrlDecode(payload);
  const plain = decrypt(enc);
  if (!plain) return null;

  try {
    const parsed = JSON.parse(plain) as SessionData;
    if (!parsed.exp || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getServerSession(): Promise<SessionData | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE_NAME)?.value;
  return decodeSession(raw);
}

export async function resolveGitHubAuth(_request?: Request): Promise<{
  token: string | null;
  source: "oauth" | "server-token" | "anonymous";
  session: SessionData | null;
}> {
  // 1. Signed OAuth session cookie
  try {
    const session = await getServerSession();
    if (session?.accessToken) {
      return { token: session.accessToken, source: "oauth", session };
    }
  } catch {
    // cookies() may not be available in all contexts
  }

  // 2. Server-side fallback GITHUB_TOKEN
  const envToken = process.env.GITHUB_TOKEN?.trim();
  if (envToken) {
    return { token: envToken, source: "server-token", session: null };
  }

  return { token: null, source: "anonymous", session: null };
}

export function isOAuthConfigured(): boolean {
  return Boolean(process.env.GITHUB_OAUTH_CLIENT_ID && process.env.GITHUB_OAUTH_CLIENT_SECRET);
}
