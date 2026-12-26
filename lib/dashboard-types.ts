// Company dashboard: the API shape (GET /api/reports/dashboard), the period in
// the page address and the words / numbers on the page. Server and client.
import { formatMoney, type PersonRef, type Totals } from "./transactions-types";

export type DashboardPeriod = "MONTH" | "QUARTER" | "YEAR";

/** What the numbers are about: a calendar period, or the days somebody picked (desktop). */
export type DashboardSpan = DashboardPeriod | "CUSTOM";

export type DashboardMonth = { month: string; out: string; in: string };

export type DashboardCategory = {
  id: string;
  name: string;
  icon: string;
  parentName: string | null;
  out: string;
  previousOut: string;
};

export type DashboardIncomeCategory = {
  id: string;
  name: string;
  icon: string;
  parentName: string | null;
  in: string;
  previousIn: string;
};

export type BiggestExpense = {
  id: string;
  title: string;
  date: string;
  amount: string;
  categoryName: string;
  parentName: string | null;
  logoUrls: string[];
  icon: string;
};

export type DashboardDay = { date: string; out: string; in: string };

export type DashboardMember = { user: PersonRef; out: string };

export type ComingItem = {
  kind: "REPEAT" | "BALANCE_CUT";
  /** The repeat expense, or the balance. */
  id: string;
  title: string;
  label: string | null;
  date: string;
  amount: string;
  logoUrls: string[];
  icon: string;
};

/** Money = decimal text (USD), days = "YYYY-MM-DD". */
export type Dashboard = {
  period: DashboardSpan;
  from: string;
  to: string;
  today: string;
  /** The period holds today (not finished): `previous` is then the same days before. Never for CUSTOM (compared with as many days before). */
  current: boolean;
  /** How many expenses / incomes. */
  count: number;
  incomeCount: number;
  totals: Totals;
  previous: { from: string; to: string; out: string; in: string };
  /** 12 months, oldest first; the last one is the last month of the period, never after this month. */
  months: DashboardMonth[];
  /** All of them, biggest first. */
  categories: DashboardCategory[];
  incomeCategories: DashboardIncomeCategory[];
  /** The 5 biggest single expenses. */
  biggest: BiggestExpense[];
  /** One entry a day: `current` up to today, `previous` = the whole period before. Both empty for YEAR and long CUSTOM days. */
  daily: { current: DashboardDay[]; previous: DashboardDay[] };
  /** Spend per person, for everyone. null only from an older server. */
  members: DashboardMember[] | null;
  coming: { from: string; to: string; newMoney: string; fromBalances: string; items: ComingItem[] };
};

/* ---------- the period in the address ---------- */

const LONG_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const monthIndex = (day: string) => Number(day.slice(5, 7)) - 1;
const quarterOf = (day: string) => Math.floor(monthIndex(day) / 3) + 1;

/** "December" for "2026-12" or "2026-12-25". */
export const monthName = (day: string) => LONG_MONTHS[monthIndex(day)];
/** "Dec" */
export const shortMonth = (day: string) => monthName(day).slice(0, 3);

export function parsePeriod(value: string | string[] | undefined): DashboardPeriod {
  const v = (Array.isArray(value) ? value[0] : value)?.toUpperCase();
  return v === "QUARTER" || v === "YEAR" ? v : "MONTH";
}

/** A real day from 2000 up to today; anything else = today. */
export function parseDate(value: string | string[] | undefined, today: string): string {
  const v = Array.isArray(value) ? value[0] : value;
  if (!v || !/^20\d{2}-\d{2}-\d{2}$/.test(v) || v > today) return today;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v ? v : today;
}

/** First day of the period that holds `day`. */
export function periodStart(period: DashboardPeriod, day: string): string {
  const y = day.slice(0, 4);
  if (period === "YEAR") return `${y}-01-01`;
  if (period === "MONTH") return `${day.slice(0, 7)}-01`;
  return `${y}-${String((quarterOf(day) - 1) * 3 + 1).padStart(2, "0")}-01`;
}

/** First day of the period `n` periods later (or before, n < 0). */
export function movePeriod(period: DashboardPeriod, day: string, n: number): string {
  const start = periodStart(period, day);
  const step = period === "YEAR" ? 12 : period === "QUARTER" ? 3 : 1;
  return new Date(Date.UTC(Number(start.slice(0, 4)), monthIndex(start) + n * step, 1)).toISOString().slice(0, 10);
}

