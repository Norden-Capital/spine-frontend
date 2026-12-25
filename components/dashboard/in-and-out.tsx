import type { Dashboard } from "@/lib/dashboard-types";

/**
 * SLOT: "In and out" (income next to spending) goes here, right under the tiles.
 * Shows nothing until its new look is approved. Then: fill this file, and take
 * "In · Net" off the purple card (./spent-card.tsx), so it is not said twice.
 * Data: totals, previous.in / previous.out, incomeCount, months (skip the months
 * before the first one with money, like the average in ./month-chart.tsx).
 */
export function InAndOut({}: { d: Dashboard }) {
  return null;
}
