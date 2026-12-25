import Link from "next/link";
import { SectionCard } from "@/components/spine-ui";
import { TxLogo } from "@/components/expenses/tx-logo";
import { balancePath } from "@/lib/balances-types";
import type { ComingItem, Dashboard } from "@/lib/dashboard-types";
import type { DateFormat } from "@/lib/prefs";
import { shortDay } from "@/lib/repeat-schedule";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { ROUND, ROW_LINK } from "./rows";

const COMING_ROWS = 5;

function comingHref(c: ComingItem): string {
  return c.kind === "BALANCE_CUT" ? balancePath(c.id) : "/recurring";
}

/** The next 14 days: repeat expenses and balance cuts, with both totals. */
export function ComingPayments({ coming, dateFormat }: { coming: Dashboard["coming"]; dateFormat: DateFormat }) {
  if (coming.items.length === 0) return null;
  const more = coming.items.length - COMING_ROWS;
  return (
    <SectionCard title="Coming payments · 14 days" action={{ label: "Repeat", href: "/recurring" }}>
      <div className="px-[14px] pb-[14px]" data-testid="dashboard-coming">
        <ul className="space-y-[12px]">
          {coming.items.slice(0, COMING_ROWS).map((c, i) => (
            <li key={`${c.kind}-${c.id}-${c.date}-${i}`}>
              <Link href={comingHref(c)} className={cn(ROW_LINK, "items-start")}>
                <span className={ROUND}>
                  <TxLogo logoUrls={c.logoUrls} icon={c.icon} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[0.75rem] leading-snug font-medium text-(--sp-text)">
                    {c.label ? `${c.title} · ${c.label}` : c.title}
                  </span>
                  <span className="mt-[2px] block text-[0.625rem] leading-snug text-(--sp-text-muted)">
                    {shortDay(c.date, { dateFormat, weekday: true })} · {c.kind === "BALANCE_CUT" ? "Balance cut" : "Repeat"}
                  </span>
                </span>
                <span className="shrink-0 text-[0.8125rem] leading-snug font-semibold text-(--sp-text) tabular-nums">
                  {formatMoney(c.amount)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {more > 0 ? (
          <p className="mt-[12px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">and {more} more</p>
        ) : null}
        <div className="mt-[14px] border-t border-(--sp-divider) pt-[10px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
          <p className="flex justify-between gap-[8px]">
            <span>New money to pay</span>
            <span className="font-semibold text-(--sp-text) tabular-nums">{formatMoney(coming.newMoney)}</span>
          </p>
          <p className="mt-[2px] flex justify-between gap-[8px]">
            <span>Taken from balances (already paid)</span>
            <span className="tabular-nums">{formatMoney(coming.fromBalances)}</span>
          </p>
        </div>
      </div>
    </SectionCard>
  );
}
