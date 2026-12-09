"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * One line of text that gets smaller (from `max` down to `min` px) until it fits its box,
 * so a big amount never runs under the text next to it on a narrow phone. Below `min` it
 * is cut with "…". Re-checks when the box or the text changes size.
 */
export function FitText({ children, max, min, className }: { children: ReactNode; max: number; min: number; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      let size = max;
      el.style.fontSize = `${size}px`;
      while (size > min && el.scrollWidth > el.clientWidth) {
        size -= 1;
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, [children, max, min]);
  return (
    <p ref={ref} style={{ fontSize: max }} className={cn("truncate whitespace-nowrap", className)}>
      {children}
    </p>
  );
}
