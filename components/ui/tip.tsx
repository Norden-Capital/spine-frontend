"use client";

import type { ComponentProps, ReactElement, ReactNode } from "react";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

/**
 * A short label on hover and keyboard focus (shadcn tooltip). Use it, not the browser's `title`.
 * The child gets a ref and props: one element, made in a client component.
 */
export function Tip({
  label,
  side,
  sideOffset,
  children,
}: {
  label: ReactNode;
  children: ReactElement;
} & Pick<ComponentProps<typeof TooltipContent>, "side" | "sideOffset">) {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipContent side={side} sideOffset={sideOffset}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}

/** Text that may be cut off ("…"): hover shows all of it. Can be used in server components. */
export function TipText({ text, className, children }: { text: string; className?: string; children?: ReactNode }) {
  return (
    <Tip label={text}>
      <span className={className}>{children ?? text}</span>
    </Tip>
  );
}
