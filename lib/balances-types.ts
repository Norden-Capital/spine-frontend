// Balances (company space): accounts the company tops up (an API, a toll
// pass, ads…). Spine guesses the balance from all the cuts (each with its own
// amount, how often and next day).
// Shared by server and client code. The API shape (BalanceApi.java) lives here only.
import type { DateFormat } from "./prefs";
import { daysBetween, shortDay } from "./repeat-schedule";
import { formatMoney, type PersonRef } from "./transactions-types";

/** DAY / WEEK / MONTH / YEAR = every N units; TIMES_A_MONTH = N times a month. */
export type BalanceUnit = "DAY" | "WEEK" | "MONTH" | "YEAR" | "TIMES_A_MONTH";
/** RED = empty or under the low limit; AMBER = empty within the biggest remind day, or the next cut goes under the limit. */
export type BalanceUrgency = "RED" | "AMBER" | "GREEN";

export type BalanceCategory = {
  id: string;
  name: string;
  icon: string;
  archived?: boolean;
  parentId?: string | null;
  kind?: string;
};

/** One cut series of a balance (a balance has 1 to 10). */
export type BalanceCut = {
  id: string;
  /** Short name, e.g. "Cloud VPS 4" (optional). */
  label: string | null;
  /** The amount of each cut, decimal as text ("12.00"). */
  amount: string;
  unit: BalanceUnit;
  every: number;
  /** This series' next cut date after today, "YYYY-MM-DD". */
  nextCut: string;
};

/** Max cuts on one balance. */
export const MAX_CUTS = 10;

export type Balance = {
  id: string;
  name: string;
  website: string | null;
  logoUrls: string[] | null;
  category: BalanceCategory;
  /** Soonest first. */
  cuts: BalanceCut[];
  /** The soonest cut date after today (all cuts), "YYYY-MM-DD". */
  nextCut: string;
  /** The amount taken on `nextCut`. */
  nextCutAmount: string;
  /** The biggest cut (the low limit must be at least this). */
  biggestCut: string;
  lowLimit: string | null;
  /** Days before empty that send a reminder, biggest first (empty = no reminders). */
  remindDays: number[];
  note: string | null;
  /** The start point: the balance at the end of startDate (last create, recharge or fix). */
  startAmount: string;
  startDate: string;
  /** The guess for today, never below 0. */
  guess: string;
  /** guess / startAmount, 0–100 (the bar). */
  percent: number;
  /** The cost a month of all the cuts together. */
  perMonth: string;
  /** The cut date that takes the guess to $0 (past or today when empty); null = too far. */
  emptyDate: string | null;
  /** Days from today to emptyDate (0 or less when empty). */
  daysLeft: number | null;
  empty: boolean;
  /** The first date the guess is under the low limit. */
  lowFrom: string | null;
  urgency: BalanceUrgency;
  /** True for everyone active in the company (owner and members). */
  canEdit: boolean;
  /** Set when it is in the trash (only the owner sees those). */
  deletedAt?: string | null;
  deletedBy?: PersonRef | null;
};

export type BalanceList = {
  summary: { count: number; perMonth: string; needRecharge: number; red: number; amber: number };
  /** Most urgent first. */
  items: Balance[];
};

export type BalanceHistoryType = "CREATED" | "RECHARGE" | "FIX" | "DELETED" | "RESTORED" | "CUTS";

/**
 * CREATED / RECHARGE / FIX: amount (start amount, money added, real balance typed),
 * guessBefore (RECHARGE, FIX), startAfter, by; RECHARGE and CREATED also transactionId (the expense).
 * DELETED / RESTORED (moved to / out of the trash): by, guessBefore (the guess then).
 * CUTS: count, from / to (first and last cut date), each, total; label / cutId when the backend sends them.
 */
