"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SeeMore } from "@/components/dashboard/see-more";
import { TxLogo } from "@/components/expenses/tx-logo";
import { LinkAddPill } from "@/components/home/home-links";
import { usePrefs } from "@/components/prefs/prefs-provider";
import {
  BalanceCard,
  EmptyState,
  IconError,
  IconExpenses,
  IconLock,
  IconReceipt,
  IconRepeat,
  ListItem,
  PageHeader,
  SectionCard,
  SpButton,
  SpSkeleton,
  SwapStack,
} from "@/components/spine-ui";
import { BiggestExpenses } from "@/components/dashboard/biggest-expenses";
import { ByMember } from "@/components/dashboard/by-member";
import { DayGrid } from "@/components/dashboard/day-grid";
import { InAndOut } from "@/components/dashboard/in-and-out";
import { IncomeCategories } from "@/components/dashboard/income-categories";
import { MonthChart } from "@/components/dashboard/month-chart";
import { expensesHref } from "@/components/dashboard/rows";
import { SoFarChart } from "@/components/dashboard/so-far-chart";
import { INK, INK_2, TILE_BG, TILE_SMALL, TileAmount, TileMosaic, TileSpot } from "@/components/dashboard/tiles";
import { TopCategories } from "@/components/dashboard/top-categories";
import { BalancesIcon } from "@/components/balances/balance-parts";
import type { ListPage } from "@/components/transactions/tx-list";
import type { BalanceList } from "@/lib/balances-types";
import {
  changeWithPercent,
  bigFrom,
  dashboardHref,
  movePeriod,
  parseDate,
  parsePeriod,
  periodPhrase,
  periodStart,
  previousName,
  rangeName,
  type Dashboard,
  type DashboardPeriod,
} from "@/lib/dashboard-types";
import { addDays } from "@/lib/filters";
import type { Occurrence } from "@/lib/recurring-types";
import { daysBetween, shortDay } from "@/lib/repeat-schedule";
import { formatMoney, signedMoney, txDirection, type Totals, type Transaction } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { useDesk, useWelcome, type DeskData } from "./desk-data";
import { HOME_COLUMN, HOME_GRID } from "./desk-parts";
import { HomeWaiting } from "./desk-skeleton";
import { TableHead } from "./desk-table";
import { RECENT_ROWS } from "./paths";
import { PeriodCalendar, type DayRange } from "./period-calendar";
import { SafeBlock } from "./safe-block";
import { LEAST_ROWS, useBalanced, useFilled } from "./use-balanced";
import { useHomeColumns } from "./use-desktop";
import { useLoaded } from "./use-loaded";

/** The first choices in the calendar: the period that runs now. */
const PERIODS = [
  { value: "MONTH", label: "1 month", name: "This month" },
  { value: "QUARTER", label: "3 months", name: "This quarter" },
  { value: "YEAR", label: "1 year", name: "This year" },
] as const;
/** Old numbers while a new period loads: dimmed, so they never look like the new ones. */
const DIM = "pointer-events-none opacity-50";

type BlockName =
  | "cards"
  | "recent"
  | "inOut"
  | "facts"
  | "soFar"
  | "top"
  | "months"
  | "income"
  | "biggest"
  | "days"
  | "members";

/** Which block goes where, for 1, 2 and 3 columns. Real columns, so there are no holes and Tab follows the eye. */
const ORDER: Record<1 | 2 | 3, BlockName[][]> = {
  1: [["cards", "recent", "inOut", "facts", "soFar", "top", "months", "income", "biggest", "days", "members"]],
  2: [
    ["cards", "soFar", "months", "income", "biggest"],
    ["inOut", "facts", "top", "recent", "days", "members"],
  ],
  // The owner's order.
  3: [
    ["cards", "soFar", "months", "income"],
    ["inOut", "top", "recent"],
    ["facts", "days", "biggest", "members"],
  ],
};
/** These stay in their column; the others move so both columns end at about the same height (use-balanced.ts). */
const FIXED: Record<1 | 2 | 3, BlockName[]> = {
  1: [],
  2: ["cards", "recent", "inOut", "facts"],
  3: ORDER[3].flat(),
};

