"use client";

import { useCallback, useEffect, useState } from "react";

export function useCooldown(cooldownMs = 4000) {
  const [endsAt, setEndsAt] = useState<number>(0);
  const [now, setNow] = useState<number>(0);

  useEffect(() => {
    if (endsAt === 0) return;
    if (endsAt <= Date.now()) {
      setEndsAt(0);
      setNow(0);
      return;
    }

    setNow(Date.now());
    const id = setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= endsAt) {
        clearInterval(id);
        setEndsAt(0);
        setNow(0);
      }
    }, 200);

    const onRestore = () => {
      if (Date.now() >= endsAt) {
        setEndsAt(0);
        setNow(0);
      }
    };
    window.addEventListener("pageshow", onRestore);
    window.addEventListener("focus", onRestore);
    document.addEventListener("visibilitychange", onRestore);

    return () => {
      clearInterval(id);
      window.removeEventListener("pageshow", onRestore);
      window.removeEventListener("focus", onRestore);
      document.removeEventListener("visibilitychange", onRestore);
      setEndsAt(0);
      setNow(0);
    };
  }, [endsAt]);

  const remainingMs = Math.max(0, endsAt - now);
  const coolingDown = remainingMs > 0;
  const secondsLeft = Math.ceil(remainingMs / 1000);

  const trigger = useCallback(
    (fn?: () => void) => {
      if (Date.now() < endsAt) return false;
      setEndsAt(Date.now() + cooldownMs);
      setNow(Date.now());
      if (fn) fn();
      return true;
    },
    [cooldownMs, endsAt]
  );

  return { coolingDown, secondsLeft, trigger };
}
