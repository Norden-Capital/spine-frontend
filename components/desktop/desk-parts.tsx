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

/** The desktop home: 1, 2 or 3 columns, more when "Coming up" is closed (desktop.css; the same widths are in use-desktop.ts). */
export const HOME_GRID = "dk-home";
export const HOME_COLUMN = "flex min-w-0 flex-col gap-[18px]";

/** A desktop page in two equal columns; one column (no extra boxes) on a phone. */
export const TWO_COLUMNS = "contents lg:grid lg:items-start xl:grid-cols-2 lg:gap-[18px]";
/** One of its columns. */
export const COLUMN = "contents lg:flex lg:min-w-0 lg:flex-col lg:gap-[16px]";
