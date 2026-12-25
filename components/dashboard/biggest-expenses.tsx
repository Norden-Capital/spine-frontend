import { ListItem, SectionCard } from "@/components/spine-ui";
import { TxLogo } from "@/components/expenses/tx-logo";
import type { Dashboard } from "@/lib/dashboard-types";
import { formatDay, type DateFormat } from "@/lib/prefs";
import { signedMoney } from "@/lib/transactions-types";

/** Up to 5 single expenses; each opens its own page. */
export function BiggestExpenses({ items, dateFormat }: { items: Dashboard["biggest"]; dateFormat: DateFormat }) {
  if (items.length === 0) return null;
  return (
    <SectionCard title="Biggest expenses">
      <div data-testid="dashboard-biggest">
        {items.map((x) => (
          <ListItem
            key={x.id}
            href={`/transactions/${encodeURIComponent(x.id)}`}
            icon={<TxLogo logoUrls={x.logoUrls} icon={x.icon} />}
            title={x.title || x.categoryName}
            meta={`${x.parentName ? `${x.parentName} › ` : ""}${x.categoryName} • ${formatDay(x.date, { dateFormat })}`}
            amount={signedMoney(x.amount, "out")}
          />
        ))}
      </div>
    </SectionCard>
  );
}
