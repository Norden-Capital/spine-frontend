import { IconCalendar, IconReceipt, StatTiles } from "@/components/spine-ui";
import type { Dashboard } from "@/lib/dashboard-types";
import { daysBetween } from "@/lib/repeat-schedule";
import { formatMoney } from "@/lib/transactions-types";

/** How many expenses, and the average a day (only the days that have passed). */
export function SpendTiles({ d }: { d: Dashboard }) {
  const days = daysBetween(d.from, d.current ? d.today : d.to) + 1;
  return (
    <StatTiles
      items={[
        {
          icon: <IconReceipt />,
          tone: "soft",
          value: d.count.toLocaleString("en-US"),
          label: d.count === 1 ? "Expense" : "Expenses",
        },
        {
          icon: <IconCalendar />,
          tone: "soft",
          value: formatMoney(Number(d.totals.out) / days),
          label: `Average a day (${days} ${days === 1 ? "day" : "days"})`,
        },
      ]}
    />
  );
}
