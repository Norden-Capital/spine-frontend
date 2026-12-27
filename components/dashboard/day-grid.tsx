import Link from "next/link";
import { SectionCard } from "@/components/spine-ui";
import { compactMoney, type Dashboard } from "@/lib/dashboard-types";
import { addDays, filtersToQuery } from "@/lib/filters";
import type { DateFormat } from "@/lib/prefs";
import { daysBetween, shortDay } from "@/lib/repeat-schedule";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { AlwaysThisMonth, NOTE } from "./chart-parts";

/** 4 steps of purple over the panel: more money = stronger (brighter in dark). The day number stays readable on each. */
const LEVEL = [
  "bg-[color-mix(in_oklab,var(--sp-card-front)_18%,var(--sp-panel))] text-(--sp-text)",
  "bg-[color-mix(in_oklab,var(--sp-card-front)_38%,var(--sp-panel))] text-(--sp-text)",
  "bg-[color-mix(in_oklab,var(--sp-card-front)_88%,var(--sp-panel))] text-white",
  "bg-[color-mix(in_oklab,var(--sp-card-front)_82%,black)] text-white dark:bg-[color-mix(in_oklab,var(--sp-card-front)_72%,white)] dark:text-black",
];
const CELL = "flex aspect-square items-center justify-center rounded-[8px] text-[11px] leading-none tabular-nums";
/** A day of the month before or after: stripes, closed (not a link). */
const CLOSED =
  "text-(--sp-text-faint) [--line:6%] dark:[--line:9%] bg-[repeating-linear-gradient(135deg,color-mix(in_oklab,var(--sp-text)_2%,var(--sp-panel))_0_5px,color-mix(in_oklab,var(--sp-text)_var(--line),var(--sp-panel))_5px_10px)]";
/** Desktop: 6 weeks are as high as 5 rows of squares. */
const LOW_CELL = "aspect-[6/5]";
const SWATCH = "size-[11px] rounded-[3px]";

/** Month only: one square a day, Monday first. A day with spending opens the expense list of that day. */
export function DayGrid({
  d,
  dateFormat,
  always,
}: {
  d: Dashboard;
  dateFormat: DateFormat;
  /** Desktop: `d` is always this month, the card is there with no spending too, and it has 6 weeks in every month. */
  always?: boolean;
}) {
  const outOf = new Map(d.daily.current.map((x) => [x.date, Number(x.out)]));
  const days = Array.from({ length: daysBetween(d.from, d.to) + 1 }, (_, i) => {
    const date = addDays(d.from, i);
    return { date, out: outOf.get(date) ?? 0 };
  });
  const spent = days.filter((x) => x.out > 0);
  if (d.period !== "MONTH" || (spent.length === 0 && !always)) return null;

  // By rank, not by amount: one huge day does not make all the others look empty.
  const values = [...new Set(spent.map((x) => x.out))].sort((a, b) => a - b);
  const top = values[values.length - 1];
  const level = (v: number) =>
    values.length === 1 ? 3 : Math.min(3, Math.floor((values.indexOf(v) / (values.length - 1)) * 4));
  const best = spent.filter((x) => x.out === top);
  const lead = (new Date(`${d.from}T00:00:00Z`).getUTCDay() + 6) % 7;
  const cell = always ? cn(CELL, LOW_CELL) : CELL;
  const closed = (n: number, from: string) =>
    Array.from({ length: n }, (_, i) => {
      const date = addDays(from, i);
      return (
        <li key={date} aria-hidden data-closed="">
          <span className={cn(cell, CLOSED)}>{Number(date.slice(8))}</span>
        </li>
      );
    });
  const name = (date: string) => shortDay(date, { dateFormat, weekday: true });

  return (
    <SectionCard title="Days you spend" note={always ? "this month" : undefined}>
      <div className="px-[14px] pt-[2px] pb-[14px]" data-testid="dashboard-days">
        <div aria-hidden className="grid grid-cols-7 gap-[4px] text-center text-[10px] leading-snug text-(--sp-text-muted)">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((w) => (
            <span key={w}>{w}</span>
          ))}
        </div>
        <ul className="mt-[5px] grid grid-cols-7 gap-[4px]">
          {always ? closed(lead, addDays(d.from, -lead)) : null}
          {days.map((x, i) => {
            const day = i + 1;
            const today = x.date === d.today;
            const mark = today && "outline-2 outline-offset-1 outline-(--sp-text) font-semibold";
            const words = `${name(x.date)}${today ? ", today" : ""}: ${x.out > 0 ? formatMoney(x.out) : "nothing"}`;
            return (
              <li key={x.date} style={i === 0 && !always ? { gridColumnStart: lead + 1 } : undefined} aria-hidden={x.date > d.today || undefined}>
                {x.out > 0 ? (
                  <Link
                    href={`/transactions?${filtersToQuery({ from: x.date, to: x.date, type: "EXPENSE" })}`}
                    aria-label={words}
                    className={cn(
                      cell,
                      LEVEL[level(x.out)],
                      "active:scale-95 motion-reduce:active:scale-100",
                      mark || "outline-none",
                      "focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
                    )}
                  >
                    {day}
                  </Link>
                ) : x.date > d.today ? (
                  <span className={cn(cell, "text-(--sp-text-faint)")}>{day}</span>
                ) : (
                  <span className={cn(cell, "bg-(--sp-soft) text-(--sp-text-muted)", mark)}>
                    <span aria-hidden>{day}</span>
                    <span className="sr-only">{words}</span>
                  </span>
                )}
              </li>
            );
          })}
          {always ? closed(42 - lead - days.length, addDays(d.to, 1)) : null}
        </ul>
        <div aria-hidden className="mt-[12px] flex items-center justify-between gap-[8px] text-[10px] leading-snug text-(--sp-text-muted)">
          <span className="flex items-center gap-[5px]">
            <span className={cn(SWATCH, "bg-(--sp-soft) outline outline-(--sp-divider)")} />
            Nothing
          </span>
          <span className={cn("flex items-center gap-[4px]", !values.length && "hidden")}>
            {compactMoney(values[0] ?? 0)}
            {(values.length > 1 ? LEVEL : LEVEL.slice(3)).map((c) => (
              <span key={c} className={cn(SWATCH, c)} />
            ))}
            {values.length > 1 ? compactMoney(top) : null}
          </span>
        </div>
        <p className={cn("mt-[10px]", NOTE)}>
          {!best.length
            ? "No spending yet this month."
            : best.length === 1
            ? `Highest day: ${name(best[0].date)}, ${formatMoney(top)}.`
            : `Highest: ${formatMoney(top)} a day, on ${best.length} days.`}
        </p>
        {always ? <AlwaysThisMonth /> : null}
      </div>
    </SectionCard>
  );
}
