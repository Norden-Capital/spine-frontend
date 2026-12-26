import { movePeriod, periodStart, rangeName } from "@/lib/dashboard-types";
import { addDays, rangeLabel, type Period } from "@/lib/filters";

const LONG = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

/** "2026-11" -> "November 2026". */
export function longMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return LONG.format(new Date(Date.UTC(y, m - 1, 1)));
}

/** Exactly one month (this one up to today) is that month: its first day. */
export function monthOfRange({ from, to }: { from: string; to: string }, today: string): string | null {
  const last = addDays(movePeriod("MONTH", from, 1), -1);
  return from.endsWith("-01") && to === (last > today ? today : last) ? from : null;
}

/** Is it this month, quarter or year? A range ends today, or on the last day of that quarter / year. */
export function periodNow(p: Period, today: string): "MONTH" | "QUARTER" | "YEAR" | undefined {
  if (!p.from && !p.to) return !p.month || p.month === today.slice(0, 7) ? "MONTH" : undefined;
  return (["QUARTER", "YEAR"] as const).find(
    (x) => p.from === periodStart(x, today) && (p.to === today || p.to === addDays(movePeriod(x, today, 1), -1)),
  );
}

/** Desktop, under the title of a list: "December 2026" · "This quarter: Oct 1 – Dec 26" · "Nov 3–12". */
export function periodName(p: Period, today: string): string {
  if (!p.from && !p.to) return longMonth(p.month ?? today.slice(0, 7));
  if (!p.from || !p.to) return rangeLabel(p.from, p.to);
  const now = periodNow(p, today);
  return `${now ? `This ${now.toLowerCase()}: ` : ""}${rangeName(p.from, p.to, today)}`;
}
