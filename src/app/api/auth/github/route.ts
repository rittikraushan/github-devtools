import crypto from "crypto";
import { NextResponse } from "next/server";

export const OAUTH_STATE_COOKIE = "pa_oauth_state";
export const OAUTH_NEXT_COOKIE = "pa_oauth_next";

export async function GET(request: Request) {
  const clientId = process.env.GITHUB_OAUTH_CLIENT_ID?.trim();
  const reqUrl = new URL(request.url);
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL?.trim() || reqUrl.origin).replace(/\/+$/, "");

  if (!clientId) {
    return NextResponse.redirect(new URL("/?auth_error=oauth_not_configured", appUrl));
  }

  // Validate relative next path to prevent open redirects
  const rawNext = reqUrl.searchParams.get("next") ?? "";
  const safeNext = rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "";

  const state = crypto.randomBytes(24).toString("hex");
  const redirectUri = `${appUrl}/api/auth/github/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: "read:user read:org",
    state,
    allow_signup: "true",
  });

  const res = NextResponse.redirect(`https://github.com/login/oauth/authorize?${params.toString()}`);
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  };
  res.cookies.set(OAUTH_STATE_COOKIE, state, cookieOpts);
  if (safeNext) {
    res.cookies.set(OAUTH_NEXT_COOKIE, safeNext, cookieOpts);
  }
  return res;
}
