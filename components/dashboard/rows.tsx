import type { Dashboard } from "@/lib/dashboard-types";
import { filtersToQuery, type Filters } from "@/lib/filters";

// Rows shared by the dashboard blocks.

export const ROW_LINK =
  "-mx-[6px] flex gap-[11px] rounded-[12px] px-[6px] outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:bg-(--sp-soft)";
export const ROUND =
  "flex size-[33px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[15px]";

/** The company list for the same period (expenses, + a category, a person or another type). */
export function expensesHref(d: Pick<Dashboard, "period" | "from" | "to">, more: Filters = {}): string {
  const when: Filters = d.period === "MONTH" ? { month: d.from.slice(0, 7) } : { from: d.from, to: d.to };
  return `/transactions?${filtersToQuery({ ...when, type: "EXPENSE", ...more })}`;
}
