"use client";

import { useOptimistic, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { IconBack, IconChevronRight, Segmented } from "@/components/spine-ui";
import { cn } from "@/lib/utils";
import { dashboardHref, movePeriod, parsePeriod, periodLabel, type DashboardPeriod } from "@/lib/dashboard-types";

const NAV =
  "flex size-[44px] shrink-0 items-center justify-center rounded-full bg-(--sp-panel) text-(--sp-text) outline-none transition focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-95 disabled:pointer-events-none disabled:opacity-35 motion-reduce:transition-none [&_svg]:size-[18px]";
const UNIT: Record<DashboardPeriod, string> = { MONTH: "Month", QUARTER: "Quarter", YEAR: "Year" };

/**
 * Month / Quarter / Year and ‹ December 2026 ›, kept in the page address.
 * The picker moves at once; the blocks under it (`children`) are dimmed until
 * the new period comes, so old numbers never look like the new period's.
 */
export function DashboardPeriodView({
  period,
  date,
  today,
  children,
}: {
  period: DashboardPeriod;
  /** A day in the shown period. */
  date: string;
  today: string;
  children: ReactNode;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [shown, setShown] = useOptimistic({ period, date });

  const go = (next: { period: DashboardPeriod; date: string }) =>
    startTransition(() => {
      setShown(next);
      router.push(dashboardHref(next.period, next.date, today), { scroll: false });
    });

  const after = movePeriod(shown.period, shown.date, 1);
  const unit = UNIT[shown.period];
  return (
    <>
      <div className="flex flex-col gap-[10px]">
        <Segmented
          label="Period"
          value={shown.period}
          onValueChange={(v) => {
            if (v !== shown.period) go({ period: parsePeriod(v), date: shown.date });
          }}
          items={[
            { value: "MONTH", label: "Month" },
            { value: "QUARTER", label: "Quarter" },
            { value: "YEAR", label: "Year" },
          ]}
        />
        <div className="flex items-center justify-between gap-[8px]">
          <button
            type="button"
            aria-label={`${unit} before`}
            className={NAV}
            onClick={() => go({ period: shown.period, date: movePeriod(shown.period, shown.date, -1) })}
          >
            <IconBack aria-hidden />
          </button>
          <p
            aria-live="polite"
            data-testid="dashboard-period"
            className="min-w-0 flex-1 text-center text-[0.9375rem] leading-snug font-medium text-(--sp-text)"
          >
            {periodLabel(shown.period, shown.date)}
          </p>
          <button
            type="button"
            aria-label={`${unit} after`}
            disabled={after > today}
            className={NAV}
            onClick={() => go({ period: shown.period, date: after })}
          >
            <IconChevronRight aria-hidden />
          </button>
        </div>
      </div>
      <div
        aria-busy={pending || undefined}
        className={cn(
          "flex flex-col gap-[16px] transition-opacity motion-reduce:transition-none",
          pending && "pointer-events-none opacity-50"
        )}
      >
        {children}
      </div>
    </>
  );
}
