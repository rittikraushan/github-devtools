"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { OverviewSkeleton } from "@/components/Skeletons";
import { RefreshButton } from "@/components/RefreshButton";
import { SearchExpand } from "@/components/SearchExpand";
import { PageShell } from "@/components/PageShell";
import { OverviewTab } from "@/components/OverviewTab";
import { UsernamePrompt } from "@/components/UsernamePrompt";
import { useGitHubProfile, useSessionInfo } from "@/lib/use-github-profile";

function OverviewContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = searchParams.get("user")?.trim() || "";
  const [authOpen, setAuthOpen] = useState(false);
  const { session, reloadSession } = useSessionInfo();
  const { profile, loading, error, refresh } = useGitHubProfile(user);

  return (
    <PageShell
      session={session}
      onSessionChanged={reloadSession}
      rateLimit={profile?.rateLimit}
      onRefresh={user ? refresh : undefined}
      refreshing={loading}
      authOpen={authOpen}
      onAuthOpenChange={setAuthOpen}
    >
      {!user ? (
        <UsernamePrompt
          targetPath="/overview"
          title="GitHub Overview"
          description="View live stats, rank, streak, contribution heatmap, top languages, trophies, orgs, and merged PRs."
        />
      ) : loading ? (
        <OverviewSkeleton />
      ) : error ? (
        <div className="card border-red-300 bg-red-50 p-5 text-sm text-red-700 space-y-2">
          <p className="font-semibold">GitHub API Error</p>
          <p>{error}</p>
        </div>
      ) : profile ? (
        <div className="space-y-6">
          <div className="border-b border-neutral-200 pb-4 space-y-1">
            <h1 className="text-3xl text-black tracking-tight">Overview</h1>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-neutral-600 min-w-0 flex-1 leading-relaxed">
                Live GitHub stats, streak, heatmap, languages, trophies, and merged pull requests for @{profile.user.login}.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <SearchExpand />
                <RefreshButton onRefresh={refresh} refreshing={loading} />
              </div>
            </div>
          </div>

          <OverviewTab
            data={profile}
            isAuthenticated={Boolean(session?.authenticated)}
            onOpenAuth={() => setAuthOpen(true)}
            onInspectRepo={(repo) =>
              router.push(`/repo-tools?user=${encodeURIComponent(user)}&repo=${encodeURIComponent(repo)}`)
            }
          />
        </div>
      ) : null}
    </PageShell>
  );
}

export default function OverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white text-black px-4 py-12 flex items-center justify-center">
          <UsernamePrompt
            targetPath="/overview"
            title="GitHub Overview"
            description="View live stats, rank, streak, contribution heatmap, top languages, trophies, orgs, and merged PRs."
          />
        </div>
      }
    >
      <OverviewContent />
    </Suspense>
  );
}
