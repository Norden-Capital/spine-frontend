"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { isDesktopNow, onDesktopChange } from "./use-desktop";

/**
 * Two layouts of one page. The server does not know the window, so the first HTML has both and CSS
 * shows one (no flash); right after that only the right one stays, so nothing is on the page twice.
 */
export function ByWidth({ phone, desktop }: { phone: ReactNode; desktop: ReactNode }) {
  const wide = useSyncExternalStore<boolean | null>(onDesktopChange, isDesktopNow, () => null);
  return (
    <>
      {wide === true ? null : <div className="contents lg:hidden">{phone}</div>}
      {wide === false ? null : <div className="hidden lg:contents">{desktop}</div>}
    </>
  );
}
