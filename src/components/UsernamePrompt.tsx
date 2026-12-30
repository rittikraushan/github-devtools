"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useCooldown } from "@/lib/use-cooldown";
import { extractGitHubUsername } from "@/lib/parse-github";
import { RecentSearches } from "@/components/RecentSearches";

const SAMPLE_USERS = ["torvalds", "gaearon", "sindresorhus", "tj"];

interface UsernamePromptProps {
  targetPath: string;
  title: string;
  description: string;
}

export function UsernamePrompt({ targetPath, title, description }: UsernamePromptProps) {
  const router = useRouter();
  const [input, setInput] = useState("");
  const { coolingDown, trigger } = useCooldown(2000);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = extractGitHubUsername(input);
    if (!clean) return;
    trigger(() => router.push(`${targetPath}?user=${encodeURIComponent(clean)}`));
  }

  return (
    <section className="min-h-[calc(100vh-14rem)] w-full flex flex-col items-center justify-center text-center px-4">
      <div className="max-w-xl w-full space-y-5">
        <h1 className="text-4xl sm:text-5xl text-black tracking-tight">{title}</h1>
        <p className="text-base text-neutral-600 leading-relaxed">{description}</p>
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 pt-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Enter GitHub username or profile link"
            autoFocus
            className="flex-1 px-4 py-3 text-sm border border-neutral-300 rounded focus:outline-none focus:border-green-600 bg-white"
          />
          <button
            type="submit"
            disabled={coolingDown}
            className="px-6 py-3 bg-green-600 text-white rounded text-sm hover:bg-green-700 cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Load
          </button>
        </form>
        <RecentSearches
          fallbackSamples={SAMPLE_USERS}
          onSelect={(u) => router.push(`${targetPath}?user=${encodeURIComponent(u)}`)}
        />
      </div>
    </section>
  );
}
