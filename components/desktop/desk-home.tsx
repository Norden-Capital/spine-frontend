"use client";

import { Fragment, useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { TxLogo } from "@/components/expenses/tx-logo";
import { LinkAddPill } from "@/components/home/home-links";
import { usePrefs } from "@/components/prefs/prefs-provider";
import {
  BalanceCard,
  EmptyState,
  IconBack,
  IconChevronRight,
  IconError,
  IconLock,
  IconReceipt,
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
import { TopCategories } from "@/components/dashboard/top-categories";
import type { ListPage } from "@/components/transactions/tx-list";
import type { BalanceList } from "@/lib/balances-types";
import {
  changeWithPercent,
  dashboardHref,
  movePeriod,
  parseDate,
  parsePeriod,
  periodLabel,
  periodPhrase,
  periodStart,
  previousName,
  type Dashboard,
  type DashboardPeriod,
} from "@/lib/dashboard-types";
import { addDays } from "@/lib/filters";
import type { Occurrence } from "@/lib/recurring-types";
import { daysBetween, shortDay } from "@/lib/repeat-schedule";
import { formatMoney, signedMoney, txDirection, type Totals, type Transaction } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { useDesk, type DeskData } from "./desk-data";
import { DeskTiles, HOME_COLUMN, HOME_GRID, type DeskTile } from "./desk-parts";
import { HomeWaiting } from "./desk-skeleton";
import { TableHead } from "./desk-table";
import { RECENT_ROWS } from "./paths";
import { Rail } from "./rail";
import { SafeBlock } from "./safe-block";
import { useHomeColumns } from "./use-desktop";
import { useLoaded } from "./use-loaded";

const NAV =
  "flex size-[44px] shrink-0 items-center justify-center rounded-full bg-(--sp-panel) text-(--sp-text) outline-none transition hover:bg-(--sp-soft) focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-95 disabled:pointer-events-none disabled:opacity-35 motion-reduce:transition-none [&_svg]:size-[18px]";
const UNIT: Record<DashboardPeriod, string> = { MONTH: "Month", QUARTER: "Quarter", YEAR: "Year" };
/** Old numbers while a new period loads: dimmed, so they never look like the new ones. */
const DIM = "pointer-events-none opacity-50";

/** Which block goes where, for 1, 2 and 3 columns. Real columns, so there are no holes and Tab follows the eye. */
const ORDER = {
  1: [["cards", "recent", "inOut", "soFar", "top", "months", "income", "biggest", "days", "members"]],
  2: [
    ["cards", "inOut", "top", "income", "days"],
    ["recent", "soFar", "months", "biggest", "members"],
  ],
  3: [
    ["cards", "inOut", "top"],
    ["recent", "soFar", "months"],
    ["income", "days", "biggest", "members"],
  ],
} as const;
type BlockName = (typeof ORDER)[1][0][number];

type Shown = { period: DashboardPeriod; date: string };
type Go = (change: (now: Shown) => Partial<Shown>) => void;
const readPeriod = (q: { get: (name: string) => string | null }, today: string): Shown => ({
  period: parsePeriod(q.get("period") ?? undefined),
  date: parseDate(q.get("date") ?? undefined, today),
});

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
  const { prefs } = usePrefs();
  const dateFormat = prefs.dateFormat;

  // The period is in the address, like on the phone's dashboard. Changing it asks only for the
  // new numbers, not for the whole page again.
  const params = useSearchParams();
  const shown = readPeriod(params, today);
  const go: Go = (change) => {
    // From the address, not from `shown`: two quick clicks on ‹ go two steps back.
    const now = readPeriod(new URLSearchParams(window.location.search), today);
    const next = { ...now, ...change(now) };
    if (next.date > today || (next.period === now.period && next.date === now.date)) return;
    window.history.pushState(null, "", dashboardHref(next.period, next.date, today, page));
  };

  useOffer(desk.offer, dashboard, due, balances);
  useSameMonth(month);
  const { d, pending, failed, retry } = useDashboard(shown, today, dashboard, recent);
  const latest = useLatest(recent, dashboard, today);

  const columns = useHomeColumns();
  const none = d && Number(d.totals.out) === 0;
  const block = (title: string, body: ReactNode) =>
    // key: a new period tries a broken block again.
    d ? (
      <SafeBlock key={`${title}-${d.period}-${d.from}`} title={title}>
        <div className={cn("transition-opacity empty:hidden motion-reduce:transition-none", pending && DIM)}>
          {body}
        </div>
      </SafeBlock>
    ) : null;

  const cards = <Cards d={d} shown={shown} today={today} month={month} dim={pending} />;
  const newest = (
    <SafeBlock title="Recent">
      <Recent rows={latest.rows} failed={latest.failed} retry={latest.retry} today={today} />
    </SafeBlock>
  );
  const blocks: Partial<Record<BlockName, ReactNode>> = {
    recent: newest,
    ...(d
      ? {
          cards,
          inOut: (
            <>
              {block("In and out", <InAndOut d={d} />)}
              {none ? (
                <EmptyState
                  framed
                  icon={<IconReceipt aria-hidden />}
                  title={`No expenses ${periodPhrase(d)}`}
                  text={d.current ? "Add an expense and it shows here." : "Pick another period to see the spending."}
                />
              ) : null}
            </>
          ),
          top: block("Top categories", <TopCategories d={d} />),
          income: block("Where money comes in", <IncomeCategories d={d} />),
          days: block("Days you spend", <DayGrid d={d} dateFormat={dateFormat} />),
          soFar: block("Spending so far", <SoFarChart d={d} />),
          months: block(
            "Spending by month",
            <SectionCard title="Spending by month">
              <MonthChart data={d} />
            </SectionCard>,
          ),
          biggest: block("Biggest expenses", <BiggestExpenses items={d.biggest} dateFormat={dateFormat} />),
          members: block("By member", <ByMember d={d} canOpen={canOpen} />),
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
      <PageHeader title="Company" subtitle="Norden Capital · your team's expenses" />
      <PeriodPicker shown={shown} today={today} busy={pending} go={go} />
      <DeskTiles className={pending ? DIM : undefined} items={tiles(d, failed, desk.data?.balances ?? balances)} />

      {!columns || !(d || failed) ? (
        <HomeWaiting cards={cards} recent={newest} />
      ) : (
        <div className={HOME_GRID}>
          {ORDER[columns as 1 | 2 | 3].map((names, i) => (
            <div key={i} className={HOME_COLUMN}>
              {names.map((name) => (
                <Fragment key={name}>{blocks[name]}</Fragment>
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
  !!d && d.period === s.period && d.from === periodStart(s.period, s.date);

/** The numbers of the shown period, from the first place that has them. `pending`: `d` is still the period before. */
function useDashboard(shown: Shown, today: string, fromServer: Dashboard | undefined, stamp: unknown) {
  const { data: desk, loading } = useDesk();
  const known = isPeriod(fromServer, shown) ? fromServer! : isPeriod(desk?.month, shown) ? desk!.month : null;
  // The frame loads this month for "Coming up": wait for that one.
  const thisMonth = shown.period === "MONTH" && periodStart("MONTH", shown.date) === periodStart("MONTH", today);
  const coming = thisMonth && !fromServer && (!desk || (loading && !desk.month));
  const q = new URLSearchParams({ period: shown.period, date: shown.date });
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

function PeriodPicker({ shown, today, busy, go }: { shown: Shown; today: string; busy: boolean; go: Go }) {
  const after = movePeriod(shown.period, shown.date, 1);
  const unit = UNIT[shown.period];
  return (
    <>
      <Rail
        label="Period"
        value={shown.period}
        onChange={(v) => go(() => ({ period: parsePeriod(v) }))}
        items={(["MONTH", "QUARTER", "YEAR"] as const).map((p) => ({ value: p, label: UNIT[p], text: UNIT[p] }))}
      />
      <div className="flex w-fit min-w-[280px] items-center justify-between gap-[8px]" aria-busy={busy || undefined}>
        <button
          type="button"
          aria-label={`${unit} before`}
          className={NAV}
          onClick={() => go((s) => ({ date: movePeriod(s.period, s.date, -1) }))}
        >
          <IconBack aria-hidden />
        </button>
        <p
          aria-live="polite"
          data-testid="desk-period"
          className="min-w-0 flex-1 text-center text-[0.9375rem] leading-snug font-medium text-(--sp-text)"
        >
          {periodLabel(shown.period, shown.date)}
        </p>
        <button
          type="button"
          aria-label={`${unit} after`}
          disabled={after > today}
          className={NAV}
          onClick={() => go((s) => ({ date: movePeriod(s.period, s.date, 1) }))}
        >
          <IconChevronRight aria-hidden />
        </button>
      </div>
    </>
  );
}

const wait = <SpSkeleton className="my-[6px] h-[16px] w-[70px]" />;

/** Four facts that are nowhere else in the first view. */
function tiles(d: Dashboard | null, failed: boolean, balances: BalanceList | null | undefined): DeskTile[] {
  const low = balances?.summary.needRecharge;
  const empty = failed ? "–" : wait;
  const top = d?.biggest[0];
  const days = d ? daysBetween(d.from, d.current ? d.today : d.to) + 1 : 1;
  return [
    {
      tone: "out",
      value: d ? formatMoney(top?.amount ?? 0) : empty,
      label: `Biggest expense${top ? ` · ${top.title || top.categoryName}` : ""}`,
      href: top ? `/transactions/${encodeURIComponent(top.id)}` : undefined,
    },
    {
      tone: "plain",
      value: d ? d.count.toLocaleString("en-US") : empty,
      label: d
        ? `${d.count === 1 ? "Expense" : "Expenses"} · ${formatMoney(Number(d.totals.out) / days)} a day`
        : "Expenses",
      href: d ? expensesHref(d) : undefined,
    },
    {
      tone: "rep",
      value: d ? formatMoney(d.coming.newMoney) : empty,
      label: "To pay in the next 14 days",
      href: "/recurring",
    },
    { tone: "bal", value: low === undefined ? empty : String(low), label: "Balances to recharge", href: "/balances" },
  ];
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
  const from = periodStart(shown.period, shown.date);
  const current = from === periodStart(shown.period, today);
  // Before the numbers are here: this month's money is already known.
  const totals = d?.totals ?? (shown.period === "MONTH" && current ? month : undefined);
  return (
    <SwapStack
      className={cn("transition-opacity motion-reduce:transition-none", dim && d && "opacity-50")}
      labels={["Company", "Personal wallet"]}
      cards={[
        <BalanceCard
          key="company"
          tag="Company"
          amountLabel={`Spent ${periodPhrase(d ?? { period: shown.period, from, today, current })}`}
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
  failed,
  retry,
  today,
}: {
  rows: Transaction[] | null;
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
      action={{ label: "View All", href: "/transactions" }}
    >
      {failed ? (
        <div className="flex items-center gap-[14px] px-[18px] pb-[12px]">
          <p className={TEXT}>Could not load.</p>
          <SpButton onClick={retry}>Try again</SpButton>
        </div>
      ) : !rows ? (
        <div role="status" aria-label="Loading" className="px-[18px] pt-[28px] pb-[4px]">
          {Array.from({ length: RECENT_ROWS }, (_, i) => (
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
        <div className="dk-table">
          <TableHead />
          {rows.map((tx) => {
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
    </SectionCard>
  );
}
