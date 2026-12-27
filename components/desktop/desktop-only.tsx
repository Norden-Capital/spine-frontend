"use client";

import type { ReactNode } from "react";
import { useDesktop } from "./use-desktop";

/** Draws its children on a desktop window only, so a phone does not load their data. They come in after the first render: keep their place with CSS. */
export function DesktopOnly({ children }: { children: ReactNode }) {
  return useDesktop() ? children : null;
}
