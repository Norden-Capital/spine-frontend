import type { ReactNode } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

// Small desktop parts shared by the pages.

/** out = money out, in = money in, rep = repeats, bal = balances, plain = the rest. */
export const TONE = {
  out: "bg-(--dk-out) text-(--dk-ink)",
  in: "bg-(--dk-in) text-(--dk-ink)",
  rep: "bg-(--dk-rep) text-(--dk-ink)",
  bal: "bg-(--dk-bal) text-(--dk-ink)",
  plain: "bg-(--sp-panel) text-(--sp-text)",
} as const;
export type Tone = keyof typeof TONE;

export type DeskTile = { tone: Tone; value: ReactNode; label: string; href?: string };

/** Desktop only: a row of soft number tiles under the page title. */
export function DeskTiles({ items, className }: { items: DeskTile[]; className?: string }) {
  return (
    <div className={cn("hidden auto-cols-fr grid-flow-col gap-[10px] lg:grid", className)} data-testid="desk-tiles">
      {items.map((t) => {
        const cls = cn("min-w-0 rounded-[18px] px-[14px] py-[11px]", TONE[t.tone]);
        const body = (
          <>
            <span className="block truncate text-[1.125rem] leading-snug font-semibold tabular-nums xl:text-[1.375rem] xl:leading-tight">
              {t.value}
            </span>
            <span
              className={cn(
                "mt-[2px] line-clamp-2 text-[0.6875rem] leading-snug",
                t.tone === "plain" ? "text-(--sp-text-muted)" : "text-(--dk-ink-2)",
              )}
            >
              {t.label}
            </span>
          </>
        );
        return t.href ? (
          <Link
            key={t.label}
            href={t.href}
            className={cn(
              cls,
              "outline-none transition hover:brightness-97 focus-visible:ring-3 focus-visible:ring-(--sp-ring) dark:hover:brightness-115",
            )}
          >
            {body}
          </Link>
        ) : (
          <div key={t.label} className={cls}>
            {body}
          </div>
        );
      })}
    </div>
  );
}

/** The desktop home: one column under 1280 px, two, and three on a very wide window (1760 px). */
export const HOME_GRID =
  "grid items-start gap-[18px] xl:grid-cols-[minmax(340px,2fr)_minmax(0,3fr)] min-[110rem]:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)_minmax(0,1fr)]";
export const HOME_COLUMN = "flex min-w-0 flex-col gap-[18px]";

/** A desktop page in two equal columns; one column (no extra boxes) on a phone. */
export const TWO_COLUMNS = "contents lg:grid lg:items-start xl:grid-cols-2 lg:gap-[18px]";
/** One of its columns. */
export const COLUMN = "contents lg:flex lg:min-w-0 lg:flex-col lg:gap-[16px]";
