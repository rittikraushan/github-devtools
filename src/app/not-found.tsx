import Link from "next/link";

export default function NotFound() {
  return (
    <main className="min-h-screen bg-white text-black flex flex-col items-center justify-center px-4 text-center">
      <div className="max-w-md w-full space-y-5">
        <p className="text-xs uppercase tracking-widest text-green-700 font-semibold">
          404 · Page Not Found
        </p>
        <h1 className="font-unbounded text-3xl sm:text-4xl font-semibold tracking-tight text-black">
          Lost in the repo.
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
          The page you are looking for doesn&apos;t exist or may have moved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="px-5 py-2.5 rounded-full bg-green-600 text-white text-sm font-medium hover:bg-green-700 transition-colors"
          >
            Back to Home
          </Link>
          <Link
            href="/features"
            className="px-5 py-2.5 rounded-full border border-neutral-200 bg-white text-sm text-black hover:border-black transition-colors"
          >
            All Features
          </Link>
        </div>
      </div>
    </main>
  );
}
