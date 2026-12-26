"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconCloseGlyph, IconRepeat } from "@/components/spine-ui";
import { BalancesIcon } from "@/components/balances/balance-parts";
import { useDates } from "@/components/prefs/prefs-provider";
import { aboutDay, balancePath, byUrgency, runsOutLine, statusText, type Balance } from "@/lib/balances-types";
import type { ComingItem } from "@/lib/dashboard-types";
import { daysBetween, dueState, shortDay } from "@/lib/repeat-schedule";
import { duePath, type Occurrence } from "@/lib/recurring-types";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { Tip } from "@/components/ui/tip";
import { useDesk } from "./desk-data";
import { TONE } from "./desk-parts";

const DAYS = 14;
/** Low balances and waiting repeats always show; later dates only up to this many. */
const MAX_LATER = 8;

type Event = {
  key: string;
  type: string;
  tone: "bal" | "rep";
  when: string;
  sort: string;
  title: string;
  href: string;
  amount: string;
  text: ReactNode;
  action?: ReactNode;
};

const BUTTON =
  "mt-[8px] flex h-[34px] w-full items-center justify-center rounded-full bg-(--sp-panel) text-[0.75rem] font-medium text-(--sp-text) outline-none transition hover:bg-(--dk-hover) focus-visible:ring-3 focus-visible:ring-(--sp-ring)";

