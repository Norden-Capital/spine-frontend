"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { DueBadge, IconBack, IconChevronRight, SpBadge } from "@/components/spine-ui";
import { Tip } from "@/components/ui/tip";
import { useDates } from "@/components/prefs/prefs-provider";
import { TONE } from "@/components/desktop/desk-parts";
import type { Notice } from "@/components/admin/notice";
import { dueState, repeatLabel, shortDay, type RepeatUnit } from "@/lib/repeat-schedule";
import { repeatDatesIn } from "@/lib/repeat-dates";
import { duePath, type CompanyRecurring, type Occurrence } from "@/lib/recurring-types";
import { longMonth } from "@/components/filters/period";
import { addMonths, formatMoney, monthOf, signedMoney, txDirection } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import type { RepeatView } from "./repeat-sheet";
import { SkipOccurrence } from "./skip-occurrence";

/** How many times a unit fits in a year. */
const A_YEAR: Record<RepeatUnit, number> = { DAY: 365, WEEK: 52, MONTH: 12, YEAR: 1 };
const yearly = (r: CompanyRecurring) => (Number(r.amount) * A_YEAR[r.unit]) / r.every;

type Row = {
  r: CompanyRecurring;
  v: RepeatView;
  /** The oldest reminder that waits. */
  due: Occurrence | undefined;
  group: "now" | "later" | "paused" | "finished";
};
const GROUPS: { key: Row["group"]; title: string }[] = [
  { key: "now", title: "Waiting for you" },
  { key: "later", title: "Later" },
  { key: "paused", title: "Paused" },
  { key: "finished", title: "Finished" },
];

/**
 * Desktop only: company repeat expenses. Left: all of them, the ones that
 * wait first, with Add and Skip in the row. Right: what they cost and on which days. A click opens the same sheet as on the phone.
 */
export function RepeatDesk({
  items,
  due,
  view,
  today,
  onOpen,
  onNotice,
}: {
  items: CompanyRecurring[];
  due: Occurrence[];
  view: (r: CompanyRecurring) => RepeatView;
  today: string;
  onOpen: (id: string) => void;
  onNotice: (n: Notice) => void;
}) {
  const rows: Row[] = items
    .map((r) => {
      const v = view(r);
      const waiting = due.find((o) => o.recurringId === r.id);
      const paused = v.paused || Boolean(v.pausedUntil && v.pausedUntil > today);
      const group: Row["group"] = waiting ? "now" : paused ? "paused" : v.nextDate === null ? "finished" : "later";
      return { r, v, due: waiting, group };
    })
    .sort((a, b) => (a.v.nextDate ?? "").localeCompare(b.v.nextDate ?? "") || a.v.name.localeCompare(b.v.name));

  return (
    <div className="dk-rep-box hidden lg:block" data-testid="repeat-desk">
      <div className="dk-rep-grid">
        <div className="dk-table dk-rep-table" data-testid="repeat-desk-list">
          {GROUPS.map((g) => {
            const list = rows.filter((x) => x.group === g.key);
            return list.length ? (
              <section key={g.key} aria-label={g.title}>
                <h2 className="flex items-center gap-[8px] px-[10px] pt-[18px] pb-[6px] text-[0.9375rem] leading-snug font-medium text-(--sp-text)">
                  {g.title}
                  <span className="text-[0.75rem] font-normal text-(--sp-text-muted)">{list.length}</span>
                </h2>
                <ul>
                  {list.map((x) => (
                    <RepeatLine key={x.r.id} row={x} today={today} onOpen={onOpen} onNotice={onNotice} />
                  ))}
                </ul>
              </section>
            ) : null;
          })}
        </div>

        <div className="dk-rep-side flex flex-col gap-[14px]">
          <Cost rows={rows} />
          <PayCalendar items={items} due={due} today={today} onOpen={onOpen} />
        </div>
      </div>
    </div>
  );
}