export type BalanceHistoryItem = {
  type: BalanceHistoryType;
  date: string;
  amount: string | null;
  guessBefore: string | null;
  startAfter: string | null;
  transactionId: string | null;
  by: PersonRef | null;
  count: number | null;
  from: string | null;
  to: string | null;
  each: string | null;
  total: string | null;
  /** CUTS: the cut's label (if the backend sends it). */
  label?: string | null;
  /** CUTS: the cut's id (if the backend sends it). */
  cutId?: string | null;
};

/** History newest first. */
export type BalanceDetail = { balance: Balance; history: BalanceHistoryItem[] };

/** Body of POST and PUT /api/balances. */
export type BalanceInput = {
  name: string;
  website: string | null;
  categoryId: string;
  /** 1 to 10 cuts. */
  cuts: BalanceCutInput[];
  /** Create only: the first top-up (also saved as a company expense). Ignored on edit (use fix). */
  startAmount?: string;
  /** Create only: day of the first top-up, yyyy-MM-dd, not in the future. */
  date?: string;
  /** Create only: proof files of the first top-up (at least one). */
  fileIds?: string[];
  lowLimit: string | null;
  /** 0 to 5 days, each 1–365, no duplicates. Empty = no reminders. */
  remindDays: number[];
  note: string | null;
};

/** One cut in the body. Edit: send the saved cut's id to keep its series; new cuts have none. */
export type BalanceCutInput = {
  id?: string;
  label: string | null;
  amount: string;
  unit: BalanceUnit;
  every: number;
  nextCut: string | null;
};

/** The page of one balance (read: everyone). */
export const balancePath = (id: string) => `/balances/${encodeURIComponent(id)}`;
/** Writes (create, edit, delete = move to trash, recharge, fix): everyone in the company. */
export const balanceApiPath = (id?: string) => (id ? `/balances/${encodeURIComponent(id)}` : "/balances");

/* ---------- reminders ---------- */

/** Max reminder days on one balance, and the range of each. */
export const MAX_REMIND_DAYS = 5;
export const REMIND_MIN = 1;
export const REMIND_MAX = 365;
/** The day chips of the form, and the ones on for a new balance. */
export const REMIND_PRESETS = [14, 7, 3, 1];
export const DEFAULT_REMIND_DAYS = [7, 3, 1];

/** "7, 3 and 1 day" / "14 and 7 days" / "7 days" / "" (biggest first). */
export function remindWords(days: number[]): string {
  const list = [...days].sort((a, b) => b - a);
  if (list.length === 0) return "";
  const last = list[list.length - 1];
  const nums = list.length === 1 ? `${last}` : `${list.slice(0, -1).join(", ")} and ${last}`;
  return `${nums} ${last === 1 ? "day" : "days"}`;
}

/* ---------- how often ---------- */

export const UNIT_LIMITS: Record<BalanceUnit, { min: number; max: number }> = {
  DAY: { min: 1, max: 365 },
  WEEK: { min: 1, max: 52 },
  MONTH: { min: 1, max: 24 },
  YEAR: { min: 1, max: 5 },
  TIMES_A_MONTH: { min: 1, max: 31 },
};

/** Quick choices (chips), like the repeat expenses. */
export const FREQUENCY_PRESETS: { label: string; unit: BalanceUnit; every: number }[] = [
  { label: "Every day", unit: "DAY", every: 1 },
  { label: "Every week", unit: "WEEK", every: 1 },
  { label: "Once a month", unit: "MONTH", every: 1 },
];

const MONTH_DAYS = 30.44;
const MONTH_WEEKS = 4.35;

/** "Every day", "Every 3 days", "Every week", "Once a month", "8 times a month"… */
export function frequencyLabel(unit: BalanceUnit, every: number): string {
  const n = every;
  switch (unit) {
    case "TIMES_A_MONTH":
      return n === 1 ? "Once a month" : n === 2 ? "Twice a month" : `${n} times a month`;
    case "DAY":
      return n === 1 ? "Every day" : `Every ${n} days`;
    case "WEEK":
      return n === 1 ? "Every week" : `Every ${n} weeks`;
    case "MONTH":
      return n === 1 ? "Once a month" : `Every ${n} months`;
    case "YEAR":
      return n === 1 ? "Every year" : `Every ${n} years`;
  }
}

