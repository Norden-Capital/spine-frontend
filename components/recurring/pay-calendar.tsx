"use client";

import { useState } from "react";
import { BottomSheet, IconBack, IconChevronRight, SpMoney } from "@/components/spine-ui";
import { Tip } from "@/components/ui/tip";
import { useDates } from "@/components/prefs/prefs-provider";
import { TONE } from "@/components/desktop/desk-parts";
import { longMonth } from "@/components/filters/period";
import { addDays } from "@/lib/filters";
import { repeatDatesIn } from "@/lib/repeat-dates";
import { addMonths, monthOf, type TxType } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";

export type PayItem = {
  id: string;
  name: string;
  type: TxType;
  /** In the currency of `total`. */
  value: number;
  /** With its sign and its own currency: "−$20.00". */
  amount: string;
  repeat: Parameters<typeof repeatDatesIn>[0];
  /** Dates that already have a reminder. */
  waiting?: string[];
};

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const ROUND =
  "flex h-[32px] items-center justify-center rounded-full bg-(--sp-soft) text-(--sp-text) outline-none hover:brightness-95 focus-visible:ring-3 focus-visible:ring-(--sp-ring) disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-[14px]";

/**
 * Desktop only: on which days money goes out (purple) or comes in (yellow), from today on. Always 6 weeks; the days of
 * the months around are muted. Hover = the bills of the day with their amounts, a click opens the bill.
 */
export function PayCalendar({
  items,
  today,
  total,
  onOpen,
}: {
  items: PayItem[];
  today: string;
  /** Writes a sum: "$120.00". */
  total: (n: number) => string;
  onOpen: (id: string) => void;
}) {
  const dates = useDates();
  const now = monthOf(today);
  const [month, setMonth] = useState(now);
  // A day with more than one bill: choose which one to open.
  const [day, setDay] = useState<string | null>(null);
  const [choose, setChoose] = useState(false);

  const first = `${month}-01`;
  const start = addDays(first, -((new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7));
  const cells = Array.from({ length: 42 }, (_, i) => addDays(start, i));

  const byDay = new Map<string, PayItem[]>();
  for (const it of items) {
    const days = new Set(repeatDatesIn(it.repeat, cells[0], cells[41], today));
    // A reminder that waits counts too; the others of this repeat were saved or skipped.
    for (const d of it.waiting ?? []) if (d >= today && d >= cells[0] && d <= cells[41]) days.add(d);
    for (const d of days) byDay.set(d, [...(byDay.get(d) ?? []), it]);
  }
  const out = [...byDay]
    .filter(([d]) => monthOf(d) === month)
    .flatMap(([, list]) => list)
    .filter((it) => it.type === "EXPENSE")
    .reduce((sum, it) => sum + it.value, 0);
  const chosen = day ? (byDay.get(day) ?? []) : [];

  return (
    <section aria-label="Payment days" className="dk-rep-fill flex flex-col rounded-[24px] bg-(--sp-panel) p-[14px]">
      <div className="flex items-center gap-[6px]">
        <div className="mr-auto min-w-0">
          <h2 className="truncate text-[0.9375rem] leading-snug font-medium text-(--sp-text)">{longMonth(month)}</h2>
          <p className="truncate text-[0.6875rem] leading-snug text-(--sp-text-muted)">
            {out ? `${total(out)} ${month === now ? "still to pay" : "to pay"}` : "Nothing to pay"}
          </p>
        </div>
        <button
          type="button"
          className={cn(ROUND, "px-[12px] text-[0.75rem] font-medium")}
          disabled={month === now}
          onClick={() => setMonth(now)}
        >
          Today
        </button>
        <button
          type="button"
          aria-label="Month before"
          className={cn(ROUND, "w-[32px]")}
          disabled={month <= now}
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <IconBack aria-hidden />
        </button>
        <button type="button" aria-label="Month after" className={cn(ROUND, "w-[32px]")} onClick={() => setMonth(addMonths(month, 1))}>
          <IconChevronRight aria-hidden />
        </button>
      </div>

      <div className="dk-pay-days mt-[8px] grid flex-1 grid-cols-7 text-center text-[0.75rem] tabular-nums">
        {WEEK.map((d) => (
          <span key={d} aria-hidden className="pb-[2px] text-[0.625rem] text-(--sp-text-faint)">
            {d}
          </span>
        ))}
        {cells.map((d) => {
          const list = byDay.get(d);
          const other = monthOf(d) !== month;
          const cls = cn(
            "flex items-center justify-center rounded-[10px]",
            d === today && "ring-2 ring-(--sp-text) ring-inset",
          );
          const n = Number(d.slice(8));
          if (!list) {
            return (
              <span
                key={d}
                className={cn(cls, other ? "text-(--sp-text-faint) opacity-50" : d < today ? "text-(--sp-text-faint)" : "text-(--sp-text)")}
              >
                {n}
              </span>
            );
          }
          return (
            <Tip
              key={d}
              side="top"
              label={
                <span className="flex flex-col gap-[3px]">
                  {list.map((it) => (
                    <span key={it.id} className="flex justify-between gap-[14px] tabular-nums">
                      <span>{it.name}</span>
                      <span className="font-semibold">{it.amount}</span>
                    </span>
                  ))}
                </span>
              }
            >
              <button
                type="button"
                aria-label={`${dates.day(d)}: ${list.map((it) => `${it.name} ${it.amount}`).join(", ")}`}
                onClick={() => {
                  if (list.length === 1) return onOpen(list[0].id);
                  setDay(d);
                  setChoose(true);
                }}
                className={cn(
                  cls,
                  "font-semibold outline-none hover:brightness-95 focus-visible:ring-3 focus-visible:ring-(--sp-ring)",
                  TONE[list.every((it) => it.type === "INCOME") ? "in" : "out"],
                  other && "opacity-40",
                )}
              >
                {n}
              </button>
            </Tip>
          );
        })}
      </div>

      <BottomSheet open={choose} onOpenChange={setChoose} title={day ? dates.day(day) : ""} description="Choose one to open it.">
        <ul className="flex flex-col gap-[6px]">
          {chosen.map((it) => (
            <li key={it.id}>
              <button
                type="button"
                onClick={() => {
                  setChoose(false);
                  onOpen(it.id);
                }}
                className="flex w-full items-center justify-between gap-[12px] rounded-[16px] bg-(--sp-soft) px-[14px] py-[12px] text-left text-[0.8125rem] text-(--sp-text) outline-none hover:brightness-97 focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
              >
                <span className="min-w-0 truncate font-medium">{it.name}</span>
                <SpMoney direction={it.type === "INCOME" ? "in" : "out"} className="font-semibold">
                  {it.amount}
                </SpMoney>
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </section>
  );
}
