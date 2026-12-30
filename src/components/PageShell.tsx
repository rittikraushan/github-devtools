"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { KeyRound, Star } from "lucide-react";
import { AuthModal } from "./AuthModal";
import { MagneticButton } from "./MagneticButton";
import { SearchUserSync } from "./SearchUserSync";
import { APP_GITHUB_REPO_URL } from "@/lib/repo";
import { SessionInfo } from "@/lib/use-github-profile";

let cachedRepoStars: number | null | undefined = undefined;
let repoStarsPromise: Promise<number | null> | null = null;

function formatStarCount(count: number): string {
  if (count >= 1000) {
    return `${(count / 1000).toFixed(count >= 10000 ? 0 : 1)}k`;
  }
  return count.toLocaleString();
}

interface PageShellProps {
  children: React.ReactNode;
  session: SessionInfo | null;
  onSessionChanged: () => void;
  rateLimit?: { remaining: number; limit: number } | null;
  onRefresh?: () => void;
  refreshing?: boolean;
  fullCenter?: boolean;
  authOpen?: boolean;
  onAuthOpenChange?: (open: boolean) => void;
}

const NAV_ITEMS = [
  { href: "/", label: "Home" },
  { href: "/overview", label: "Overview" },
  { href: "/compare", label: "Compare" },
  { href: "/pr-health", label: "PR Health" },
  { href: "/repo-tools", label: "Repo & Issues" },
  { href: "/cards", label: "Receipt & SVG" },
  { href: "/insights", label: "Insights" },
] as const;

