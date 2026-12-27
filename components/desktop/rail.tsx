"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Tip } from "@/components/ui/tip";
import { cn } from "@/lib/utils";

export type RailItem = {
  value: string;
  /** Full name, for screen readers and the tooltip. */
  label: string;
  /** Short text on the pill; or an icon. */
  text?: string;
  icon?: ReactNode;
  /** With href the items are links. */
  href?: string;
};

/**
 * Desktop only: the vertical tool pill on the left edge, in the middle of the work area (like the wallet and Settings at the right), for the page's own switch
 * (Month / Quarter / Year, Out / In…). The phone shows the same switch in the page.
 * As wide as the bell under it, so the texts are short. It stays in place while the page scrolls. A new page: add its height in ./paths.ts.
 */
export function Rail({ above, below, ...pill }: Pill & { /** A second pill over this one: the sections of the wallet. */ above?: Pill; below?: ReactNode }) {
  return (
    <div className="hidden fixed top-[calc(50svh+28px)] left-[20px] -translate-y-1/2 z-10 w-[44px] lg:flex flex-col items-center gap-[10px]">
      {above ? <PillBox {...above} /> : null}
      <PillBox {...pill} />
      {below}
    </div>
  );
}

export type Pill = {
  label: string;
  value: string;
  items: RailItem[];
  onChange?: (value: string) => void;
};

function PillBox({ label, value, items, onChange }: Pill) {
  const links = items.some((i) => i.href);
  const cls = (on: boolean) =>
    cn(
      "flex items-center justify-center rounded-full size-[36px] text-[0.6875rem] font-semibold outline-none transition-colors select-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&_svg]:size-[18px]",
      on ? "bg-(--sp-chip-active) text-(--sp-chip-active-text)" : "text-(--sp-text) hover:bg-(--dk-hover)",
    );
  const body = items.map((it) => {
    const on = it.value === value;
    const shown = it.icon ?? it.text ?? it.label;
    return it.href ? (
      <Tip key={it.value} label={it.label} side="right">
<Link
        href={it.href}
        aria-label={it.label}
        
        aria-current={on ? "page" : undefined}
        className={cls(on)}
      >
        {shown}
      </Link>
</Tip>
    ) : (
      <Tip key={it.value} label={it.label} side="right">
<button
        type="button"
        role="radio"
        aria-checked={on}
        aria-label={it.label}
        
        onClick={() => !on && onChange?.(it.value)}
        className={cls(on)}
      >
        {shown}
      </button>
</Tip>
    );
  });
  const pill = "flex flex-col gap-[4px] rounded-full bg-(--sp-panel) p-[4px] shadow-[0_1px_2px_rgb(0_0_0/.06)]";
  return links ? (
    <nav aria-label={label} className={pill}>
      {body}
    </nav>
  ) : (
    <div role="radiogroup" aria-label={label} className={pill}>
      {body}
    </div>
  );
}
