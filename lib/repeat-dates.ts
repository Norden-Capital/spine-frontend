// The dates of a repeat inside a period, like the backend counts them: from the start date, every
// `every` units; a monthly or yearly one on a day the month does not have uses its last day.
import { daysBetween } from "./repeat-schedule";
import type { CompanyRecurring } from "./recurring-types";

const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Date number `n` (0 = the start date). */
export function repeatDate(start: string, unit: CompanyRecurring["unit"], every: number, n: number): string {
  const [y, m, d] = start.split("-").map(Number);
  if (unit === "DAY" || unit === "WEEK") return iso(Date.UTC(y, m - 1, d + n * every * (unit === "WEEK" ? 7 : 1)));
  const month = m - 1 + n * every * (unit === "YEAR" ? 12 : 1);
  const last = new Date(Date.UTC(y, month + 1, 0)).getUTCDate();
  return iso(Date.UTC(y, month, Math.min(d, last)));
}

type Repeat = Pick<
  CompanyRecurring,
  "unit" | "every" | "startDate" | "endDate" | "nextDate" | "paused" | "pausedUntil" | "upcoming"
>;

/** Dates still to come (from today) between `from` and `to`, both included: no skipped, saved or paused ones. */
export function repeatDatesIn(r: Repeat, from: string, to: string, today: string): string[] {
  if (r.paused && !r.pausedUntil) return [];
  const first = [from, today, r.pausedUntil ?? ""].sort().at(-1)!;
  const off = new Set((r.upcoming ?? []).filter((u) => u.status !== "UPCOMING" && u.status !== "DUE").map((u) => u.date));
  const days = { DAY: 1, WEEK: 7, MONTH: 28, YEAR: 365 }[r.unit] * r.every;
  const longest = { DAY: 1, WEEK: 7, MONTH: 31, YEAR: 366 }[r.unit] * r.every;
  const out: string[] = [];
  // Start a little before the first possible one.
  let n = Math.max(0, Math.floor(daysBetween(r.startDate, first) / longest) - 1);
  for (const stop = n + Math.ceil(daysBetween(first, to) / days) + 400; n < stop; n++) {
    const date = repeatDate(r.startDate, r.unit, r.every, n);
    if (date > to || (r.endDate && date > r.endDate)) break;
    if (date >= first && !off.has(date)) out.push(date);
  }
  return out;
}
