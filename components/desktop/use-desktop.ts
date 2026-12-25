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

const HOME_QUERIES = ["(min-width: 110rem)", "(min-width: 80rem)"];
const homeColumnsNow = () => {
  const i = HOME_QUERIES.findIndex((q) => window.matchMedia(q).matches);
  return i < 0 ? 1 : 3 - i;
};
function onHomeColumnsChange(onChange: () => void) {
  const all = HOME_QUERIES.map((q) => window.matchMedia(q));
  all.forEach((m) => m.addEventListener("change", onChange));
  return () => all.forEach((m) => m.removeEventListener("change", onChange));
}
/** How many columns HOME_GRID (desk-parts.tsx) has now; null on the server and in the first render. */
export const useHomeColumns = () =>
  useSyncExternalStore<number | null>(onHomeColumnsChange, homeColumnsNow, () => null);

/**
 * True on a desktop window. False on the server and in the first render, so use it only for
 * behaviour (what a click does, what to load): the LAYOUT is CSS only, or it would flash.
 */
export const useDesktop = () => useSyncExternalStore(onDesktopChange, isDesktopNow, () => false);
