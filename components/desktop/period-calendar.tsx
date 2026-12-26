"use client";

import { useState } from "react";
import { Popover } from "@base-ui/react/popover";
import { DateRangePicker, IconCalendar } from "@/components/spine-ui";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import type { DashboardPeriod } from "@/lib/dashboard-types";
import { cn } from "@/lib/utils";

export type DayRange = { from: string; to: string };

/** The first choices in the calendar: the period that runs now. */
export const PERIODS = [
  { value: "MONTH", label: "1 month", name: "This month" },
  { value: "QUARTER", label: "3 months", name: "This quarter" },
  { value: "YEAR", label: "1 year", name: "This year" },
] as const;

const QUICK =
  "h-[36px] flex-1 rounded-full bg-(--sp-soft) px-[12px] text-[0.75rem] font-medium text-(--sp-text) outline-none transition-colors hover:bg-(--dk-hover-card) focus-visible:ring-3 focus-visible:ring-(--sp-ring)";
const END = "min-w-0 flex-1 rounded-[14px] bg-(--sp-soft) px-[12px] py-[8px]";

/**
 * Desktop only: the round calendar button at the top right of Home and Expenses. It opens a from–to calendar:
 * the first click is the first day, the second click the last day, and the page shows these days.
 */
export function PeriodCalendar({
  today,
  shown,
  busy,
  periods,
  period,
  onPeriod,
  onPick,
  quick,
  format,
  className = "dk-dates",
}: {
  today: string;
  /** The days shown now, when they are not this month. */
  shown?: DayRange;
  busy?: boolean;
  /** This month, quarter, year: at the top. */
  periods: readonly { value: DashboardPeriod; label: string; name: string }[];
  /** The one shown now. */
  period?: DashboardPeriod;
  onPeriod: (period: DashboardPeriod) => void;
  onPick: (range: DayRange) => void;
  quick: { label: string; range: DayRange }[];
  format: (day: string) => string;
  /** Its place; the usual one is fixed at the top right (Home). */
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const [pick, setPick] = useState<Partial<DayRange>>({});
  const change = (next: boolean) => {
    if (next) setPick(shown ?? {});
    setOpen(next);
  };
  const done = (range: DayRange) => {
    setOpen(false);
    onPick(range);
  };
  return (
    <Popover.Root open={open} onOpenChange={change}>
      <Tooltip>
        <TooltipTrigger
          render={
            <Popover.Trigger
              aria-label="Pick dates"
              aria-busy={busy || undefined}
              data-testid="desk-dates"
              className={cn(
                "flex size-[44px] items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&_svg]:size-[18px]",
                shown || open
                  ? "bg-(--sp-chip-active) text-(--sp-chip-active-text)"
                  : "bg-(--sp-panel) text-(--sp-text) hover:bg-(--dk-hover)",
                className,
              )}
            >
              <IconCalendar aria-hidden />
            </Popover.Trigger>
          }
        />
        <TooltipContent side="bottom">Pick dates</TooltipContent>
      </Tooltip>
      <Popover.Portal>
        {/* Always under the button. The button does not get smaller on a press: the calendar would follow it. */}
        <Popover.Positioner
          className="isolate z-50 outline-none"
          align="end"
          side="bottom"
          sideOffset={10}
          collisionAvoidance={{ side: "none", align: "shift", fallbackAxisSide: "none" }}
        >
          <Popover.Popup
            aria-label="Pick dates"
            className={cn(
              "max-h-[max(280px,calc(100svh-160px))] w-[348px] origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-[24px] bg-(--sp-sheet) p-[14px] text-(--sp-text) outline-none",
              "shadow-[0_12px_32px_-12px_rgb(0_0_0/0.35)] ring-1 ring-[color-mix(in_oklab,var(--sp-text)_8%,transparent)]",
              "transition-[opacity,scale] duration-150 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none",
            )}
          >
            <div role="group" aria-label="Period" className="mb-[8px] flex gap-[4px] rounded-full bg-(--sp-soft) p-[4px]">
              {periods.map((p) => (
                <button
                  key={p.value}
                  type="button"
                  aria-pressed={p.value === period}
                  aria-label={`${p.label}: ${p.name.toLowerCase()}`}
                  onClick={() => {
                    setOpen(false);
                    onPeriod(p.value);
                  }}
                  className={cn(
                    "h-[36px] flex-1 rounded-full text-[0.75rem] font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-(--sp-ring)",
                    p.value === period
                      ? "bg-(--sp-chip-active) text-(--sp-chip-active-text)"
                      : "text-(--sp-text) hover:bg-(--dk-hover-card)",
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>
            <div className="mb-[12px] flex gap-[8px]" aria-live="polite">
              {(["from", "to"] as const).map((k) => (
                <p key={k} className={END}>
                  <span className="block text-[0.625rem] leading-snug text-(--sp-text-muted)">{k === "from" ? "From" : "To"}</span>
                  <span
                    className={cn(
                      "block truncate text-[0.8125rem] leading-snug font-medium tabular-nums",
                      !pick[k] && "font-normal text-(--sp-text-muted)",
                    )}
                  >
                    {pick[k] ? format(pick[k]) : k === "to" && pick.from ? "Pick the last day" : k === "from" ? "Pick the first day" : "–"}
                  </span>
                </p>
              ))}
            </div>
            <DateRangePicker
              today={today}
              from={pick.from}
              to={pick.to}
              initialMonth={(shown?.to ?? today).slice(0, 7)}
              onChange={(r) => {
                setPick(r);
                if (r.from && r.to) done({ from: r.from, to: r.to });
              }}
            />
            <div className="mt-[10px] flex gap-[8px]">
              {quick.map((q) => (
                <button key={q.label} type="button" className={QUICK} onClick={() => done(q.range)}>
                  {q.label}
                </button>
              ))}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