/** A month, quarter or year (`date` = any day of it), or picked days (`range`). */
type Shown = { period: DashboardPeriod; date: string; range?: DayRange };

const isDay = (v: string | null, today: string): v is string => !!v && v <= today && parseDate(v, today) === v;

function readShown(q: { get: (name: string) => string | null }, today: string): Shown {
  const from = q.get("from");
  const to = q.get("to");
  return {
    period: parsePeriod(q.get("period") ?? undefined),
    date: parseDate(q.get("date") ?? undefined, today),
    ...(isDay(from, today) && isDay(to, today) && from <= to && { range: { from, to } }),
  };
}

/** The first and last day of what is shown; the last day may still come. */
function daysOf(s: Shown): DayRange {
  if (s.range) return s.range;
  return { from: periodStart(s.period, s.date), to: addDays(movePeriod(s.period, s.date, 1), -1) };
}

/** Exactly one month (this one up to today) is that month, so it is compared like a month. */
function monthOfRange({ from, to }: DayRange, today: string): string | null {
  const last = addDays(movePeriod("MONTH", from, 1), -1);
  return from.endsWith("-01") && to === (last > today ? today : last) ? from : null;
}

/**
 * Desktop only: Home and Dashboard in one page, shown at "/" and at "/dashboard".
 * The server gives what that address has for the phone; the rest loads here, each part once:
 * "/" has the expenses of this month (the dashboard numbers come from useDesk or, for another
 * period, from here), "/dashboard" has the dashboard numbers ("Recent" loads here).
 */
