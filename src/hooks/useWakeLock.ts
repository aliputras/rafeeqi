"use client";

import { useEffect, useRef, useState } from "react";

interface WakeLockSentinelLike {
  released: boolean;
  release: () => Promise<void>;
  addEventListener?: (event: string, listener: () => void) => void;
}

/**
 * Keeps the iPhone / iPad screen awake while a hands-free voice session is active.
 * Automatically re-acquires the Wake Lock if Safari restores focus after switching apps.
 */
export function useWakeLock(active: boolean) {
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);
  const [isLocked, setIsLocked] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof navigator === "undefined") {
      return;
    }

    const wakeLockApi = (
      navigator as Navigator & {
        wakeLock?: {
          request: (type: "screen") => Promise<WakeLockSentinelLike>;
        };
      }
    ).wakeLock;

    if (!wakeLockApi) return;

    let cancelled = false;

    const acquire = async () => {
      if (!active || cancelled) return;
      try {
        const sentinel = await wakeLockApi.request("screen");
        if (cancelled) {
          await sentinel.release();
          return;
        }
        sentinelRef.current = sentinel;
        setIsLocked(true);
        sentinel.addEventListener?.("release", () => {
          setIsLocked(false);
        });
      } catch {
        setIsLocked(false);
      }
    };

    const release = async () => {
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current && !current.released) {
        try {
          await current.release();
        } catch {
          // Ignore release errors
        }
      }
      setIsLocked(false);
    };

    if (active) {
      acquire();
    } else {
      release();
    }

    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible" && active) {
        acquire();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      release();
    };
  }, [active]);

  return { isWakeLocked: isLocked };
}