/** Desktop only: the right column, closed until you open it from the top bar: what the company has to pay or top up in the next 14 days. */
export function ComingUp() {
  const { data, loading, today, reload, recharge, side, setSide } = useDesk();
  const open = side === "coming";
  const dates = useDates();
  const dateFormat = dates.settings.dateFormat;
  const pathname = usePathname();
  const failed = data && (!data.due || !data.balances || !data.coming);

  const balanceEvent = (b: Balance): Event => {
    const status = statusText(b, today);
    const now = b.urgency === "RED";
    return {
      key: `b-${b.id}`,
      type: b.empty ? "Balance empty" : now ? "Balance low" : "Balance",
      tone: "bal",
      when: now || !b.emptyDate ? "Now" : aboutDay(b.emptyDate, { today, dateFormat }),
      sort: now ? "" : (b.emptyDate ?? today),
      title: b.name,
      href: balancePath(b.id),
      amount: formatMoney(b.guess),
      text: now ? (
        <>
          About {formatMoney(b.guess)} left.{" "}
          <span className="font-medium text-(--sp-due-red-text)">{status?.label}.</span>
        </>
      ) : (
        <span className="font-medium text-(--sp-due-soon-text)">
          {runsOutLine(b, { today, dateFormat }).split(" · ")[0]}.
        </span>
      ),
      action: (
        <button type="button" className={BUTTON} onClick={() => recharge(b)} aria-label={`Recharge ${b.name}`}>
          Recharge
        </button>
      ),
    };
  };

  const dueEvent = (o: Occurrence): Event => {
    const late = daysBetween(today, o.dueDate) <= 0;
    const title = o.description || o.category.name;
    return {
      key: `d-${o.id}`,
      type: o.type === "INCOME" ? "Repeat income" : "Repeat",
      tone: "rep",
      when: late
        ? (dueState(o.dueDate, today, { dateFormat })?.label ?? "Now")
        : shortDay(o.dueDate, { dateFormat, today, weekday: true }),
      sort: late ? "0" : o.dueDate,
      title,
      href: duePath(o.id),
      amount: formatMoney(o.amount),
      text: `${o.category.name}. Add it when it is ${o.type === "INCOME" ? "received" : "paid"}.`,
      action: (
        <Link
          href={`/transactions/new?occurrence=${encodeURIComponent(o.id)}`}
          className={BUTTON}
          aria-label={`Add it: ${title}`}
        >
          Add it
        </Link>
      ),
    };
  };

  const laterEvent = (c: ComingItem & { times: number }, i: number): Event => ({
    key: `c-${c.kind}-${c.id}-${c.date}-${i}`,
    type: c.kind === "REPEAT" ? "Repeat" : "Balance cut",
    tone: c.kind === "REPEAT" ? "rep" : "bal",
    when: shortDay(c.date, { dateFormat, today, weekday: true }),
    sort: c.date,
    title: c.label ? `${c.title} · ${c.label}` : c.title,
    href: c.kind === "REPEAT" ? "/recurring" : balancePath(c.id),
    amount: formatMoney(c.amount),
    text:
      c.kind === "REPEAT"
        ? "You get a reminder."
        : c.times > 1
          ? `${c.times} times in ${DAYS} days. Already paid.`
          : "Taken from the balance (already paid).",
  });

  const urgent = [
    ...[...(data?.balances?.items ?? [])]
      .filter((b) => b.urgency !== "GREEN" && (b.urgency === "RED" || (b.daysLeft ?? 99) <= DAYS))
      .sort(byUrgency)
      .map(balanceEvent),
    ...(data?.due ?? []).map(dueEvent),
  ];
  // A daily cut would fill the column: one card for each cut series, its next date and how many.
  const series = new Map<string, ComingItem & { times: number }>();
  for (const c of data?.coming ?? []) {
    const key = `${c.kind}|${c.id}|${c.label ?? ""}`;
    const seen = series.get(key);
    if (c.kind === "BALANCE_CUT" && seen) seen.times += 1;
    else series.set(c.kind === "BALANCE_CUT" ? key : `${key}|${c.date}`, { ...c, times: 1 });
  }
  const later = [...series.values()]
    .filter((c) => !(c.kind === "REPEAT" && data?.due?.some((o) => o.recurringId === c.id && o.dueDate === c.date)))
    .slice(0, MAX_LATER)
    .map(laterEvent);
  const events = [...urgent, ...later].sort((a, b) => a.sort.localeCompare(b.sort));

  return (
    <aside
      id="coming-up"
      aria-label="Coming up"
      data-testid="coming-up"
      data-open={open ? "" : undefined}
      inert={!open}
      className="dk-chrome dk-coming hidden shrink-0 overflow-hidden bg-(--dk-side) lg:block"
    >
      <div className="dk-side-scroll flex h-full w-(--dk-side-open) flex-col gap-[12px] pt-[22px] pb-[22px] pl-[18px]">
      <div className="flex min-h-[44px] items-center justify-between gap-[8px]">
        <h2 className="text-[1.5rem] leading-snug font-medium text-(--sp-text)">Coming up</h2>
        <span className="ml-auto text-[0.75rem] text-(--sp-text-muted)">{DAYS} days</span>
        <Tip label={"Close"} side="bottom">
<button
          type="button"
          aria-label="Close Coming up"
          
          onClick={() => {
            setSide(null);
            document.getElementById("coming-up-toggle")?.focus();
          }}
          className="flex size-[36px] shrink-0 items-center justify-center rounded-full bg-(--sp-panel) text-(--sp-text) outline-none hover:bg-(--dk-hover) focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&_svg]:size-[12px]"
        >
          <IconCloseGlyph aria-hidden />
        </button>
</Tip>
      </div>

      {!data ? (
        <div role="status" aria-label="Loading" className="flex flex-col gap-[12px]">
          {[112, 154, 112].map((h, i) => (
            <span
              key={i}
              className="sp-skeleton block animate-pulse rounded-[20px] bg-(--sp-text)/6 motion-reduce:animate-none"
              style={{ height: h }}
            />
          ))}
        </div>
      ) : (
        <>
          {failed ? (
            <div
              role="status"
              className="rounded-[20px] bg-(--sp-panel) px-[14px] py-[12px] text-[0.75rem] leading-snug text-(--sp-text-muted)"
            >
              <p>
                {events.length
                  ? "Some of this could not be loaded."
                  : "Could not be loaded. The rest of the page still works."}
              </p>
              <button
                type="button"
                onClick={reload}
                disabled={loading}
                className="mt-[4px] min-h-[32px] rounded-full font-medium text-(--sp-text) underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) disabled:opacity-60"
              >
                {loading ? "Trying…" : "Try again"}
              </button>
            </div>
          ) : null}
          {!failed && events.length === 0 ? (
            <p className="rounded-[20px] bg-(--sp-panel) px-[14px] py-[14px] text-[0.75rem] leading-snug text-(--sp-text-muted)">
              Nothing to pay and no balance running out in the next {DAYS} days.
            </p>
          ) : null}
          {events.map((e) => (
            <article key={e.key} className={cn("rounded-[20px] p-[10px]", TONE[e.tone])}>
              <div className="flex items-center gap-[6px] px-[4px] text-[0.75rem] leading-snug font-medium [&_svg]:size-[14px]">
                {e.tone === "rep" ? <IconRepeat aria-hidden /> : <BalancesIcon />}
                <span>{e.type}</span>
                <span className="ml-auto text-right font-normal text-(--dk-ink-2)">{e.when}</span>
              </div>
              <Link
                href={e.href}
                aria-current={pathname === e.href ? "page" : undefined}
                className="mt-[8px] block rounded-[14px] bg-(--sp-panel) px-[12px] py-[10px] text-(--sp-text) outline-none transition hover:bg-(--dk-hover-card) focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
              >
                <span className="flex items-baseline justify-between gap-[8px]">
                  <Tip label={e.title} side="top">
<span className="min-w-0 truncate text-[0.8125rem] leading-snug font-medium">
                    {e.title}
                  </span>
</Tip>
                  <span className="shrink-0 text-[0.8125rem] leading-snug font-semibold tabular-nums">{e.amount}</span>
                </span>
                <span className="mt-[3px] block text-[0.6875rem] leading-snug text-(--sp-text-muted)">{e.text}</span>
              </Link>
              {e.action}
            </article>
          ))}
        </>
      )}
      </div>
    </aside>
  );
}
