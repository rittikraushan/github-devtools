"use client";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-white text-black flex flex-col items-center justify-center px-4 text-center font-sans">
        <div className="max-w-md w-full space-y-5">
          <p className="text-xs uppercase tracking-widest text-green-700 font-semibold">
            Application Error
          </p>
          <h1 className="text-2xl font-semibold tracking-tight text-black">
            Something unexpected happened.
          </h1>
          <p className="text-sm text-neutral-600">
            Please reload the page to continue.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-full bg-black text-white text-sm font-medium hover:bg-neutral-800 transition-colors cursor-pointer"
          >
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
