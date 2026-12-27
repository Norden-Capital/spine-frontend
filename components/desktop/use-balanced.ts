"use client";

import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";

/** A card that moves must make the columns at least this much more even (px), so cards do not jump for nothing. */
const WORTH = 100;

/** The lists that show as many rows as fit, and the fewest they show. */
export const LEAST_ROWS = { recent: 4, biggest: 3 } as const;
type ListName = keyof typeof LEAST_ROWS;

/** A list on the page now: rows shown, rows it has, and the height of one. */
function listOf(card: Element | null) {
  const el = card?.querySelector<HTMLElement>("[data-rows]");
  const row = el?.querySelector<HTMLElement>('a[href^="/transactions/"]');
  if (!el || !row) return null;
  return { shown: Number(el.dataset.rows), most: Number(el.dataset.most), row: row.offsetHeight };
}

/**
 * Real heights with the gap: without the free height the cards share (desktop.css), without what a
 * chart grew, and with the fewest rows in the lists.
 */
function ownHeights(el: HTMLElement, gap: number): Map<string, number> {
  el.setAttribute("data-measure", "");
  const tall = new Map<string, number>();
  for (const c of el.querySelectorAll<HTMLElement>("[data-card]")) {
    const grown = Number(c.querySelector<HTMLElement>("[data-grow]")?.dataset.grow ?? 0);
    const list = listOf(c);
    const more = list ? Math.max(0, list.shown - LEAST_ROWS[c.dataset.card as ListName]) * list.row : 0;
    if (c.offsetHeight) tall.set(c.dataset.card!, c.offsetHeight - grown - more + gap);
  }
  el.removeAttribute("data-measure");
  return tall;
}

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
    const tall = ownHeights(el, gap);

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
    setMoved({ start, columns: next });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `columns` is the answer, not a reason to measure again
  }, [start, fixed, gap, stamp]);

  return { box, columns };
}

/** Cards with something that can be taller (it has data-grow): their part of the free height, and the most they take (px). */
const GROWS: Record<string, { part: number; most: number }> = {
  soFar: { part: 1, most: 320 },
  months: { part: 1, most: 320 },
  top: { part: 1, most: 320 },
  inOut: { part: 0.6, most: 200 },
  income: { part: 0.5, most: 180 },
  facts: { part: 0.4, most: 280 },
  // Only with no expenses: then they have one $0.00 tile.
  biggest: { part: 0.5, most: 180 },
  members: { part: 0.5, most: 180 },
};

/** The first tile of a card with tiles: its height and the height of all its rows, both without what they grew. */
function tileOf(card: Element | null) {
  const el = card?.querySelector<HTMLElement>("[data-grow]");
  const first = el?.querySelector<HTMLElement>("li");
  if (!el || !first) return null;
  const all = (el.tagName === "UL" ? [el] : [...el.querySelectorAll<HTMLElement>("ul")]).reduce((t, r) => t + r.offsetHeight, 0);
  const rows = all - Number(el.dataset.grow);
  return rows > 0 && all > 0 ? { height: (first.offsetHeight * rows) / all, rows } : null;
}

/** "Where money comes in" and "Recent" are often side by side: this close (px), they get the same height. */
const SAME = 30;

/**
 * All columns end on the same line (desktop.css). Here the charts and tiles of the shorter columns
 * grow into the free height, so it is not white space: `grow` = extra px for each card name. The
 * lists never make the page longer: they get more `rows` only while there is room beside them.
 */
export function useFilled(
  box: RefObject<HTMLDivElement | null>,
  columns: readonly (readonly string[])[],
  gap: number,
  stamp: unknown,
  stamp2: unknown,
): { grow: Record<string, number>; rows: Partial<Record<ListName, number>> } {
  const [extra, setExtra] = useState<{ grow: Record<string, number>; rows: Partial<Record<ListName, number>> }>({ grow: {}, rows: {} });
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const next: Record<string, number> = {};
    const rows: Partial<Record<ListName, number>> = {};
    if (columns.length > 1) {
      const tall = ownHeights(el, gap);
      const sums = columns.map((c) => c.reduce((t, n) => t + (tall.get(n) ?? 0), 0));
      const longest = Math.max(...sums);
      columns.forEach((names, c) => {
        const lists = names
          .filter((n): n is ListName => n in LEAST_ROWS)
          .map((name) => ({ name, list: listOf(el.querySelector(`[data-card="${name}"]`)) }));
        for (const { name } of lists) rows[name] = LEAST_ROWS[name];
        // One row more in each list, again and again, while it fits.
        for (let added = true; added; ) {
          added = false;
          for (const { name, list } of lists) {
            if (!list || rows[name]! >= list.most || sums[c] + list.row > longest) continue;
            rows[name]!++;
            sums[c] += list.row;
            added = true;
          }
        }
      });
      const canGrow = (n: string) => !!GROWS[n] && !!el.querySelector(`[data-card="${n}"] [data-grow]`);
      const incomeAt = columns.findIndex((names) => names.includes("income"));
      /** Shares the free height. `income` = what that card takes first; null = it shares like the others. */
      const share = (income: number | null) => {
        const got: Record<string, number> = income ? { income } : {};
        const tops = sums.map((t, c) => (c === incomeAt ? t + (income ?? 0) : t));
        const line = Math.max(longest, ...tops);
        columns.forEach((names, c) => {
          let free = line - tops[c];
          let open = names.filter((n) => canGrow(n) && !(n === "income" && income !== null));
          while (free >= 1 && open.length) {
            const parts = open.reduce((t, n) => t + GROWS[n].part, 0);
            // A card that would pass its most takes that; the others share the rest again.
            const full = open.filter((n) => (free * GROWS[n].part) / parts >= GROWS[n].most);
            for (const n of full.length ? full : open) {
              got[n] = Math.floor(full.length ? GROWS[n].most : (free * GROWS[n].part) / parts);
            }
            if (!full.length) break;
            free -= full.reduce((t, n) => t + GROWS[n].most, 0);
            open = open.filter((n) => !full.includes(n));
          }
        });
        return got;
      };
      // The yellow tile is as high as the biggest purple one of "Top categories" (the owner's wish).
      const yellow = canGrow("income") ? tileOf(el.querySelector('[data-card="income"]')) : null;
      const purple = canGrow("top") ? tileOf(el.querySelector('[data-card="top"]')) : null;
      let income: number | null = null;
      if (yellow && purple) {
        // The purple one grows with the free height, and that changes with the yellow one: a few rounds settle it.
        for (let i = 0; i < 5; i++) {
          const want: number = purple.height * (1 + (share(income).top ?? 0) / purple.rows);
          income = Math.max(0, Math.round(yellow.rows * (want / yellow.height - 1)));
        }
        const recent = listOf(el.querySelector('[data-card="recent"]'));
        if (recent) {
          const more = ((rows.recent ?? LEAST_ROWS.recent) - LEAST_ROWS.recent) * recent.row;
          const same = (tall.get("recent") ?? 0) + more - (tall.get("income") ?? 0);
          if (same >= 0 && Math.abs(same - income!) <= SAME) income = same;
        }
      }
      Object.assign(next, share(income));
    }
    const all = { grow: next, rows };
    setExtra((old) => (JSON.stringify(old) === JSON.stringify(all) ? old : all));
  }, [box, columns, gap, stamp, stamp2, width]);

  // Another width: texts wrap in another way, so measure again.
  const there = columns.length > 1 && !!stamp;
  useEffect(() => {
    const el = box.current;
    if (!el || !there) return;
    const watch = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    watch.observe(el);
    return () => watch.disconnect();
  }, [box, there]);

  return extra;
}