/** Short word for the "Each cut" tile: "daily", "weekly", "8× a month"… */
export function frequencyShort(unit: BalanceUnit, every: number): string {
  const n = every;
  switch (unit) {
    case "TIMES_A_MONTH":
      return n === 1 ? "monthly" : `${n}× a month`;
    case "DAY":
      return n === 1 ? "daily" : `every ${n} days`;
    case "WEEK":
      return n === 1 ? "weekly" : `every ${n} weeks`;
    case "MONTH":
      return n === 1 ? "monthly" : `every ${n} months`;
    case "YEAR":
      return n === 1 ? "yearly" : `every ${n} years`;
  }
}

function utc(day: string): Date {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}
const iso = (d: Date) => d.toISOString().slice(0, 10);

function addDays(day: string, n: number): string {
  return iso(new Date(utc(day).getTime() + n * 86_400_000));
}

/** Like Java plusMonths: the day is clamped to the month's last day. */
function addMonths(day: string, n: number): string {
  const d = utc(day);
  const y = d.getUTCFullYear();
  const m = d.getUTCMonth() + n;
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return iso(new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), last))));
}

/** The k-th cut date of the series that starts at `anchor` (same as BalanceMath.cut). */
export function cutDate(anchor: string, unit: BalanceUnit, every: number, k: number): string {
  const n = Math.max(1, every);
  switch (unit) {
    case "DAY":
      return addDays(anchor, k * n);
    case "WEEK":
      return addDays(anchor, 7 * k * n);
    case "MONTH":
      return addMonths(anchor, k * n);
    case "YEAR":
      return addMonths(anchor, 12 * k * n);
    case "TIMES_A_MONTH":
      return addDays(anchor, Math.round((k * MONTH_DAYS) / n));
  }
}

/** Cost a month (same as BalanceMath.perMonth). */
export function monthlyCost(cut: number, unit: BalanceUnit, every: number): number {
  const n = Math.max(1, every);
  const v =
    unit === "DAY"
      ? (cut * MONTH_DAYS) / n
      : unit === "WEEK"
        ? (cut * MONTH_WEEKS) / n
        : unit === "MONTH"
          ? cut / n
          : unit === "YEAR"
            ? cut / (12 * n)
            : cut * n;
  return Math.round(v * 100) / 100;
}

/** A cut for the guess below (numbers, not text). */
export type CutPlan = { amount: number; unit: BalanceUnit; every: number; nextCut: string };

/**
 * Preview of the empty date for a new start: `balance` today, each series starts
 * at its own `nextCut` (after today). Each cut is taken on its own day; the date
 * of the cut that takes the balance to 0 or less. Today when 0; null = too far.
 */
export function guessEmptyDate(balance: number, cuts: CutPlan[], today: string): string | null {
  const live = cuts.filter((c) => c.amount > 0 && !!c.nextCut);
  if (live.length === 0) return null;
  if (balance <= 0) return today;
  let left = Math.round(balance * 100);
  const k = live.map(() => 0);
  const at = live.map((c) => c.nextCut);
  for (let n = 0; n < 20_000; n++) {
    let i = 0;
    for (let j = 1; j < live.length; j++) if (at[j] < at[i]) i = j;
    left -= Math.round(live[i].amount * 100);
    if (left <= 0) return at[i];
    k[i] += 1;
    at[i] = cutDate(live[i].nextCut, live[i].unit, live[i].every, k[i]);
  }
  return null;
}

