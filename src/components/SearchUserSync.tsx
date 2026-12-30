"use client";

import { Suspense, useEffect } from "react";
import { useSearchParams } from "next/navigation";

function SearchUserReader({ onUserChange }: { onUserChange: (user: string) => void }) {
  const searchParams = useSearchParams();
  const user = searchParams.get("user")?.trim() || "";

  useEffect(() => {
    onUserChange(user);
  }, [user, onUserChange]);

  return null;
}

/**
 * Invisible query-string subscriber isolated inside its own <Suspense> boundary
 * so parent layouts/pages can still prerender full HTML (including <h1>) statically.
 */
export function SearchUserSync({ onUserChange }: { onUserChange: (user: string) => void }) {
  return (
    <Suspense fallback={null}>
      <SearchUserReader onUserChange={onUserChange} />
    </Suspense>
  );
}
