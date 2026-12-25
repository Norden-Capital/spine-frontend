"use client";

import { useLayoutEffect, useRef, useState } from "react";

/** A card that moves must make the columns at least this much more even (px), so cards do not jump for nothing. */
const WORTH = 100;

/**
 * Puts the cards in the columns so that all columns are about as tall. `start` = the usual columns;
 * names in `fixed` stay where they are, the others go where they fit best. Each card has
 * data-card="<name>"; it is measured before the browser paints. `stamp`: measure again when it changes.
 */
export function useBalanced<T extends string>(
  start: readonly (readonly T[])[],
  fixed: readonly T[],
  gap: number,
  stamp: unknown,
) {
  const box = useRef<HTMLDivElement>(null);
  const [moved, setMoved] = useState<{ start: unknown; columns: T[][] } | null>(null);
  const columns = moved?.start === start ? moved.columns : start;

  useLayoutEffect(() => {
    const el = box.current;
    if (!el || start.length < 2) return;
    // Real heights: without the free height the cards share (desktop.css).
    el.setAttribute("data-measure", "");
    const tall = new Map<string, number>();
    for (const c of el.querySelectorAll<HTMLElement>("[data-card]")) {
      if (c.offsetHeight) tall.set(c.dataset.card!, c.offsetHeight + gap);
    }
    el.removeAttribute("data-measure");

    const names = start.flat();
    const free = names.filter((n) => !fixed.includes(n));
    const sums = (put: (n: T) => number) => {
      const s = start.map(() => 0);
      for (const n of names) s[put(n)] += tall.get(n) ?? 0;
      return Math.max(...s) - Math.min(...s);
    };
    const home = (n: T) => start.findIndex((c) => c.includes(n));
    const now = (n: T) => columns.findIndex((c) => c.includes(n));
    let best = { spread: Infinity, where: [] as number[] };
    // At most 3 columns and 8 free cards: all ways are tried.
    for (let i = 0; i < start.length ** free.length; i++) {
      const where = free.map((_, k) => Math.floor(i / start.length ** k) % start.length);
      const spread = sums((n) => (free.includes(n) ? where[free.indexOf(n)] : home(n)));
      // The same result: the usual place wins.
      const away = where.filter((c, k) => c !== home(free[k])).length * 4;
      if (spread + away < best.spread) best = { spread: spread + away, where };
    }
    if (sums(now) - best.spread < WORTH) return;
    const next = start.map((column, c) => {
      const stay = column.filter((n) => fixed.includes(n) || best.where[free.indexOf(n)] === c);
      return [...stay, ...free.filter((n, k) => best.where[k] === c && !column.includes(n))];
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the heights exist only after drawing; this runs before the paint
    setMoved({ start, columns: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `columns` is the answer, not a reason to measure again
  }, [start, fixed, gap, stamp]);

  return { box, columns };
}