export function DeskHome({
  page,
  today,
  canOpen,
  dashboard,
  month,
  recent,
  due,
  balances,
}: {
  page: "/" | "/dashboard";
  today: string;
  /** The owner can open the expenses of one person. */
  canOpen: boolean;
  dashboard?: Dashboard;
  /** This month's money, so the purple card has its number at once. */
  month?: Totals;
  /** The newest of this month. */
  recent?: Transaction[];
  due?: Occurrence[];
  balances?: BalanceList;
}) {
  const desk = useDesk();
  const welcome = useWelcome();
  const { prefs } = usePrefs();
  const dateFormat = prefs.dateFormat;

  // The period is in the address, like on the phone's dashboard. Changing it asks only for the
  // new numbers, not for the whole page again.
  const params = useSearchParams();
  const shown = readShown(params, today);
  const go = (href: string) => {
    if (href !== window.location.pathname + window.location.search) window.history.pushState(null, "", href);
  };
  const goPeriod = (period: DashboardPeriod, date = today) => go(dashboardHref(period, date, today, page));
  const goRange = (range: DayRange) => {
    const month = monthOfRange(range, today);
    if (month) goPeriod("MONTH", month);
    else go(`${page}?${new URLSearchParams(range)}`);
  };
  const days = daysOf(shown);
  /** This month, quarter or year; null = other days. */
  const now = !shown.range && days.to >= today ? PERIODS.find((p) => p.value === shown.period)! : null;

  useOffer(desk.offer, dashboard, due, balances);
  useSameMonth(month);
  const { d, pending, failed, retry } = useDashboard(shown, today, dashboard, recent);
  /** "Spending so far" and "Days you spend" always show this month: the calendar does not change them. */
  const own = useDashboard({ period: "MONTH", date: today }, today, dashboard, recent);
  const thisMonth = own.d;
  const latest = useLatest(recent, dashboard, today);

  const columns = useHomeColumns(desk.side !== null);
  const numbers = useMemo(() => (d ? { d, thisMonth } : null), [d, thisMonth]);
  const { box, columns: layout } = useBalanced(ORDER[(columns ?? 1) as 1 | 2 | 3], FIXED[(columns ?? 1) as 1 | 2 | 3], 18, numbers);
  const { grow, rows } = useFilled(box, layout, 18, numbers, latest.rows);
  const none = d && Number(d.totals.out) === 0;
  /** `fixed`: not about the picked days, so it is not dimmed while they load. */
  const block = (title: string, body: ReactNode, fixed?: boolean) => (
    // key: a new period tries a broken block again.
    <SafeBlock key={fixed ? title : `${title}-${d?.period}-${d?.from}`} title={title}>
      <div className={cn("dk-block transition-opacity motion-reduce:transition-none", pending && !fixed && DIM)}>{body}</div>
    </SafeBlock>
  );
  /** A card of this month; if that could not load, the card stays and says it. */
  const ofThisMonth = (title: string, body: (m: Dashboard) => ReactNode) =>
    block(
      title,
      thisMonth ? (
        body(thisMonth)
      ) : (
        <SectionCard title={title} note="this month">
          <div className="flex flex-col items-start gap-[12px] px-[14px] pt-[2px] pb-[8px] text-[0.8125rem] text-(--sp-text-muted)">
            {own.failed ? (
              <>
                Could not load this card.
                <SpButton onClick={own.retry}>Try again</SpButton>
              </>
            ) : (
              "Loading…"
            )}
          </div>
        </SectionCard>
      ),
      true,
    );
  /** No expenses in the picked days: the card stays, with $0.00. */
  const orNone = (title: string, name: BlockName, icon: string, body: ReactNode) =>
    none && d ? (
      <SectionCard title={title}>
        <div className="px-[14px] pt-[2px] pb-[8px]">
          <p className="mb-[12px] text-[0.8125rem] leading-snug text-(--sp-text)">
            {d.current ? "No expenses yet." : `No expenses ${d.period === "CUSTOM" ? "in these days" : periodPhrase(d)}.`}
          </p>
          <TileMosaic
            tiles={[{ id: "none", name: "Spending", icon, now: 0, before: null }]}
            total={0}
            what="spending"
            tone="out"
            grow={grow[name] ?? 0}
          />
        </div>
      </SectionCard>
    ) : (
      body
    );

  const cards = <Cards d={d} shown={shown} today={today} month={month} dim={pending} />;
  const newest = (
    <SafeBlock title="Recent">
      <Recent rows={latest.rows} show={rows.recent ?? LEAST_ROWS.recent} failed={latest.failed} retry={latest.retry} today={today} />
    </SafeBlock>
  );
  const blocks: Partial<Record<BlockName, ReactNode>> = {
    recent: newest,
    soFar: ofThisMonth("Spending so far", (m) => <SoFarChart d={m} grow={grow.soFar ?? 0} always />),
    days: ofThisMonth("Days you spend", (m) => <DayGrid d={m} dateFormat={dateFormat} always />),
    ...(d
      ? {
          cards,
          inOut: block("In and out", <InAndOut d={d} year grow={grow.inOut ?? 0} />),
          facts: block("At a glance", <Facts d={d} balances={desk.data?.balances ?? balances} grow={grow.facts ?? 0} />),
          top: block("Top categories", orNone("Top categories", "top", "tag", <TopCategories d={d} grow={grow.top ?? 0} />)),
          income: block("Where money comes in", <IncomeCategories d={d} grow={grow.income ?? 0} always />),
          months: block(
            "Spending by month",
            <SectionCard title="Spending by month">
              <MonthChart data={d} grow={grow.months ?? 0} />
            </SectionCard>,
          ),
          biggest: block(
            "Biggest expenses",
            orNone(
              "Biggest expenses",
              "biggest",
              "receipt",
              <BiggestExpenses
                items={d.biggest}
                dateFormat={dateFormat}
                rows={rows.biggest ?? LEAST_ROWS.biggest}
                more={expensesHref(d, { minAmount: bigFrom(d.biggest) })}
              />,
            ),
          ),
          members: block("By member", orNone("By member", "members", "users", <ByMember d={d} canOpen={canOpen} />)),
        }
      : {
          cards: (
            <>
              {cards}
              <EmptyState
                framed
                tone="danger"
                icon={<IconError />}
                title="Could not load the numbers"
                text="The rest of the page still works."
                action={<SpButton onClick={retry}>Try again</SpButton>}
              />
            </>
          ),
        }),
  };

  return (
    <div className="flex flex-col gap-[16px]" data-testid="desk-home">
      <PageHeader
        title={welcome}
        subtitle={
          now?.value === "MONTH"
            ? "Norden Capital · your team's expenses"
            : `${now?.name ?? "Showing"}${now ? ":" : ""} ${rangeName(days.from, days.to, today)}`
        }
      />
      <PeriodCalendar
        today={today}
        shown={now?.value === "MONTH" ? undefined : { from: days.from, to: days.to > today ? today : days.to }}
        periods={PERIODS}
        period={now?.value}
        onPeriod={goPeriod}
        busy={pending}
        onPick={goRange}
        format={(day) => shortDay(day, { dateFormat, weekday: true })}
        quick={[
          { label: "Last month", range: daysOf({ period: "MONTH", date: movePeriod("MONTH", today, -1) }) },
          { label: "Last 30 days", range: { from: addDays(today, -29), to: today } },
        ]}
      />

      {!columns || !(d || failed) ? (
        <HomeWaiting cards={cards} recent={newest} />
      ) : (
        <div ref={box} className={HOME_GRID}>
          {layout.map((names, i) => (
            <div key={i} className={HOME_COLUMN}>
              {names.map((name) => (
                <div key={name} data-card={name} className="dk-cell">
                  {blocks[name]}
                </div>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Gives the server's data to the frame ("Coming up"), once each time the server sends new data. */
function useOffer(
  offer: (part: Partial<DeskData>) => void,
  dashboard: Dashboard | undefined,
  due: Occurrence[] | undefined,
  balances: BalanceList | undefined,
) {
  // The page stays mounted when you leave it: do not give the same (old) data again when you come back.
  const sent = useRef<unknown[]>([]);
  useEffect(() => {
    if (sent.current.length && sent.current.every((x, i) => x === [dashboard, due, balances][i])) return;
    sent.current = [dashboard, due, balances];
    offer({
      ...(due && { due }),
      ...(balances && { balances }),
      ...(dashboard && { coming: dashboard.coming.items }),
      ...(dashboard?.period === "MONTH" && dashboard.current && { month: dashboard }),
    });
  }, [offer, dashboard, due, balances]);
}

/** The server sent another sum for this month than the frame has (somebody added an expense): load it again. */
function useSameMonth(month: Totals | undefined) {
  const { data, loading, reload } = useDesk();
  const sum = data?.month?.totals;
  const differs = !!month && !!sum && !loading && (month.out !== sum.out || month.in !== sum.in);
  const asked = useRef<Totals | undefined>(undefined);
  useEffect(() => {
    // Once for each answer of the server, so two different sums can never load in a circle.
    if (!differs || asked.current === month) return;
    asked.current = month;
    reload();
  }, [differs, month, reload]);
}

const isPeriod = (d: Dashboard | null | undefined, s: Shown) =>
  !!d &&
  (s.range
    ? d.period === "CUSTOM" && d.from === s.range.from && d.to === s.range.to
    : d.period === s.period && d.from === periodStart(s.period, s.date));

/** The numbers of the shown period, from the first place that has them. `pending`: `d` is still the period before. */
function useDashboard(shown: Shown, today: string, fromServer: Dashboard | undefined, stamp: unknown) {
  const { data: desk, loading } = useDesk();
  const known = isPeriod(fromServer, shown) ? fromServer! : isPeriod(desk?.month, shown) ? desk!.month : null;
  // The frame loads this month for "Coming up": wait for that one.
  const thisMonth = !shown.range && shown.period === "MONTH" && periodStart("MONTH", shown.date) === periodStart("MONTH", today);
  const coming = thisMonth && !fromServer && (!desk || (loading && !desk.month));
  const q = new URLSearchParams(shown.range ?? { period: shown.period, date: shown.date });
  const own = useLoaded<Dashboard>(known || coming ? null : `/reports/dashboard?${q}`, fromServer ?? stamp);

  const now = known ?? own.data;
  const [last, setLast] = useState(now);
  if (now && now !== last) setLast(now);
  const failed = !now && own.failed;
  return { d: now ?? (failed ? null : last), pending: !now && !failed, failed, retry: own.retry };
}

/** The latest expenses, any date. This month's are here from the server; with too few, the last year is asked. */
function useLatest(recent: Transaction[] | undefined, stamp: unknown, today: string) {
  const enough = recent && recent.length >= RECENT_ROWS;
  const more = useLoaded<ListPage<Transaction>>(
    enough ? null : `/transactions?from=${addDays(today, -364)}&to=${today}&size=${RECENT_ROWS}`,
    recent ?? stamp,
  );
  const rows = enough ? recent : (more.data?.items ?? (recent?.length ? recent : null));
  return { rows, failed: !rows && more.failed, retry: more.retry };
}

/** Four more facts inside the "In and out" card, in the same boxes. */
function Facts({ d, balances, grow }: { d: Dashboard; balances: BalanceList | null | undefined; grow: number }) {
  const top = d.biggest[0];
  const days = daysBetween(d.from, d.current ? d.today : d.to) + 1;
  const facts: { name: string; icon: ReactNode; bg: string; value: string; text: string; href?: string }[] = [
    {
      name: "Biggest",
      icon: <IconReceipt />,
      bg: TILE_BG.out,
      value: formatMoney(top?.amount ?? 0),
      text: top ? top.title || top.categoryName : "No expense",
      href: top ? `/transactions/${encodeURIComponent(top.id)}` : undefined,
    },
    {
      name: d.count === 1 ? "Expense" : "Expenses",
      icon: <IconExpenses />,
      bg: "bg-(--sp-soft)",
      value: d.count.toLocaleString("en-US"),
      text: `${formatMoney(Number(d.totals.out) / days)} a day`,
      href: expensesHref(d),
    },
    {
      name: "To pay",
      icon: <IconRepeat />,
      bg: TILE_BG.out,
      value: formatMoney(d.coming.newMoney),
      text: "In the next 14 days",
      href: "/recurring",
    },
    {
      name: "Balances",
      icon: <BalancesIcon />,
      bg: TILE_BG.in,
      value: balances ? String(balances.summary.needRecharge) : "–",
      text: "To recharge",
      href: "/balances",
    },
  ];
  return (
    <SectionCard title="At a glance">
      <p className="px-[14px] text-[0.8125rem] leading-snug text-(--sp-text)">
        Your biggest expense, what to pay soon and what to recharge.
      </p>
      <ul className="mt-[14px] grid grid-cols-2 gap-[8px] px-[14px] pb-[8px]" data-testid="desk-facts" data-grow={grow}>
        {facts.map((f) => {
          const cls = cn("block min-w-0 rounded-[20px] p-[12px]", INK, f.bg);
          const body = (
            <>
              <span className="flex items-center gap-[8px] text-[0.8125rem] font-medium">
                <TileSpot size={30}>{f.icon}</TileSpot>
                {f.name}
              </span>
              {/* Two rows of tiles share the free height of the column. */}
              <span className="block" style={{ height: 10 + grow / 2 }} />
              <TileAmount max={20} min={12} className="leading-[1.3]">
                {f.value}
              </TileAmount>
              <span className={cn("block truncate tabular-nums", TILE_SMALL, INK_2)}>{f.text}</span>
            </>
          );
          return (
            <li key={f.name} className="min-w-0">
              {f.href ? (
                <Link
                  href={f.href}
                  className={cn(cls, "sp-press outline-none hover:brightness-97 focus-visible:ring-3 focus-visible:ring-(--sp-ring)")}
                >
                  {body}
                </Link>
              ) : (
                <div className={cls}>{body}</div>
              )}
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}

/** The phone's two cards: Company in front (the shown period), the locked wallet behind. */
function Cards({
  d,
  shown,
  today,
  month,
  dim,
}: {
  d: Dashboard | null;
  shown: Shown;
  today: string;
  month?: Totals;
  dim: boolean;
}) {
  const { from, to } = daysOf(shown);
  const period = shown.range ? "CUSTOM" : shown.period;
  const current = period !== "CUSTOM" && to >= today;
  // Before the numbers are here: this month's money is already known.
  const totals = d?.totals ?? (period === "MONTH" && current ? month : undefined);
  return (
    <SwapStack
      className={cn("transition-opacity motion-reduce:transition-none", dim && d && "opacity-50")}
      labels={["Company", "Personal wallet"]}
      cards={[
        <BalanceCard
          key="company"
          tag="Company"
          amountLabel={`Spent ${periodPhrase(d ?? { period, from, to, today, current })}`}
          amount={totals ? signedMoney(totals.out, "out") : "…"}
          detail={
            d
              ? {
                  label: `vs ${d.period === "YEAR" ? d.previous.from.slice(0, 4) : previousName(d)}`,
                  value: changeWithPercent(d.totals.out, d.previous.out),
                }
              : undefined
          }
          footer={totals ? { label: "Net", value: signedMoney(totals.net, "net"), direction: "net" } : undefined}
          action={<LinkAddPill glass href="/transactions/new" label="Expense" testId="home-add-expense" />}
        />,
        // Always locked here: no wallet data is loaded on the company home.
        <div key="wallet" className="sp-card-sun" data-testid="home-wallet-card">
          <BalanceCard
            tag={
              <span className="flex items-center gap-[5px]">
                Personal wallet <IconLock className="size-[14px]" aria-hidden />
              </span>
            }
            amountLabel="Balance"
            amount="••••••"
            detail={{ label: "Status", value: "Locked" }}
            footer={{ label: "Only you", value: "PIN to open" }}
            action={
              <LinkAddPill
                glass
                href="/wallet"
                label="Unlock"
                icon={<IconLock aria-hidden />}
                testId="home-wallet-unlock"
              />
            }
          />
        </div>,
      ]}
    />
  );
}

const TEXT = "text-[0.8125rem] leading-snug text-(--sp-text-muted)";

function Recent({
  rows,
  show,
  failed,
  retry,
  today,
}: {
  rows: Transaction[] | null;
  /** How many rows; then "See more". */
  show: number;
  failed: boolean;
  retry: () => void;
  today: string;
}) {
  const { prefs } = usePrefs();
  return (
    <SectionCard
      title="Recent"
      note="latest, any date"
      className="dk-table-card"
    >
      {failed ? (
        <div className="flex items-center gap-[14px] px-[18px] pb-[12px]">
          <p className={TEXT}>Could not load.</p>
          <SpButton onClick={retry}>Try again</SpButton>
        </div>
      ) : !rows ? (
        <div role="status" aria-label="Loading" className="px-[18px] pt-[28px] pb-[4px]">
          {Array.from({ length: show }, (_, i) => (
            <div key={i} className="flex h-[46px] items-center gap-[12px]">
              <SpSkeleton className="size-[30px] shrink-0" />
              <SpSkeleton className="h-[10px] w-[40%]" />
              <SpSkeleton className="ml-auto h-[10px] w-[72px]" />
            </div>
          ))}
        </div>
      ) : rows.length === 0 ? (
        <p className={cn(TEXT, "px-[18px] pb-[12px]")}>
          Nothing yet.{" "}
          <Link
            href="/transactions/new"
            className="rounded-full font-medium text-(--sp-text) underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
          >
            Add your first transaction
          </Link>
        </p>
      ) : (
        <div className="dk-table" data-rows={Math.min(show, rows.length)} data-most={rows.length}>
          <TableHead />
          {rows.slice(0, show).map((tx) => {
            const dir = txDirection(tx.type);
            return (
              <ListItem
                key={tx.id}
                href={`/transactions/${encodeURIComponent(tx.id)}`}
                icon={<TxLogo logoUrls={tx.logoUrls} icon={tx.category.icon} />}
                title={tx.description || tx.category.name}
                meta={tx.category.name}
                amount={signedMoney(tx.amount, dir)}
                tone={dir === "in" ? "income" : "expense"}
                columns={{
                  category: tx.category.name,
                  date: shortDay(tx.date, { dateFormat: prefs.dateFormat, today, weekday: true }),
                }}
              />
            );
          })}
        </div>
      )}
      {rows?.length ? <SeeMore href={`/transactions?from=${addDays(today, -364)}&to=${today}`} label="See more expenses" /> : null}
    </SectionCard>
  );
}