/** The purple card: a month, a year, how many. */
function Cost({ rows }: { rows: Row[] }) {
  const active = rows.filter((x) => !x.v.paused && !x.v.pausedUntil && x.v.nextDate !== null);
  const sum = (type: "EXPENSE" | "INCOME") =>
    active.filter((x) => x.r.type === type).reduce((total, x) => total + yearly(x.r), 0);
  const out = sum("EXPENSE");
  const income = sum("INCOME");
  const facts: [string, string][] = [
    ["A year", formatMoney(out)],
    ["Active", String(active.length)],
    ...(income ? ([["Money in, a month", formatMoney(income / 12)]] as [string, string][]) : []),
  ];
  return (
    <section aria-label="What repeats cost" className="rounded-[26px] bg-(--sp-card-front) px-[18px] py-[16px] text-white">
      <p className="text-[0.75rem] leading-snug text-white/80">Your repeats cost about</p>
      <p className="mt-[2px] text-[1.875rem] leading-tight font-semibold tabular-nums">
        {formatMoney(out / 12)} <span className="text-[0.8125rem] font-normal text-white/80">a month</span>
      </p>
      <dl className="mt-[12px] flex gap-[22px] border-t border-white/25 pt-[10px]">
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt className="text-[0.6875rem] leading-snug text-white/80">{name}</dt>
            <dd className="text-[0.9375rem] leading-snug font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

const SMALL = "h-[34px] min-h-0 rounded-full px-[14px] py-0 text-[0.75rem] font-medium";

function RepeatLine({
  row: { r, v, due, group },
  today,
  onOpen,
  onNotice,
}: {
  row: Row;
  today: string;
  onOpen: (id: string) => void;
  onNotice: (n: Notice) => void;
}) {
  const dates = useDates();
  const fmt = { dateFormat: dates.settings.dateFormat, today };
  const date = due?.dueDate ?? v.nextDate;
  const info = dueState(date, today, {
    // A reminder that waits still waits when the repeat is paused after it.
    paused: due ? false : v.paused,
    pausedUntil: due ? null : v.pausedUntil,
    dateFormat: fmt.dateFormat,
  });
  const dir = txDirection(v.type);
  return (
    <li
      data-testid="repeat-desk-row"
      className={cn(
        "dk-rep-row relative rounded-[18px] transition-colors hover:bg-(--sp-soft)",
        (group === "paused" || group === "finished") && "opacity-65",
      )}
    >
      <span className="flex size-[38px] items-center justify-center rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[17px]">
        {v.logo}
      </span>
      <span className="min-w-0">
        {/* The whole row opens it; Add and Skip lie above this. */}
        <button
          type="button"
          onClick={() => onOpen(r.id)}
          className="block max-w-full truncate rounded-[6px] text-left text-[0.875rem] leading-snug font-medium text-(--sp-text) outline-none after:absolute after:inset-0 after:rounded-[18px] after:content-[''] focus-visible:after:ring-3 focus-visible:after:ring-(--sp-ring) focus-visible:after:ring-inset"
        >
          {v.name}
        </button>
        <span className="block truncate text-[0.75rem] leading-snug">
          {repeatLabel(v.unit, v.every)} · {r.category.name}
        </span>
      </span>
      <span className="min-w-0">
        {group === "finished" ? (
          <SpBadge>Finished</SpBadge>
        ) : (
          <>
            {group !== "paused" && date ? (
              <span className="block text-[0.8125rem] leading-snug whitespace-nowrap text-(--sp-text)">
                {shortDay(date, { ...fmt, weekday: true })}
              </span>
            ) : null}
            {info && info.state !== "later" ? <DueBadge state={info.state} label={info.label} /> : null}
          </>
        )}
      </span>
      <span className="text-right text-[0.875rem] font-semibold text-(--sp-text) tabular-nums">
        {signedMoney(v.amount, dir)}
      </span>
      <span className="relative flex justify-end gap-[6px] empty:hidden">
        {due ? (
          <>
            {due.canEdit ? (
              <SkipOccurrence
                id={due.id}
                dueDate={due.dueDate}
                onDone={onNotice}
                label="Skip"
                className={cn(SMALL, "dk-rep-skip")}
              />
            ) : null}
            <Link
              href={duePath(due.id)}
              aria-label={`Add ${v.name}`}
              className={cn(
                SMALL,
                "inline-flex items-center bg-(--sp-text) text-(--sp-panel) outline-none hover:opacity-85 focus-visible:ring-3 focus-visible:ring-(--sp-ring)",
              )}
            >
              Add
            </Link>
          </>
        ) : null}
      </span>
    </li>
  );
}

const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const NAV =
  "flex size-[32px] items-center justify-center rounded-full bg-(--sp-soft) text-(--sp-text) outline-none hover:brightness-95 focus-visible:ring-3 focus-visible:ring-(--sp-ring) disabled:pointer-events-none disabled:opacity-35 [&_svg]:size-[14px]";

/** On which days money goes out (purple) or comes in (yellow), from today on. A click on a day marks it in the list. */
function PayCalendar({
  items,
  due,
  today,
  onOpen,
}: {
  items: CompanyRecurring[];
  due: Occurrence[];
  today: string;
  onOpen: (id: string) => void;
}) {
  const dates = useDates();
  const [month, setMonth] = useState(monthOf(today));
  const [picked, setPicked] = useState<string | null>(null);

  const [y, m] = month.split("-").map(Number);
  const length = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const before = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const dayOf = (n: number) => `${month}-${String(n).padStart(2, "0")}`;

  const byDay = new Map<string, CompanyRecurring[]>();
  for (const r of items) {
    const days = new Set(repeatDatesIn(r, dayOf(1), dayOf(length), today));
    // A reminder that waits counts too; the others of this repeat were saved or skipped.
    for (const o of due) if (o.recurringId === r.id && o.dueDate >= today && monthOf(o.dueDate) === month) days.add(o.dueDate);
    for (const d of days) byDay.set(d, [...(byDay.get(d) ?? []), r]);
  }
  const all = [...byDay.values()].flat();
  const out = all.filter((r) => r.type === "EXPENSE").reduce((total, r) => total + Number(r.amount), 0);

  return (
    <section aria-label="Payment days" className="dk-rep-fill flex flex-col rounded-[24px] bg-(--sp-panel) p-[14px]">
      <div className="flex items-center gap-[6px]">
        <div className="mr-auto min-w-0">
          <h2 className="text-[0.9375rem] leading-snug font-medium text-(--sp-text)">{longMonth(month)}</h2>
          <p className="text-[0.6875rem] leading-snug text-(--sp-text-muted)">
            {out ? `${formatMoney(out)} ${month === monthOf(today) ? "still to pay" : "to pay"}` : "Nothing to pay"}
          </p>
        </div>
        <button
          type="button"
          aria-label="Month before"
          className={NAV}
          disabled={month <= monthOf(today)}
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <IconBack aria-hidden />
        </button>
        <button type="button" aria-label="Month after" className={NAV} onClick={() => setMonth(addMonths(month, 1))}>
          <IconChevronRight aria-hidden />
        </button>
      </div>

      <div className="mt-[8px] grid max-h-[290px] flex-1 auto-rows-[minmax(32px,1fr)] grid-cols-7 grid-rows-[auto] gap-[3px] text-center text-[0.75rem] tabular-nums">
        {WEEK.map((d) => (
          <span key={d} aria-hidden className="pb-[2px] text-[0.625rem] text-(--sp-text-faint)">
            {d}
          </span>
        ))}
        {Array.from({ length: before }, (_, i) => (
          <span key={`b${i}`} />
        ))}
        {Array.from({ length }, (_, i) => {
          const day = dayOf(i + 1);
          const list = byDay.get(day);
          const cls = cn(
            "flex min-h-[32px] items-center justify-center rounded-[10px]",
            day === today && "ring-2 ring-(--sp-text) ring-inset",
          );
          if (!list) {
            return (
              <span key={day} className={cn(cls, day < today ? "text-(--sp-text-faint)" : "text-(--sp-text)")}>
                {i + 1}
              </span>
            );
          }
          const names = list.map((r) => r.description || r.category.name).join(", ");
          return (
            <Tip key={day} label={names} side="top">
<button
              type="button"
              aria-pressed={day === picked}
              aria-label={`${dates.day(day)}: ${names}`}
              
              onClick={() => setPicked(day === picked ? null : day)}
              className={cn(
                cls,
                "font-semibold outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring)",
                day === picked
                  ? "bg-(--sp-card-front) text-white"
                  : TONE[list.every((r) => r.type === "INCOME") ? "in" : "out"],
              )}
            >
              {i + 1}
            </button>
</Tip>
          );
        })}
      </div>

      <ul className="mt-[12px] flex flex-col gap-[4px]" aria-label="Payments of this month">
        {[...byDay.keys()].sort().flatMap((day) =>
          byDay.get(day)!.map((r) => (
            <li key={`${day}-${r.id}`}>
              <button
                type="button"
                onClick={() => onOpen(r.id)}
                className={cn(
                  "flex w-full items-center gap-[8px] rounded-[14px] px-[12px] py-[9px] text-left text-[0.75rem] leading-snug outline-none hover:brightness-97 focus-visible:ring-3 focus-visible:ring-(--sp-ring)",
                  day === picked ? TONE[r.type === "INCOME" ? "in" : "out"] : "bg-(--sp-soft) text-(--sp-text)",
                )}
              >
                <DayText>{shortDay(day, { dateFormat: dates.settings.dateFormat, today })}</DayText>
                <span className="min-w-0 flex-1 truncate font-medium">{r.description || r.category.name}</span>
                <span className="font-semibold tabular-nums">{formatMoney(r.amount)}</span>
              </button>
            </li>
          )),
        )}
      </ul>
    </section>
  );
}

const DayText = ({ children }: { children: ReactNode }) => (
  <span className="shrink-0 whitespace-nowrap opacity-65">{children}</span>
);
