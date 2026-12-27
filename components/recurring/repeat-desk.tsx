"use client";

import Link from "next/link";
import { DueBadge, IconCalendarRepeat, SpBadge, SpMoney, TxHero } from "@/components/spine-ui";
import { useDates } from "@/components/prefs/prefs-provider";
import type { Notice } from "@/components/admin/notice";
import { dueState, repeatLabel, shortDay, type RepeatUnit } from "@/lib/repeat-schedule";
import { duePath, type Occurrence } from "@/lib/recurring-types";
import { signedMoney, txDirection } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { PayCalendar, type PayItem } from "./pay-calendar";
import type { RepeatView } from "./repeat-sheet";
import { SkipOccurrence } from "./skip-occurrence";

/** How many times a unit fits in a year. */
const A_YEAR: Record<RepeatUnit, number> = { DAY: 365, WEEK: 52, MONTH: 12, YEAR: 1 };

/** A company repeat expense or a wallet recurring item. */
export type DeskRepeat = {
  id: string;
  category: string;
  view: RepeatView;
  /** The amount in the currency of `total` (the wallet has two). */
  value: number;
  repeat: PayItem["repeat"];
  /** The oldest reminder that waits (company). */
  due?: Occurrence;
  /** Dates that already have a reminder (company). */
  waiting?: string[];
};
const yearly = (r: DeskRepeat) => (r.value * A_YEAR[r.view.unit]) / r.view.every;

type Row = {
  r: DeskRepeat;
  v: RepeatView;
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
 * Desktop only: company repeat expenses, or the wallet's own (they are added by themselves, so nothing waits). Left: all of them,
 * the ones that wait first, with Add and Skip in the row. Right: what they cost and on which days. A click opens the same sheet as on the phone.
 */
export function RepeatDesk({
  items,
  tag,
  total,
  today,
  onOpen,
  onNotice,
}: {
  items: DeskRepeat[];
  /** On the card: "Company". */
  tag: string;
  /** Writes a sum of `value`s: "$120.00". */
  total: (n: number) => string;
  today: string;
  onOpen: (id: string) => void;
  onNotice: (n: Notice) => void;
}) {
  const rows: Row[] = items
    .map((r) => {
      const v = r.view;
      const waiting = r.due;
      const paused = v.paused || Boolean(v.pausedUntil && v.pausedUntil > today);
      const group: Row["group"] = waiting ? "now" : paused ? "paused" : v.nextDate === null ? "finished" : "later";
      return { r, v, due: waiting, group };
    })
    .sort((a, b) => (a.v.nextDate ?? "").localeCompare(b.v.nextDate ?? "") || a.v.name.localeCompare(b.v.name));

  return (
    <div className="dk-rep-box hidden lg:block" data-testid="repeat-desk">
      <div className="dk-rep-grid">
        <div className="dk-table dk-rep-table" data-testid="repeat-desk-list">
          <div aria-hidden className="dk-rep-row dk-user-head">
            <span />
            <span>Name</span>
            <span>Next date</span>
            <span className="text-right">Amount</span>
            <span />
          </div>
          {GROUPS.map((g) => {
            const list = rows.filter((x) => x.group === g.key);
            return list.length ? (
              <section key={g.key} aria-label={g.title}>
                <h2 className="flex items-center gap-[8px] px-[10px] pt-[12px] pb-[6px] text-[0.9375rem] leading-snug font-medium text-(--sp-text)">
                  {g.key === "later" && !rows.some((x) => x.group === "now") ? "Coming" : g.title}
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
          <Cost rows={rows} tag={tag} total={total} />
          <PayCalendar
            items={rows.map(({ r, v }) => ({
              id: r.id,
              name: v.name,
              type: v.type,
              value: r.value,
              amount: signedMoney(v.amount, txDirection(v.type), v.currency),
              repeat: r.repeat,
              waiting: r.waiting,
            }))}
            today={today}
            total={total}
            onOpen={onOpen}
          />
        </div>
      </div>
    </div>
  );
}

/** The purple card: a month, a year, how many. */
function Cost({ rows, tag, total }: { rows: Row[]; tag: string; total: (n: number) => string }) {
  const active = rows.filter((x) => !x.v.paused && !x.v.pausedUntil && x.v.nextDate !== null);
  const sum = (type: "EXPENSE" | "INCOME") =>
    active.filter((x) => x.v.type === type).reduce((n, x) => n + yearly(x.r), 0);
  const out = sum("EXPENSE");
  const income = sum("INCOME");
  /** "$14,820", "14,820 MAD": no cents. */
  const whole = (n: number) => total(Math.round(n)).replace(".00", "");
  return (
    <TxHero
      icon={<IconCalendarRepeat aria-hidden />}
      tag={tag}
      title="Your repeats cost about"
      meta={[`${whole(out)} a year`, income ? `${whole(income)} in` : null, `${active.length} active`].filter(Boolean).join(" · ")}
      amount={total(out / 12)}
      kind="a month"
    />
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
          {repeatLabel(v.unit, v.every)} · {r.category}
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
      <SpMoney direction={dir} className="text-right text-[0.875rem] font-semibold">
        {signedMoney(v.amount, dir, v.currency)}
      </SpMoney>
      <span className="relative flex justify-end gap-[6px] empty:hidden">
        {due ? (
          <>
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
            {due.canEdit ? (
              <SkipOccurrence
                id={due.id}
                dueDate={due.dueDate}
                onDone={onNotice}
                label="Skip"
                className={cn(SMALL, "dk-rep-skip")}
              />
            ) : null}
          </>
        ) : null}
      </span>
    </li>
  );
}