/** The page address; the current period needs no date, the month no period. `page`: on desktop Home shows the dashboard too. */
export function dashboardHref(
  period: DashboardPeriod,
  date: string,
  today: string,
  page: "/" | "/dashboard" = "/dashboard"
): string {
  const q = new URLSearchParams();
  if (period !== "MONTH") q.set("period", period);
  if (periodStart(period, date) !== periodStart(period, today)) {
    q.set("period", period);
    q.set("date", date);
  }
  return `${page}${q.size ? `?${q}` : ""}`;
}

/* ---------- words ---------- */

/** Picked days: "Nov 3–12", "Nov 3 – Dec 12", with the year when it is not this year. */
export function rangeName(from: string, to: string, today: string): string {
  const day = (d: string) => `${shortMonth(d)} ${Number(d.slice(8))}`;
  const year = (d: string) => d.slice(0, 4);
  if (year(from) !== year(to)) return `${day(from)}, ${year(from)} – ${day(to)}, ${year(to)}`;
  const text = from === to ? day(from) : from.slice(0, 7) === to.slice(0, 7) ? `${day(from)}–${Number(to.slice(8))}` : `${day(from)} – ${day(to)}`;
  return year(to) === year(today) ? text : `${text}, ${year(to)}`;
}

/**
 * "See more" of the biggest expenses: a round amount (1, 2, 5, 10, 20, 50 …) at or under the smallest
 * one we know, so the list has these and a few more. Undefined = no limit.
 */
export function bigFrom(biggest: { amount: string }[]): string | undefined {
  const least = Math.min(...biggest.map((x) => Number(x.amount)));
  if (!Number.isFinite(least) || least < 1) return undefined;
  const ten = 10 ** Math.floor(Math.log10(least));
  return String((least >= 5 * ten ? 5 : least >= 2 * ten ? 2 : 1) * ten);
}

/** "December 2026" · "Q4 2026 · Oct – Dec" · "2026" */
export function periodLabel(period: DashboardPeriod, day: string): string {
  const y = day.slice(0, 4);
  if (period === "YEAR") return y;
  if (period === "MONTH") return `${monthName(day)} ${y}`;
  const start = periodStart(period, day);
  return `Q${quarterOf(day)} ${y} · ${shortMonth(start)} – ${LONG_MONTHS[monthIndex(start) + 2].slice(0, 3)}`;
}

/** "December" · "Q4" · "2026" (with the year when it is not this year). */
export function periodShortName(period: DashboardPeriod, day: string, today: string): string {
  const y = day.slice(0, 4);
  if (period === "YEAR") return y;
  const name = period === "MONTH" ? monthName(day) : `Q${quarterOf(day)}`;
  return y === today.slice(0, 4) ? name : `${name} ${y}`;
}

/** "this quarter" / "in Q3" / "in December" / "in 2026" / "Nov 3 – Dec 12": after a verb ("Spent …", "No expenses …"). */
export function periodPhrase(d: Pick<Dashboard, "period" | "from" | "to" | "today" | "current">): string {
  if (d.period === "CUSTOM") return rangeName(d.from, d.to, d.today);
  return d.period === "QUARTER" && d.current ? "this quarter" : `in ${periodShortName(d.period, d.from, d.today)}`;
}

/** What a card is about, after its title: "this month" / "this quarter" / "this year", or "November" / "Q3" / "Nov 3–12". */
export function spanName(d: Pick<Dashboard, "period" | "from" | "to" | "today" | "current">): string {
  if (d.period === "CUSTOM") return rangeName(d.from, d.to, d.today);
  return d.current ? `this ${d.period.toLowerCase()}` : periodShortName(d.period, d.from, d.today);
}

/**
 * The same days of last month (1 to today's day; "Nov 1–25"), added up from the daily numbers.
 * null when the answer does not have all of these days (YEAR, picked days).
 */
