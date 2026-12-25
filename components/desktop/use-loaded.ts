"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { isDesktopNow } from "./use-desktop";

const FRESH_MS = 30_000;

/**
 * Loads one address in the browser, on a desktop window only (null = nothing to load). It loads again
 * when `stamp` changes: give it something the server sends with the page, so a save shows here too.
 */
export function useLoaded<T>(path: string | null, stamp: unknown) {
  const [got, setGot] = useState<{ path: string; data: T | null } | null>(null);
  const [tries, setTries] = useState(0);
  const last = useRef<{ path: string; stamp: unknown; at: number } | null>(null);

  useEffect(() => {
    if (!path || !isDesktopNow()) return;
    const l = last.current;
    if (l && l.path === path && l.stamp === stamp && Date.now() - l.at < FRESH_MS) return;
    let live = true;
    // A moment later: quick changes (‹ ‹ ‹) then ask only for the last one.
    const t = window.setTimeout(() => {
      api<T>(path).then(
        (data) => {
          if (!live) return;
          last.current = { path, stamp, at: Date.now() };
          setGot({ path, data });
        },
        // Failed: keep what is already shown for this address.
        () => live && setGot((old) => (old?.path === path && old.data ? old : { path, data: null })),
      );
    }, 120);
    return () => {
      live = false;
      window.clearTimeout(t);
    };
  }, [path, stamp, tries]);

  const mine = path !== null && got?.path === path ? got : null;
  return {
    data: mine?.data ?? null,
    failed: mine !== null && mine.data === null,
    retry: useCallback(() => {
      setGot(null);
      setTries((n) => n + 1);
    }, []),
  };
}
