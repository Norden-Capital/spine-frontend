import type { Metadata } from "next";
import { EmptyState, IconError, IconReceipt, PageHeader, SectionCard } from "@/components/spine-ui";
import { requireUser } from "@/lib/auth";
import { getBalances } from "@/lib/balances-server";
import { getDashboard } from "@/lib/dashboard-server";
import { parseDate, parsePeriod, periodPhrase } from "@/lib/dashboard-types";
import { todayIn } from "@/lib/prefs";
import { getDateSettings } from "@/lib/prefs-server";
import { isOwner } from "@/lib/roles";
import { BiggestExpenses } from "@/components/dashboard/biggest-expenses";
import { ByMember } from "@/components/dashboard/by-member";
import { ComingPayments } from "@/components/dashboard/coming-payments";
import { DashboardPeriodView } from "@/components/dashboard/dashboard-period";
import { DayGrid } from "@/components/dashboard/day-grid";
import { InAndOut } from "@/components/dashboard/in-and-out";
import { IncomeCategories } from "@/components/dashboard/income-categories";
import { MonthChart } from "@/components/dashboard/month-chart";
import { RunningOut } from "@/components/dashboard/running-out";
import { SoFarChart } from "@/components/dashboard/so-far-chart";
import { SpendTiles } from "@/components/dashboard/spend-tiles";
import { SpentCard } from "@/components/dashboard/spent-card";
import { TopCategories } from "@/components/dashboard/top-categories";
import { ByWidth } from "@/components/desktop/by-width";
import { DeskHome } from "@/components/desktop/desk-home";
import { PLAIN_STATE_ICON } from "@/components/nav/state-icon";

export const metadata: Metadata = { title: "Dashboard" };

// Blocks on the server on purpose (session/URL data), so nothing flashes.
export const instant = false;

/** Company dashboard: where the money goes and what is coming. Everyone sees all of it. */
export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  const params = await searchParams;
  const [user, dates] = await Promise.all([requireUser("/dashboard"), getDateSettings()]);
  const today = todayIn(dates.zone);
  const period = parsePeriod(params.period);
  const date = parseDate(params.date, today);
  const [res, balances] = await Promise.all([getDashboard(period, date), getBalances()]);

  const phone = (
    <div className="flex flex-col gap-[16px]">
      <PageHeader back={{ href: "/", label: "Back to Home" }} title="Dashboard" subtitle="Company · USD" />
      <DashboardPeriodView period={period} date={date} today={today}>
        {res.ok ? (
          <>
            <SpentCard d={res.data} />
            <SpendTiles d={res.data} />
            <InAndOut d={res.data} />
            {Number(res.data.totals.out) === 0 ? (
              <EmptyState
                framed
                icon={<IconReceipt aria-hidden />}
                title={`No expenses ${periodPhrase(res.data)}`}
                text={res.data.current ? "Add an expense and it shows here." : "Pick another period to see the spending."}
              />
            ) : null}
            {/* Charts on the same data are kept apart: so far / days, in and out / by month. */}
            <SoFarChart d={res.data} />
            <TopCategories d={res.data} />
            <IncomeCategories d={res.data} />
            <BiggestExpenses items={res.data.biggest} dateFormat={dates.dateFormat} />
            <SectionCard title="Spending by month">
              {/* key: a new period starts again on its last month. */}
              <MonthChart key={`${res.data.period}-${res.data.from}`} data={res.data} />
            </SectionCard>
            <ComingPayments coming={res.data.coming} dateFormat={dates.dateFormat} />
            <RunningOut items={balances.ok ? balances.data.items : null} today={today} dateFormat={dates.dateFormat} />
            <DayGrid d={res.data} dateFormat={dates.dateFormat} />
            <ByMember d={res.data} canOpen={isOwner(user)} />
          </>
        ) : (
          <EmptyState
            className={PLAIN_STATE_ICON}
            tone="danger"
            icon={<IconError />}
            title="Could not load"
            text="The dashboard could not be loaded. Please try again later."
          />
        )}
      </DashboardPeriodView>
    </div>
  );

  // Desktop: the same page as Home (components/desktop/desk-home.tsx).
  return (
    <ByWidth
      phone={phone}
      desktop={
        <DeskHome
          page="/dashboard"
          today={today}
          canOpen={isOwner(user)}
          dashboard={res.ok ? res.data : undefined}
          balances={balances.ok ? balances.data : undefined}
        />
      }
    />
  );
}
