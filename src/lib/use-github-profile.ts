"use client";

import { useCallback, useEffect, useState } from "react";
import { ProfilePayload } from "./types";
import { addRecentSearch } from "./recent-searches";

const SESSION_PREFIX = "pa_profile_v1:";

export interface SessionInfo {
  authenticated: boolean;
  login: string | null;
  avatarUrl: string | null;
  source: string;
  oauthConfigured: boolean;
}

export function useSessionInfo() {
  const [session, setSession] = useState<SessionInfo | null>(null);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/session", { cache: "no-store" });
      if (res.ok) {
        setSession((await res.json()) as SessionInfo);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadSession();
  }, [loadSession]);

  return { session, reloadSession: loadSession };
}

export function useGitHubProfile(username: string) {
  const [profile, setProfile] = useState<ProfilePayload | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchProfile = useCallback(async (target: string, forceRefresh = false) => {
    const clean = target.trim().replace(/^@/, "");
    if (!clean) {
      setProfile(null);
      setError(null);
      return;
    }

    const storageKey = `${SESSION_PREFIX}${clean.toLowerCase()}`;
    if (!forceRefresh && typeof window !== "undefined") {
      try {
        const raw = sessionStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as { data: ProfilePayload; savedAt: number };
          if (Date.now() - parsed.savedAt < 5 * 60_000) {
            setProfile(parsed.data);
            setError(null);
            if (parsed.data.user?.login) {
              addRecentSearch(parsed.data.user.login);
            }
            return;
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ username: clean });
      if (forceRefresh) params.set("refresh", "1");
      const res = await fetch(`/api/github/profile?${params.toString()}`, { cache: "no-store" });
      const data = (await res.json()) as ProfilePayload & { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not load GitHub profile.");
        setProfile(null);
      } else {
        setProfile(data);
        if (data.user?.login) {
          addRecentSearch(data.user.login);
        }
        try {
          sessionStorage.setItem(
            storageKey,
            JSON.stringify({ data, savedAt: Date.now() })
          );
        } catch {
          // ignore quota errors
        }
      }
    } catch {
      setError("Network error while contacting GitHub API proxy.");
      setProfile(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (username) {
      fetchProfile(username);
    } else {
      setProfile(null);
      setError(null);
    }
  }, [username, fetchProfile]);

  return {
    profile,
    loading,
    error,
    refresh: () => fetchProfile(username, true),
  };
}
