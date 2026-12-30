"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { PRHealthTab } from "@/components/PRHealthTab";
import { UsernamePrompt } from "@/components/UsernamePrompt";
import { RefreshButton } from "@/components/RefreshButton";
import { SearchExpand } from "@/components/SearchExpand";
import { PRHealthPayload } from "@/lib/types";
import { useSessionInfo } from "@/lib/use-github-profile";

function PRHealthContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const user = searchParams.get("user")?.trim() || "";
  const { session, reloadSession } = useSessionInfo();

  const [data, setData] = useState<PRHealthPayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = useCallback(async (target: string) => {
    if (!target) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/github/pr-health?username=${encodeURIComponent(target)}`,
        { cache: "no-store" }
      );
      const json = (await res.json()) as PRHealthPayload & { error?: string };
      if (!res.ok) {
        setError(json.error || "Failed to analyze PR health.");
        setData(null);
      } else {
        setData(json);
      }
    } catch {
      setError("Network error while checking PR health.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (user) {
      loadHealth(user);
    } else {
      setData(null);
      setError(null);
    }
  }, [user, loadHealth]);

  return (
    <PageShell
      session={session}
      onSessionChanged={reloadSession}
      rateLimit={data?.rateLimit}
      onRefresh={user ? () => loadHealth(user) : undefined}
      refreshing={loading}
    >
      {!user ? (
        <UsernamePrompt
          targetPath="/pr-health"
          title="PR Health Score"
          description="Check wait times, merge conflicts, CI checks, and size for your open PRs in one view."
        />
      ) : (
        <div className="space-y-6">
          <div className="border-b border-neutral-200 pb-4 space-y-1">
            <h1 className="text-3xl text-black tracking-tight">PR Health Score</h1>
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm text-neutral-600 min-w-0 flex-1 leading-relaxed">
                Open pull requests for @{user}: review wait time, merge conflicts, CI status, and diff size.
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <SearchExpand />
                <RefreshButton onRefresh={() => loadHealth(user)} refreshing={loading} />
              </div>
            </div>
          </div>

          <PRHealthTab
            username={user}
            data={data}
            loading={loading}
            error={error}
            onRefresh={() => loadHealth(user)}
            onInspectRepo={(repo) =>
              router.push(`/repo-tools?user=${encodeURIComponent(user)}&repo=${encodeURIComponent(repo)}`)
            }
          />
        </div>
      )}
    </PageShell>
  );
}

export default function PRHealthPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-white text-black px-4 py-12 flex items-center justify-center">
          <UsernamePrompt
            targetPath="/pr-health"
            title="PR Health Score"
            description="Check wait times, merge conflicts, CI checks, and size for your open PRs in one view."
          />
        </div>
      }
    >
      <PRHealthContent />
    </Suspense>
  );
}
