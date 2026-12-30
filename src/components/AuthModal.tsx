"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, LogOut, ShieldCheck, X } from "lucide-react";

interface SessionInfo {
  authenticated: boolean;
  login: string | null;
  avatarUrl: string | null;
  source: string;
  oauthConfigured: boolean;
}

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  session: SessionInfo | null;
  onSessionChanged: () => void;
}

function GitHubIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      className={className}
      aria-hidden="true"
    >
      <path d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0 1 12 6.844a9.59 9.59 0 0 1 2.504.337c1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.02 10.02 0 0 0 22 12.017C22 6.484 17.522 2 12 2Z" />
    </svg>
  );
}

export function AuthModal({ open, onClose, session, onSessionChanged }: AuthModalProps) {
  const pathname = usePathname();
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const currentSearch =
    typeof window !== "undefined" ? window.location.search.replace(/^\?/, "") : "";
  const nextPath = currentSearch ? `${pathname}?${currentSearch}` : pathname;
  const oauthHref = `/api/auth/github?next=${encodeURIComponent(nextPath)}`;

  async function handleSignOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/session", { method: "DELETE" });
      onSessionChanged();
      onClose();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/35 p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="w-full max-w-sm bg-white border border-neutral-200 rounded-lg p-6 space-y-5"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 id="auth-modal-title" className="text-lg text-black tracking-tight">
              {session?.authenticated ? "GitHub Account" : "Sign in with GitHub"}
            </h2>
            <p className="text-xs text-neutral-500 leading-relaxed">
              {session?.authenticated
                ? "Your GitHub account is connected via OAuth."
                : "Unlock your personal 5,000 req/hr quota, full 365-day contribution calendar, and quick access to your profile."}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-full text-neutral-400 hover:text-black hover:bg-neutral-100 cursor-pointer shrink-0 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {session?.authenticated ? (
          <div className="space-y-3">
            <div className="border border-neutral-200 rounded-md p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {session.avatarUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={session.avatarUrl}
                    alt={session.login || "GitHub user"}
                    className="w-9 h-9 rounded-full border border-neutral-200 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-sm text-black truncate">@{session.login}</p>
                  <p className="text-[11px] text-green-700 inline-flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Connected via GitHub OAuth
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {session.login && (
                <Link
                  href={`/overview?user=${encodeURIComponent(session.login)}`}
                  onClick={onClose}
                  className="flex-1 py-2.5 px-3 rounded-md bg-black text-white text-xs inline-flex items-center justify-center gap-1.5 hover:bg-neutral-800 transition-colors"
                >
                  My Overview
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </Link>
              )}
              <button
                type="button"
                onClick={handleSignOut}
                disabled={signingOut}
                className="py-2.5 px-3.5 rounded-md border border-neutral-300 text-black text-xs inline-flex items-center justify-center gap-1.5 hover:border-black disabled:opacity-50 cursor-pointer transition-colors"
              >
                <LogOut className="w-3.5 h-3.5" />
                {signingOut ? "Signing out..." : "Sign out"}
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <a
              href={session?.oauthConfigured ? oauthHref : undefined}
              aria-disabled={!session?.oauthConfigured}
              className={`w-full py-2.5 px-4 rounded-md text-sm inline-flex items-center justify-center gap-2.5 transition-colors ${
                session?.oauthConfigured
                  ? "bg-black text-white hover:bg-neutral-800"
                  : "bg-neutral-100 text-neutral-400 border border-neutral-200 pointer-events-none"
              }`}
            >
              <GitHubIcon className="w-4 h-4" />
              <span>Continue with GitHub</span>
            </a>

            {!session?.oauthConfigured && (
              <p className="text-[11px] text-neutral-500 leading-relaxed text-center">
                GitHub sign-in is temporarily unavailable. Public profile and repository lookups still work without signing in.
              </p>
            )}

            <p className="text-[11px] text-neutral-400 text-center flex items-center justify-center gap-1.5 pt-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Encrypted HTTP-only session · read-only public access
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