/** The cuts of a saved balance as plans (for the guess). */
export const cutPlans = (cuts: BalanceCut[]): CutPlan[] =>
  cuts.map((c) => ({ amount: Number(c.amount), unit: c.unit, every: c.every, nextCut: c.nextCut }));

/** The default "Next cut": one step after today (BalanceMath.oneStepAfter). */
export function defaultNextCut(today: string, unit: BalanceUnit, every: number): string {
  return cutDate(today, unit, every, 1);
}

/* ---------- words ---------- */

type Fmt = { dateFormat?: DateFormat; today: string };

/** "7 days", "1 day", "7 weeks", "3 months". */
export function inWords(days: number): string {
  if (days <= 31) return `${days} ${days === 1 ? "day" : "days"}`;
  if (days < 120) return `${Math.round(days / 7)} weeks`;
  return `${Math.round(days / MONTH_DAYS)} months`;
}

/** "~Sat 21 Nov" */
export function aboutDay(day: string, fmt: Fmt): string {
  return `~${shortDay(day, { ...fmt, weekday: true })}`;
}

const daysLeftOf = (b: Pick<Balance, "emptyDate" | "daysLeft">, today: string) =>
  b.daysLeft ?? (b.emptyDate ? daysBetween(today, b.emptyDate) : null);

/** The gray line under a row: "Runs out in 7 days · ~Sat 21 Nov" / "Empty since ~Thu 12 Nov" / "Empty ~Mon 23 Nov". */
export function runsOutLine(b: Pick<Balance, "emptyDate" | "daysLeft" | "empty" | "urgency">, fmt: Fmt): string {
  const days = daysLeftOf(b, fmt.today);
  if (!b.emptyDate || days === null) return "Lasts a long time";
  if (b.empty || days <= 0) return days < 0 ? `Empty since ${aboutDay(b.emptyDate, fmt)}` : "Empty today";
  if (b.urgency === "RED") return `Empty ${aboutDay(b.emptyDate, fmt)}`;
  return `Runs out in ${inWords(days)} · ${aboutDay(b.emptyDate, fmt)}`;
}

/** The hero line (white text): "Runs out in 7 days" / "Empty" / "Below your limit". */
export function heroStatus(b: Pick<Balance, "emptyDate" | "daysLeft" | "empty" | "urgency">, today: string): string {
  if (b.empty) return "Empty";
  if (b.urgency === "RED") return "Below your limit";
  const days = daysLeftOf(b, today);
  if (days === null) return "Lasts a long time";
  return `Runs out in ${inWords(Math.max(0, days))}`;
}

/** The status text on the right of a row (no pill). null = GREEN. */
export function statusText(
  b: Pick<Balance, "emptyDate" | "daysLeft" | "empty" | "urgency" | "lowLimit">,
  today: string
): { tone: "red" | "amber"; label: string } | null {
  if (b.urgency === "RED") {
    if (b.empty) return { tone: "red", label: "Empty" };
    return { tone: "red", label: b.lowLimit ? `Below ${formatMoney(b.lowLimit)}` : "Low" };
  }
  if (b.urgency === "AMBER") {
    const days = daysLeftOf(b, today);
    if (days === null) return { tone: "amber", label: "Low soon" };
    return { tone: "amber", label: days <= 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${inWords(days)}` };
  }
  return null;
}

/** Bar fill 0…1 (the server's percent). */
export const barValue = (b: Pick<Balance, "percent">) => Math.min(1, Math.max(0, (b.percent ?? 0) / 100));

/** Most urgent first: red, then amber, then by empty date (no date last). */
export function byUrgency(a: Balance, b: Balance): number {
  const rank = (u: BalanceUrgency) => (u === "RED" ? 0 : u === "AMBER" ? 1 : 2);
  return (
    rank(a.urgency) - rank(b.urgency) ||
    (a.emptyDate ?? "9999").localeCompare(b.emptyDate ?? "9999") ||
    a.name.localeCompare(b.name)
  );
}
