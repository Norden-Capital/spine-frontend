"use client";

import { useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useDates } from "@/components/prefs/prefs-provider";
import { monthOfRange, periodNow } from "@/components/filters/period";
import { movePeriod, periodStart } from "@/lib/dashboard-types";
import { addDays, filtersToQuery, type Filters } from "@/lib/filters";
import { shortDay } from "@/lib/repeat-schedule";
import { PERIODS, PeriodCalendar, type DayRange } from "./period-calendar";

/** Desktop only: the calendar button of Home, for a list. It changes the dates and keeps the other filters. */
export function ListDates({ filters, today }: { filters: Filters; today: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const dates = useDates();
  const [pending, start] = useTransition();

  const go = (when: Pick<Filters, "month" | "from" | "to">) => {
    const q = filtersToQuery({ ...filters, month: undefined, from: undefined, to: undefined, ...when });
    start(() => router.push(`${pathname}${q ? `?${q}` : ""}`, { scroll: false }));
  };
  const goMonth = (day: string) => go(day.slice(0, 7) === today.slice(0, 7) ? {} : { month: day.slice(0, 7) });
  const pick = (range: DayRange) => {
    const month = monthOfRange(range, today);
    if (month) goMonth(month);
    else go(range);
  };

  const period = periodNow(filters, today);
  const lastMonth = movePeriod("MONTH", today, -1);
  const monthStart = `${filters.month ?? today.slice(0, 7)}-01`;
  const first = filters.from ?? filters.to ?? monthStart;
  const last = filters.to ?? (filters.from ? today : addDays(movePeriod("MONTH", monthStart, 1), -1));
  return (
    <PeriodCalendar
      className="hidden lg:flex"
      today={today}
      shown={period === "MONTH" ? undefined : { from: first, to: last > today ? today : last }}
      periods={PERIODS}
      period={period}
      onPeriod={(p) => (p === "MONTH" ? goMonth(today) : go({ from: periodStart(p, today), to: today }))}
      busy={pending}
      onPick={pick}
      format={(day) => shortDay(day, { dateFormat: dates.settings.dateFormat, weekday: true })}
      quick={[
        { label: "Last month", range: { from: lastMonth, to: addDays(movePeriod("MONTH", lastMonth, 1), -1) } },
        { label: "Last 30 days", range: { from: addDays(today, -29), to: today } },
      ]}
    />
  );
}
