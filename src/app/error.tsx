"use client";

import Link from "next/link";

export default function RouteError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen bg-white text-black flex flex-col items-center justify-center px-4 text-center">
      <div className="max-w-md w-full space-y-5">
        <p className="text-xs uppercase tracking-widest text-green-700 font-semibold">
          Something went wrong
        </p>
        <h1 className="font-unbounded text-2xl sm:text-3xl font-semibold tracking-tight text-black">
          Could not load this page.
        </h1>
        <p className="text-sm text-neutral-600 leading-relaxed">
          An unexpected error occurred. Please try again or return home.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-full bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors cursor-pointer"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full border border-neutral-200 bg-white text-sm text-black hover:border-black transition-colors"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}