export function sameDaysOfMonthBefore(d: Pick<Dashboard, "daily" | "today">): { name: string; out: string } | null {
  const lastMonth = new Date(Date.UTC(Number(d.today.slice(0, 4)), monthIndex(d.today) - 1, 1)).toISOString().slice(0, 7);
  const days = [...d.daily.previous, ...d.daily.current].filter(
    (x) => x.date.slice(0, 7) === lastMonth && x.date.slice(8) <= d.today.slice(8)
  );
  // From the 1st, and up to the same day (or the end of a shorter month).
  const length = new Date(Date.UTC(Number(lastMonth.slice(0, 4)), monthIndex(lastMonth) + 1, 0)).getUTCDate();
  if (days.length < Math.min(length, Number(d.today.slice(8)))) return null;
  const n = days.length;
  return {
    name: `${shortMonth(lastMonth)} ${n === 1 ? "1" : `1–${n}`}`,
    out: days.reduce((t, x) => t + Number(x.out), 0).toFixed(2),
  };
}

/** What we compare with: "Nov 1–25" (same days, period not finished) or "November" / "Q3" / "2025"; `short` = "Nov". */
export function previousName(d: Pick<Dashboard, "period" | "current" | "previous" | "today">, short?: boolean): string {
  const { from, to } = d.previous;
  if (d.period === "CUSTOM") return rangeName(from, to, d.today);
  if (!d.current) {
    if (d.period === "YEAR") return from.slice(0, 4);
    if (d.period === "QUARTER") return `Q${quarterOf(from)}`;
    return short ? shortMonth(from) : monthName(from);
  }
  const start = `${shortMonth(from)} ${Number(from.slice(8))}`;
  if (from === to) return start;
  if (from.slice(0, 7) === to.slice(0, 7)) return `${start}–${Number(to.slice(8))}`;
  const end = `${shortMonth(to)} ${Number(to.slice(8))}`;
  // A year against the year before: say which year.
  return d.period === "YEAR" ? `${start} – ${end}, ${to.slice(0, 4)}` : `${start} – ${end}`;
}

/* ---------- numbers ---------- */

/** Short money for the chart: "$850", "$12.5k", "$124k", "$1.2M". `n` >= 0. */
export function compactMoney(n: number): string {
  const one = (v: number) => (v >= 99.95 ? String(Math.round(v)) : v.toFixed(1).replace(/\.0$/, ""));
  if (n >= 999_500) return `$${one(n / 1_000_000)}M`;
  if (n >= 999.5) return `$${one(n / 1000)}k`;
  if (n > 0 && n < 10 && !Number.isInteger(n)) return `$${n.toFixed(2)}`;
  return `$${Math.round(n)}`;
}

/** The change in money: "+$1,240", "−$310", "same"; big ones short ("+$1.2M") so the card has room. */
export function changeText(now: string, before: string): string {
  const diff = Math.round((Number(now) - Number(before)) * 100) / 100;
  if (!diff) return "same";
  const abs = Math.abs(diff);
  const sign = diff > 0 ? "+" : "−";
  if (abs >= 100_000) return sign + compactMoney(abs);
  return sign + (abs < 10 ? formatMoney(abs) : `$${Math.round(abs).toLocaleString("en-US")}`);
}

/** The card's change: "+$1,240 · +11%". No percent when there was nothing before. */
export function changeWithPercent(now: string, before: string): string {
  const text = changeText(now, before);
  const base = Number(before);
  if (text === "same" || !(base > 0)) return text;
  const pct = Math.round(((Number(now) - base) / base) * 100);
  return pct ? `${text} · ${pct > 0 ? "+" : "−"}${Math.abs(pct).toLocaleString("en-US")}%` : text;
}

/** A part of the total, 0…1. */
export const shareOf = (part: string | number, total: string | number) =>
  Number(total) > 0 ? Math.min(1, Math.max(0, Number(part) / Number(total))) : 0;

/** "29%", "<1%" */
export function shareText(share: number): string {
  const pct = Math.round(share * 100);
  return share > 0 && pct === 0 ? "<1%" : `${pct}%`;
}

/** $ axis: 2 to 4 even steps (1, 2, 2.5 or 5 × 10ⁿ, at least $1), from 0 to just over `max`. */
export function axisTicks(max: number): number[] {
  const rough = Math.max(1, max / 4);
  const pow = 10 ** Math.floor(Math.log10(rough));
  const steps = pow === 1 ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  const step = (steps.find((s) => s * pow >= rough - 1e-9) ?? 10) * pow;
  const count = Math.max(1, Math.ceil(max / step - 1e-9));
  return Array.from({ length: count + 1 }, (_, i) => i * step);
}
