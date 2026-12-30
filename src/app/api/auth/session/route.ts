import { NextResponse } from "next/server";
import {
  getServerSession,
  isOAuthConfigured,
  SESSION_COOKIE_NAME,
} from "@/lib/auth";

export async function GET() {
  const session = await getServerSession();
  return NextResponse.json(
    {
      authenticated: Boolean(session),
      login: session?.login ?? null,
      avatarUrl: session?.avatarUrl ?? null,
      source: session ? "oauth" : "none",
      oauthConfigured: isOAuthConfigured(),
    },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function DELETE() {
  const response = NextResponse.json({ authenticated: false, login: null });
  response.cookies.delete(SESSION_COOKIE_NAME);
  return response;
}
