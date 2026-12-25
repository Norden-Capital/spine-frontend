import { SectionCard } from "@/components/spine-ui";
import { BalanceRow } from "@/components/balances/balance-parts";
import { byUrgency, type Balance } from "@/lib/balances-types";
import type { DateFormat } from "@/lib/prefs";

/** The 2 most urgent balances (red or amber only). `items` null = could not load. */
export function RunningOut({ items, today, dateFormat }: { items: Balance[] | null; today: string; dateFormat: DateFormat }) {
  const urgent = items?.filter((b) => b.urgency !== "GREEN").sort(byUrgency).slice(0, 2);
  if (urgent?.length === 0) return null;
  return (
    <SectionCard title="Balances running out" action={{ label: "Balances", href: "/balances" }}>
      {urgent ? (
        <div className="px-[4px] pb-[6px]" data-testid="dashboard-balances">
          {urgent.map((b) => (
            <BalanceRow key={b.id} b={b} today={today} dateFormat={dateFormat} />
          ))}
        </div>
      ) : (
        <p className="px-[14px] pt-[4px] pb-[12px] text-[0.75rem] leading-snug text-(--sp-text-muted)">
          Could not load. Please try again later.
        </p>
      )}
    </SectionCard>
  );
}