export function PageShell({
  children,
  session,
  onSessionChanged,
  rateLimit,
  onRefresh,
  refreshing,
  fullCenter = false,
  authOpen,
  onAuthOpenChange,
}: PageShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState("");
  const [internalAuthOpen, setInternalAuthOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [repoStars, setRepoStars] = useState<number | null>(
    cachedRepoStars === undefined ? null : cachedRepoStars
  );
  const authModalOpen = authOpen ?? internalAuthOpen;
  const setAuthModalOpen = onAuthOpenChange ?? setInternalAuthOpen;
  const navRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const [pillStyle, setPillStyle] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false,
  });

  useEffect(() => {
    if (cachedRepoStars !== undefined) {
      setRepoStars(cachedRepoStars);
      return;
    }
    if (!repoStarsPromise) {
      repoStarsPromise = fetch("/api/github/repo-stars")
        .then((res) => (res.ok ? res.json() : null))
        .then((data: { stars?: number | null } | null) => {
          const val = typeof data?.stars === "number" ? data.stars : null;
          cachedRepoStars = val;
          return val;
        })
        .catch(() => {
          cachedRepoStars = null;
          return null;
        });
    }
    let active = true;
    repoStarsPromise.then((val) => {
      if (active) setRepoStars(val);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const updatePill = () => {
      const container = navRef.current;
      const activeEl = itemRefs.current[pathname];
      if (!container || !activeEl) return;
      setPillStyle({
        left: activeEl.offsetLeft,
        width: activeEl.offsetWidth,
        ready: true,
      });
    };

    updatePill();
    window.addEventListener("resize", updatePill);
    return () => window.removeEventListener("resize", updatePill);
  }, [pathname]);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileMenuOpen]);

  function hrefWithUser(base: string): string {
    if (base === "/" || !user) return base;
    return `${base}?user=${encodeURIComponent(user)}`;
  }

  function handleNavClick(e: React.MouseEvent<HTMLAnchorElement>, base: string) {
    if (base === "/" || user || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    const liveUser =
      typeof window !== "undefined"
        ? new URLSearchParams(window.location.search).get("user")?.trim() || ""
        : "";
    if (liveUser) {
      e.preventDefault();
      router.push(`${base}?user=${encodeURIComponent(liveUser)}`);
    }
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-white text-black flex flex-col">
      <SearchUserSync onUserChange={setUser} />
      <header className="sticky top-0 z-30 w-full bg-white border-b border-neutral-200">
        <div className="w-full px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between lg:grid lg:grid-cols-[1fr_auto_1fr] gap-3">
          {/* Left: Brand */}
          <div className="flex items-center gap-3 min-w-0 justify-self-start">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-black group shrink-0"
            >
              <img
                src="/devtools-grid.svg"
                width={28}
                height={28}
                alt=""
              />
              <span className="text-sm sm:text-base tracking-tight text-black group-hover:text-green-700 transition-colors whitespace-nowrap">
                GitHub DevTools
              </span>
            </Link>
          </div>

          {/* Center: Gliding Pill Navigation Strip (Desktop lg+) */}
          <nav
            ref={navRef}
            aria-label="Primary"
            className="hidden lg:flex items-center gap-1 p-1 rounded-full border border-neutral-200 bg-neutral-50 justify-self-center relative"
          >
            {/* Sliding active pill with elastic overshoot */}
            {pillStyle.ready && (
              <span
                aria-hidden="true"
                className="absolute top-1 bottom-1 left-0 rounded-full bg-white border border-neutral-200 pointer-events-none"
                style={{
                  width: `${pillStyle.width}px`,
                  transform: `translateX(${pillStyle.left}px)`,
                  transition:
                    "transform 520ms cubic-bezier(0.34, 1.56, 0.64, 1), width 420ms cubic-bezier(0.34, 1.45, 0.64, 1)",
                }}
              />
            )}

            {NAV_ITEMS.map((item) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={hrefWithUser(item.href)}
                  onClick={(e) => handleNavClick(e, item.href)}
                  ref={(el) => {
                    itemRefs.current[item.href] = el;
                  }}
                  className={`relative z-10 px-3.5 py-1.5 rounded-full text-xs whitespace-nowrap transition-colors ${active ? "text-black" : "text-neutral-500 hover:text-black"
                    }`}
                >
                  <span className="align-middle">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Right: Star + Auth + Mobile Hamburger */}
          <div className="flex items-center gap-2 shrink-0 justify-self-end">
            <a
              href={APP_GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              aria-label="Star on GitHub"
              className="group hidden sm:inline-flex items-center gap-1.5 h-[30px] pl-3 pr-1.5 rounded-full border border-neutral-200 bg-white text-xs text-black hover:border-black transition-colors whitespace-nowrap"
            >
              <Star className="w-3.5 h-3.5 text-neutral-500 group-hover:text-green-600 group-hover:fill-green-600 transition-colors" />
              <span className="font-medium">Star</span>
              {repoStars !== null && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-neutral-200/80 text-[11px] font-semibold text-neutral-800 tabular-nums leading-none">
                  {formatStarCount(repoStars)}
                </span>
              )}
            </a>

            <div className="hidden sm:block">
              <MagneticButton
                type="button"
                onClick={() => setAuthModalOpen(true)}
                className={`px-4 py-1.5 rounded-full text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors ${session?.authenticated
                  ? "water-crystal-pill text-black"
                  : "bg-black border border-black text-white hover:bg-neutral-800 hover:border-neutral-800"
                  }`}
              >
                {session?.authenticated ? (
                  <span>@{session.login}</span>
                ) : (
                  <>
                    <KeyRound className="w-3 h-3" />
                    <span>Sign in</span>
                  </>
                )}
              </MagneticButton>
            </div>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileMenuOpen}
              className="lg:hidden relative inline-flex items-center justify-center w-9 h-9 rounded-full border border-neutral-200 bg-white text-black hover:border-black transition-colors cursor-pointer"
            >
              <span className="relative w-4 h-3.5 block" aria-hidden="true">
                <span
                  className={`absolute left-0 right-0 h-[1.75px] rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen ? "top-1/2 -translate-y-1/2 rotate-45" : "top-0"
                    }`}
                />
                <span
                  className={`absolute left-0 right-0 top-1/2 -translate-y-1/2 h-[1.75px] rounded-full bg-current transition-all duration-200 ease-out ${mobileMenuOpen ? "opacity-0 scale-x-0" : "opacity-100 scale-x-100"
                    }`}
                />
                <span
                  className={`absolute left-0 right-0 h-[1.75px] rounded-full bg-current transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen ? "top-1/2 -translate-y-1/2 -rotate-45" : "bottom-0"
                    }`}
                />
              </span>
            </button>
          </div>
        </div>

      </header>

      {/* Mobile / Tablet 70% Side Drawer (smooth open & close reveal below the navbar) */}
      <div
        aria-hidden={!mobileMenuOpen}
        className={`lg:hidden fixed inset-x-0 top-16 bottom-0 z-50 transition-opacity duration-300 ${mobileMenuOpen ? "pointer-events-auto" : "pointer-events-none"
          }`}
      >
        {/* Dim backdrop */}
        <div
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
          className={`absolute inset-0 bg-black/25 backdrop-blur-[1px] transition-opacity duration-300 ease-out ${mobileMenuOpen ? "opacity-100" : "opacity-0"
            }`}
        />

        {/* 70% width slide panel (content height only) */}
        <aside
          aria-label="Mobile navigation"
          className={`absolute top-0 right-0 w-[70vw] max-w-xs max-h-[calc(100dvh-4.5rem)] rounded-bl-2xl bg-white border-l border-b border-neutral-200 shadow-xl flex flex-col overflow-hidden origin-top-right transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen
            ? "translate-x-0 opacity-100 scale-100"
            : "translate-x-full opacity-0 scale-95"
            }`}
        >
          {/* Top inside drawer: Account / Sign in */}
          <div className="px-3 pt-3 pb-2 border-b border-neutral-100 shrink-0">
            <button
              type="button"
              tabIndex={mobileMenuOpen ? 0 : -1}
              onClick={() => {
                setMobileMenuOpen(false);
                setAuthModalOpen(true);
              }}
              className={`w-full h-9 px-3.5 rounded-full text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer ${session?.authenticated
                ? "water-crystal-pill text-black"
                : "bg-black border border-black text-white"
                }`}
            >
              {session?.authenticated ? (
                <span className="truncate font-medium">@{session.login}</span>
              ) : (
                <>
                  <KeyRound className="w-3 h-3 shrink-0" />
                  <span>Sign in</span>
                </>
              )}
            </button>
          </div>

          {/* Middle: Navigation links (staggered reveal) */}
          <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-3 py-3 flex flex-col gap-1">
            {NAV_ITEMS.map((item, idx) => {
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={hrefWithUser(item.href)}
                  tabIndex={mobileMenuOpen ? 0 : -1}
                  onClick={(e) => {
                    setMobileMenuOpen(false);
                    handleNavClick(e, item.href);
                  }}
                  style={{
                    transitionDelay: mobileMenuOpen ? `${60 + idx * 35}ms` : "0ms",
                  }}
                  className={`flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] ${mobileMenuOpen ? "translate-x-0 opacity-100" : "translate-x-4 opacity-0"
                    } ${active
                      ? "bg-green-50 text-green-700 font-medium border border-green-200"
                      : "text-neutral-700 hover:bg-neutral-50 border border-transparent"
                    }`}
                >
                  <span>{item.label}</span>
                  {active && <span className="w-1.5 h-1.5 rounded-full bg-green-600" />}
                </Link>
              );
            })}
          </nav>

          {/* Bottom: Star on GitHub */}
          <div className="p-4 border-t border-neutral-100 shrink-0">
            <a
              href={APP_GITHUB_REPO_URL}
              target="_blank"
              rel="noreferrer"
              tabIndex={mobileMenuOpen ? 0 : -1}
              className="w-full inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-full border border-neutral-200 bg-white text-xs text-black hover:border-black transition-colors"
            >
              <Star className="w-3.5 h-3.5 text-neutral-500" />
              <span className="font-medium">Star on GitHub</span>
              {repoStars !== null && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full bg-neutral-200/80 text-[11px] font-semibold text-neutral-800 tabular-nums leading-none">
                  {formatStarCount(repoStars)}
                </span>
              )}
            </a>
          </div>
        </aside>
      </div>

      <main
        className={`flex-1 w-full min-h-[calc(100dvh-4rem)] px-4 sm:px-6 lg:px-12 ${fullCenter
          ? "flex flex-col items-center justify-center py-10"
          : "py-8 space-y-10"
          }`}
      >
        {children}
      </main>

      <footer className="border-t border-neutral-200 py-8 px-5 sm:px-8 lg:px-12 w-full mt-auto">
        <div className="w-full flex flex-col items-center justify-center gap-2 text-center">
          <p className="text-sm text-neutral-600">
            Built by{" "}
            <a
              href="https://www.linkedin.com/in/rittikraushan"
              target="_blank"
              rel="noreferrer"
              className="text-black font-semibold hover:text-green-700 transition-colors"
            >
              Rittik Raushan
            </a>
            . Also find me on{" "}
            <a
              href="https://github.com/rittikraushan"
              target="_blank"
              rel="noreferrer"
              className="text-black font-semibold hover:text-green-700 transition-colors"
            >
              GitHub
            </a>
            .
          </p>
          <p className="text-xs text-neutral-400">
            © 2026 Rittik Raushan · All rights reserved ·{" "}
            <Link href="/privacy" className="underline underline-offset-2 hover:text-black transition-colors">
              Privacy
            </Link>{" "}
            ·{" "}
            <Link href="/terms" className="underline underline-offset-2 hover:text-black transition-colors">
              Terms
            </Link>
          </p>
        </div>
      </footer>

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        session={session}
        onSessionChanged={() => {
          onSessionChanged();
          if (onRefresh) onRefresh();
        }}
      />
    </div>
  );
}
