"use client";

import { useRef, useState, type KeyboardEvent } from "react";
import {
  axisTicks,
  changeWithPercent,
  compactMoney,
  monthName,
  rangeName,
  sameDaysOfMonthBefore,
  shortMonth,
  type Dashboard,
} from "@/lib/dashboard-types";
import { formatMoney, signedMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { NOTE, NothingToDraw, Plot } from "./chart-parts";

const BASE = 170;

/**
 * Spending by month: 12 bars, $ axis, dashed average. One month is always selected (first the last
 * one): its exact numbers are under the chart. Tap a bar, or use the arrow keys, for another month.
 * Quarter / year: the other months of the period are a lighter purple.
 */
export function MonthChart({
  data,
  grow,
}: {
  data: Pick<Dashboard, "period" | "from" | "to" | "today" | "months" | "daily">;
  /** Desktop: this much taller (px), so the columns of Home end on the same line. */
  grow?: number;
}) {
  const H = BASE + (grow ?? 0);
  const { months, today } = data;
  const last = months.length - 1;
  const [picked, setPicked] = useState(last);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const spent = months.map((m) => Math.max(0, Number(m.out) || 0));
  const max = Math.max(0, ...spent);
  const m = months[picked];
  if (!max || !m) return <NothingToDraw>No expenses in these 12 months.</NothingToDraw>;

  const thisMonth = today.slice(0, 7);
  const ticks = axisTicks(max);
  const top = ticks[ticks.length - 1];
  const y = (v: number) => (v / top) * H;

  // Finished months only (this month is not over), from the first one with spending: the
  // empty months before we used Spine do not count. Under 2 months with spending: no average.
  const start = spent.findIndex((v) => v > 0);
  const done = spent.filter((_, i) => i >= start && months[i].month < thisMonth);
  const avg = done.filter((v) => v > 0).length >= 2 ? done.reduce((t, v) => t + v, 0) / done.length : null;

  // Its name goes on the side where the 5 bars stay under the line (and hold no selected month);
  // with no such side it is said under the chart, so it never hides a bar.
  const clear = (from: number) =>
    avg !== null && (picked < from || picked > from + 4) && spent.slice(from, from + 5).every((v) => v <= avg);
  const avgSide = clear(0) ? "left-[2px]" : clear(months.length - 5) ? "right-[2px]" : null;

  const inPeriod = (month: string) => month >= data.from.slice(0, 7) && month <= data.to.slice(0, 7);
  const several = months.filter((x) => inPeriod(x.month)).length > 1;

  // This month is compared with the same days of the month before, when we have its days.
  const isNow = m.month === thisMonth;
  const before = months[picked - 1];
  const sameDays = isNow ? sameDaysOfMonthBefore(data) : null;
  const versus = sameDays
    ? { name: sameDays.name, out: sameDays.out }
    : before
      ? { name: isNow ? `all of ${monthName(before.month)}` : monthName(before.month), out: before.out }
      : null;

  const onKeyDown = (e: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowLeft: picked - 1,
      ArrowDown: picked - 1,
      ArrowRight: picked + 1,
      ArrowUp: picked + 1,
      Home: 0,
      End: last,
    };
    if (!(e.key in moves)) return;
    e.preventDefault();
    const to = Math.min(last, Math.max(0, moves[e.key]));
    setPicked(to);
    buttons.current[to]?.focus();
  };

  return (
    <div className="px-[14px] pt-[10px] pb-[14px]" data-testid="month-chart" data-grow={grow}>
      <Plot ticks={ticks} height={H}>
        {avg !== null ? (
          <span
            aria-hidden
            className="absolute inset-x-0 border-t-[1.5px] border-dashed border-(--sp-text-muted)"
            style={{ bottom: y(avg) }}
          />
        ) : null}
        <div role="radiogroup" aria-label="Month" onKeyDown={onKeyDown} className="absolute inset-0 flex">
          {months.map((x, i) => {
            const on = i === picked;
            return (
              // The whole column is the tap area, not only the bar.
              <button
                key={x.month}
                ref={(el) => {
                  buttons.current[i] = el;
                }}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={`${monthName(x.month)} ${x.month.slice(0, 4)}${x.month === thisMonth ? " so far" : ""}: ${formatMoney(x.out)}`}
                tabIndex={on ? 0 : -1}
                onClick={() => setPicked(i)}
                className="relative flex h-full min-w-0 flex-1 touch-manipulation items-end rounded-[4px] px-[2px] outline-none focus-visible:ring-2 focus-visible:ring-(--sp-ring)"
              >
                {on ? (
                  <span
                    aria-hidden
                    className="absolute left-1/2 -translate-x-1/2 rounded-[3px] bg-(--sp-panel) px-[2px] text-[10px] leading-none font-semibold whitespace-nowrap text-(--sp-text) tabular-nums"
                    style={{ bottom: y(spent[i]) + 5 }}
                  >
                    {compactMoney(spent[i])}
                  </span>
                ) : null}
                <span
                  aria-hidden
                  className={cn(
                    "block w-full rounded-t-[5px]",
                    on
                      ? "bg-(--sp-card-front)"
                      : several && inPeriod(x.month)
                        ? "bg-[color-mix(in_oklab,var(--sp-card-front)_45%,var(--sp-panel))]"
                        : "bg-[color-mix(in_oklab,var(--sp-text)_18%,transparent)]"
                  )}
                  // A small month still shows a thin bar; an empty one shows none.
                  style={{ height: spent[i] > 0 ? Math.max(2, y(spent[i])) : 0 }}
                />
              </button>
            );
          })}
        </div>
        {avg !== null && avgSide ? (
          <span
            className={cn(
              "pointer-events-none absolute rounded-[4px] bg-(--sp-panel) px-[3px] text-[10px] leading-snug font-medium text-(--sp-text-muted)",
              avgSide
            )}
            style={{ bottom: y(avg) + 3 }}
          >
            Average {compactMoney(avg)}
          </span>
        ) : null}
      </Plot>
      <div aria-hidden className="mt-[6px] flex pl-[38px]">
        {months.map((x, i) => (
          <span
            key={x.month}
            className={cn(
              "min-w-0 flex-1 text-center text-[10px] leading-snug",
              i === picked ? "font-semibold text-(--sp-text)" : "text-(--sp-text-faint)"
            )}
          >
            {shortMonth(x.month)[0]}
          </span>
        ))}
      </div>
      <div aria-live="polite" data-testid="month-chart-detail" className="mt-[12px] rounded-[14px] bg-(--sp-soft) px-[12px] py-[10px]">
        <p className="text-[0.75rem] leading-snug font-medium text-(--sp-text)">
          {monthName(m.month)} {m.month.slice(0, 4)}
          {isNow ? " so far" : ""}
        </p>
        <dl className="mt-[6px] flex flex-wrap justify-between gap-x-[8px] gap-y-[4px]">
          {[
            { label: "Out", value: signedMoney(m.out, "out") },
            { label: "In", value: signedMoney(m.in, "in") },
            { label: "Net", value: signedMoney((Number(m.in) - Number(m.out)).toFixed(2), "net") },
          ].map((n) => (
            <div key={n.label}>
              <dt className="text-[0.625rem] leading-snug text-(--sp-text-muted)">{n.label}</dt>
              <dd className="text-[0.75rem] leading-snug font-semibold text-(--sp-text) tabular-nums">{n.value}</dd>
            </div>
          ))}
        </dl>
        {versus ? (
          <p className={cn("mt-[6px]", NOTE)}>
            Spending vs {versus.name}: {changeWithPercent(m.out, versus.out)}
          </p>
        ) : null}
      </div>
      <p className={cn("mt-[10px]", NOTE)}>
        {avg !== null && !avgSide ? `Dashed line: average ${compactMoney(avg)}. ` : ""}
        {several ? `Purple: the months of ${periodWords(data)}. ` : ""}Tap a month to see its numbers.
      </p>
    </div>
  );
}

function periodWords(d: Pick<Dashboard, "period" | "from" | "to" | "today">): string {
  const y = d.from.slice(0, 4);
  if (d.period === "YEAR") return y;
  if (d.period === "CUSTOM") return rangeName(d.from, d.to, d.today);
  return d.today >= d.from && d.today <= d.to ? "this quarter" : `Q${Math.floor((Number(d.from.slice(5, 7)) - 1) / 3) + 1} ${y}`;
}
