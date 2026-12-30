"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { RepoToolsTab } from "@/components/RepoToolsTab";
import { RefreshButton } from "@/components/RefreshButton";
import { SearchExpand } from "@/components/SearchExpand";
import { RepoHealthPayload } from "@/lib/types";
import { useSessionInfo } from "@/lib/use-github-profile";

function RepoToolsContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = searchParams.get("user")?.trim() || "";
  const urlRepo = searchParams.get("repo")?.trim() || "";
  const [authOpen, setAuthOpen] = useState(false);
  const { session, reloadSession } = useSessionInfo();

  const [repoHealth, setRepoHealth] = useState<RepoHealthPayload | null>(null);
  const [repoLoading, setRepoLoading] = useState(false);
  const [repoError, setRepoError] = useState<string | null>(null);

  const fetchRepo = useCallback(async (repo: string) => {
    const clean = repo.trim();
    if (!clean) return;
    setRepoLoading(true);
    setRepoError(null);
    try {
      const res = await fetch(`/api/github/repo-health?repo=${encodeURIComponent(clean)}`, {
        cache: "no-store",
      });
      const json = (await res.json()) as RepoHealthPayload & { error?: string };
      if (!res.ok) {
        setRepoError(json.error || "Could not analyze repository.");
      } else {
        setRepoHealth(json);
      }
    } catch {
      setRepoError("Network error while analyzing repository.");
    } finally {
      setRepoLoading(false);
    }
  }, []);

  useEffect(() => {
    if (urlRepo) {
      fetchRepo(urlRepo);
    }
  }, [urlRepo, fetchRepo]);

  function handleAnalyzeRepo(repo: string) {
    const sp = new URLSearchParams();
    if (user) sp.set("user", user);
    sp.set("repo", repo.trim());
    router.push(`/repo-tools?${sp.toString()}`);
    fetchRepo(repo);
  }

  return (
    <PageShell
      session={session}
      onSessionChanged={reloadSession}
      rateLimit={repoHealth?.rateLimit}
      onRefresh={urlRepo ? () => fetchRepo(urlRepo) : undefined}
      refreshing={repoLoading}
      authOpen={authOpen}
      onAuthOpenChange={setAuthOpen}
    >
      <div className="space-y-6">
        <div className="border-b border-neutral-200 pb-4 space-y-1">
          <h1 className="text-3xl text-black tracking-tight">Repo Mood, CLA &amp; Good First Issues</h1>
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-neutral-600 min-w-0 flex-1 leading-relaxed">
              Inspect maintainer responsiveness, last 30d merge rate, community standards, bus factor, CLA/DCO rules, and unassigned beginner issues.
            </p>
            <div className="flex items-center gap-2 shrink-0">
              <SearchExpand />
              {urlRepo && (
                <RefreshButton onRefresh={() => fetchRepo(urlRepo)} refreshing={repoLoading} />
              )}
            </div>
          </div>
        </div>

        <RepoToolsTab
          initialRepo={urlRepo || "vercel/next.js"}
          repoHealth={repoHealth}
          repoLoading={repoLoading}
          repoError={repoError}
          onFetchRepo={handleAnalyzeRepo}
          isAuthenticated={Boolean(session?.authenticated)}
          onOpenAuth={() => setAuthOpen(true)}
        />
      </div>
    </PageShell>
  );
}

export default function RepoToolsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white text-black px-4 sm:px-6 lg:px-12 py-12">
          <div className="border-b border-neutral-200 pb-4 space-y-1">
            <h1 className="text-3xl text-black tracking-tight">Repo Mood, CLA &amp; Good First Issues</h1>
            <p className="text-sm text-neutral-600">
              Inspect maintainer responsiveness, last 30d merge rate, community standards, top contributors, CLA/DCO rules, and beginner-friendly open issues.
            </p>
          </div>
        </div>
      }
    >
      <RepoToolsContent />
    </Suspense>
  );
}
