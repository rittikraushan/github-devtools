"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { CardsSkeleton } from "@/components/Skeletons";
import { RefreshButton } from "@/components/RefreshButton";
import { SearchExpand } from "@/components/SearchExpand";
import { PageShell } from "@/components/PageShell";
import { ShareAndCardsTab } from "@/components/ShareAndCardsTab";
import { UsernamePrompt } from "@/components/UsernamePrompt";
import { useGitHubProfile, useSessionInfo } from "@/lib/use-github-profile";

function CardsContent() {
  const searchParams = useSearchParams();
  const user = searchParams.get("user")?.trim() || "";
  const { session, reloadSession } = useSessionInfo();
  const { profile, loading, error, refresh } = useGitHubProfile(user);

  return (
    <PageShell
      session={session}
      onSessionChanged={reloadSession}
      rateLimit={profile?.rateLimit}
      onRefresh={user ? refresh : undefined}
      refreshing={loading}
    >
      {!user ? (
        <UsernamePrompt
          targetPath="/cards"
          title="Receipt & README Embeds"
          description="Download shareable contribution receipts and copy live SVG cards for your GitHub README."
        />
      ) : loading ? (
        <CardsSkeleton />
      ) : error ? (
        <div className="card border-red-300 bg-red-50 p-5 text-sm text-red-700 space-y-2">
          <p className="font-semibold">GitHub API Error</p>
          <p>{error}</p>
        </div>
      ) : profile ? (
        <div className="space-y-6">
          <div className="border-b border-neutral-200 pb-4 space-y-1">
            <h1 className="text-3xl text-black tracking-tight">Receipt &amp; README Embeds</h1>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-neutral-600 min-w-0 flex-1 leading-relaxed">
                Shareable contribution receipt (PNG/SVG) and live GitHub README SVG embed codes for @{profile.user.login}.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <SearchExpand />
                <RefreshButton onRefresh={refresh} refreshing={loading} />
              </div>
            </div>
          </div>

          <ShareAndCardsTab data={profile} />
        </div>
      ) : null}
    </PageShell>
  );
}

export default function CardsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white text-black px-4 py-12 flex items-center justify-center">
          <UsernamePrompt
            targetPath="/cards"
            title="Receipt & README Embeds"
            description="Download shareable contribution receipts and copy live SVG cards for your GitHub README."
          />
        </div>
      }
    >
      <CardsContent />
    </Suspense>
  );
}
