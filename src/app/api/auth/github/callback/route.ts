import crypto from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { encodeSession, SESSION_COOKIE_NAME } from "@/lib/auth";
import { OAUTH_NEXT_COOKIE, OAUTH_STATE_COOKIE } from "../route";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function GET(request: Request) {
  const reqUrl = new URL(request.url);
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || reqUrl.origin).replace(/\/+$/, "");

  const clearTempCookies = (res: NextResponse) => {
    res.cookies.delete(OAUTH_STATE_COOKIE);
    res.cookies.delete(OAUTH_NEXT_COOKIE);
    return res;
  };

  // User cancelled on GitHub consent screen
  const ghError = reqUrl.searchParams.get("error");
  if (ghError) {
    return clearTempCookies(
      NextResponse.redirect(new URL(`/?auth_error=${encodeURIComponent(ghError)}`, appUrl))
    );
  }

  const code = reqUrl.searchParams.get("code")?.trim();
  const state = reqUrl.searchParams.get("state")?.trim();
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID?.trim();
  const clientSecret = process.env.GITHUB_OAUTH_CLIENT_SECRET?.trim();

  if (!code || !state || !clientId || !clientSecret) {
    return clearTempCookies(
      NextResponse.redirect(new URL("/?auth_error=oauth_invalid_callback", appUrl))
    );
  }

  // Verify CSRF state cookie
  const cookieStore = await cookies();
  const expectedState = cookieStore.get(OAUTH_STATE_COOKIE)?.value ?? "";
  if (!expectedState || !safeEqual(state, expectedState)) {
    return clearTempCookies(
      NextResponse.redirect(new URL("/?auth_error=oauth_state_mismatch", appUrl))
    );
  }

  const savedNext = cookieStore.get(OAUTH_NEXT_COOKIE)?.value ?? "";
  const safeNext = savedNext.startsWith("/") && !savedNext.startsWith("//") ? savedNext : "";

  try {
    const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: `${appUrl}/api/auth/github/callback`,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!tokenRes.ok) {
      return clearTempCookies(
        NextResponse.redirect(new URL("/?auth_error=token_exchange_failed", appUrl))
      );
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string; error?: string };
    if (!tokenJson.access_token) {
      return clearTempCookies(
        NextResponse.redirect(new URL("/?auth_error=token_missing", appUrl))
      );
    }

    const userRes = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${tokenJson.access_token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "github-devtools-intelligence",
      },
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });

    if (!userRes.ok) {
      return clearTempCookies(
        NextResponse.redirect(new URL("/?auth_error=user_fetch_failed", appUrl))
      );
    }

    const user = (await userRes.json()) as { login: string; avatar_url: string };
    if (!user.login) {
      return clearTempCookies(
        NextResponse.redirect(new URL("/?auth_error=user_invalid", appUrl))
      );
    }

    const value = encodeSession({
      login: user.login,
      avatarUrl: user.avatar_url,
      accessToken: tokenJson.access_token,
      source: "oauth",
      exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
    });

    const destination = safeNext || `/overview?user=${encodeURIComponent(user.login)}`;
    const res = NextResponse.redirect(new URL(destination, appUrl));
    res.cookies.set(SESSION_COOKIE_NAME, value, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 7 * 24 * 60 * 60,
    });
    return clearTempCookies(res);
  } catch {
    return clearTempCookies(
      NextResponse.redirect(new URL("/?auth_error=oauth_exception", appUrl))
    );
  }
}
