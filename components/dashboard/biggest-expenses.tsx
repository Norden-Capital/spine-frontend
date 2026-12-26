import { ListItem, SectionCard } from "@/components/spine-ui";
import { TxLogo } from "@/components/expenses/tx-logo";
import { SeeMore } from "./see-more";
import type { Dashboard } from "@/lib/dashboard-types";
import { formatDay, type DateFormat } from "@/lib/prefs";
import { signedMoney } from "@/lib/transactions-types";

/** Up to 5 single expenses; each opens its own page. */
export function BiggestExpenses({
  items,
  dateFormat,
  rows,
  more,
}: {
  items: Dashboard["biggest"];
  dateFormat: DateFormat;
  /** Desktop: only this many, then "See more". */
  rows?: number;
  /** Where "See more" goes. */
  more?: string;
}) {
  if (items.length === 0) return null;
  return (
    <SectionCard title="Biggest expenses">
      {/* Desktop: the same space beside a row as in "Recent", so the hover colour does not touch the card. */}
      <div className="lg:px-[8px]" data-testid="dashboard-biggest" data-rows={rows && Math.min(rows, items.length)} data-most={rows && items.length}>
        {items.slice(0, rows).map((x) => (
          <ListItem
            key={x.id}
            href={`/transactions/${encodeURIComponent(x.id)}`}
            icon={<TxLogo logoUrls={x.logoUrls} icon={x.icon} />}
            title={x.title || x.categoryName}
            meta={`${x.parentName ? `${x.parentName} › ` : ""}${x.categoryName} • ${formatDay(x.date, { dateFormat })}`}
            amount={signedMoney(x.amount, "out")}
            className="lg:px-[10px]"
          />
        ))}
      </div>
      {more ? <SeeMore href={more} label="See more big expenses" /> : null}
    </SectionCard>
  );
}
