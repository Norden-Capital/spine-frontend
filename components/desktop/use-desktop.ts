"use client";

import { useSyncExternalStore } from "react";

/** Same width as Tailwind's `lg:` and components/desktop/desktop.css. */
const QUERY = "(min-width: 64rem)";

export const isDesktopNow = () => typeof window !== "undefined" && window.matchMedia(QUERY).matches;

export function onDesktopChange(onChange: () => void) {
  const m = window.matchMedia(QUERY);
  m.addEventListener("change", onChange);
  return () => m.removeEventListener("change", onChange);
}

/** From where the desktop home (HOME_GRID, desktop.css) has 3 and 2 columns; "Coming up" open needs more room. */
const HOME_QUERIES = { open: ["(min-width: 110rem)", "(min-width: 80rem)"], closed: ["(min-width: 87.5rem)", "(min-width: 64rem)"] };
const homeColumns = (queries: string[]) => ({
  now: () => {
    const i = queries.findIndex((q) => window.matchMedia(q).matches);
    return i < 0 ? 1 : 3 - i;
  },
  onChange: (tell: () => void) => {
    const all = queries.map((q) => window.matchMedia(q));
    all.forEach((m) => m.addEventListener("change", tell));
    return () => all.forEach((m) => m.removeEventListener("change", tell));
  },
});
const HOME = { open: homeColumns(HOME_QUERIES.open), closed: homeColumns(HOME_QUERIES.closed) };
/** How many columns the desktop home has now; null on the server and in the first render. */
export function useHomeColumns(side: boolean) {
  const h = side ? HOME.open : HOME.closed;
  return useSyncExternalStore<number | null>(h.onChange, h.now, () => null);
}

/**
 * True on a desktop window. False on the server and in the first render, so use it only for
 * behaviour (what a click does, what to load): the LAYOUT is CSS only, or it would flash.
 */
export const useDesktop = () => useSyncExternalStore(onDesktopChange, isDesktopNow, () => false);
