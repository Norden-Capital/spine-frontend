"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export type RailItem = {
  value: string;
  /** Full name, for screen readers and the hover title. */
  label: string;
  /** Short text on the pill; or an icon. */
  text?: string;
  icon?: ReactNode;
  /** With href the items are links. */
  href?: string;
};

/**
 * Desktop only: the vertical tool pill on the left edge, for the page's own switch
 * (Month / Quarter / Year, Out / In…). The phone shows the same switch in the page.
 * It stays in place while the page scrolls. A new page: add its height in ./paths.ts.
 */
export function Rail({
  label,
  value,
  items,
  onChange,
}: {
  label: string;
  value: string;
  items: RailItem[];
  onChange?: (value: string) => void;
}) {
  const links = items.some((i) => i.href);
  const cls = (on: boolean, icon: boolean) =>
    cn(
      "flex items-center justify-center rounded-full text-[0.6875rem] font-semibold outline-none transition-colors select-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&_svg]:size-[18px]",
      icon ? "size-[42px]" : "h-[36px] w-[60px]",
      on ? "bg-(--sp-chip-active) text-(--sp-chip-active-text)" : "text-(--sp-text) hover:bg-(--sp-soft)",
    );
  const body = items.map((it) => {
    const on = it.value === value;
    const shown = it.icon ?? it.text ?? it.label;
    return it.href ? (
      <Link
        key={it.value}
        href={it.href}
        aria-label={it.label}
        title={it.label}
        aria-current={on ? "page" : undefined}
        className={cls(on, !!it.icon)}
      >
        {shown}
      </Link>
    ) : (
      <button
        key={it.value}
        type="button"
        role="radio"
        aria-checked={on}
        aria-label={it.label}
        title={it.label}
        onClick={() => !on && onChange?.(it.value)}
        className={cls(on, !!it.icon)}
      >
        {shown}
      </button>
    );
  });
  const box = "hidden fixed top-[86px] left-[26px] z-10 w-[70px] lg:flex justify-center";
  const pill = "flex flex-col gap-[4px] rounded-full bg-(--sp-panel) p-[5px] shadow-[0_1px_2px_rgb(0_0_0/.06)]";
  return (
    <div className={box}>
      {links ? (
        <nav aria-label={label} className={pill}>
          {body}
        </nav>
      ) : (
        <div role="radiogroup" aria-label={label} className={pill}>
          {body}
        </div>
      )}
    </div>
  );
}
