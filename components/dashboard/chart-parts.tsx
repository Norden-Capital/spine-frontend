import type { ReactNode } from "react";
import { compactMoney } from "@/lib/dashboard-types";
import { cn } from "@/lib/utils";

// Small parts shared by the dashboard charts.

export const NOTE = "text-[0.6875rem] leading-snug text-(--sp-text-muted)";
export const AXIS = "text-[10px] leading-none whitespace-nowrap text-(--sp-text-faint) tabular-nums";

/** $ axis (from 0) and its lines; `children` are drawn over the plot, `height` px tall. */
export function Plot({ ticks, height, children }: { ticks: number[]; height: number; children: ReactNode }) {
  const top = ticks[ticks.length - 1];
  return (
    <div className="flex gap-[8px]">
      <div aria-hidden className="relative w-[30px] shrink-0" style={{ height }}>
        {ticks.map((t) => (
          <span key={t} className={cn("absolute right-0 translate-y-1/2", AXIS)} style={{ bottom: (t / top) * height }}>
            {compactMoney(t)}
          </span>
        ))}
      </div>
      <div className="relative min-w-0 flex-1" style={{ height }}>
        {ticks.map((t) => (
          <span
            key={t}
            aria-hidden
            className="absolute inset-x-0 border-t border-(--sp-divider)"
            style={{ bottom: (t / top) * height }}
          />
        ))}
        {children}
      </div>
    </div>
  );
}

/** Desktop Home: this card always shows this month, whatever is picked in the calendar. */
export const AlwaysThisMonth = () => (
  <p className={cn("mt-[4px]", NOTE)}>Always this month. The calendar does not change this card.</p>
);

/** Instead of a chart with nothing in it. */
export function NothingToDraw({ children }: { children: ReactNode }) {
  return <p className="px-[14px] pt-[4px] pb-[12px] text-[0.75rem] leading-snug text-(--sp-text-muted)">{children}</p>;
}
