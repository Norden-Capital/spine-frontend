import { SectionCard } from "@/components/spine-ui";
import type { Dashboard } from "@/lib/dashboard-types";
import { CategoryRows, expensesHref } from "./rows";

/** Where the money comes from; hidden with no income. */
export function IncomeCategories({ d }: { d: Dashboard }) {
  const items = d.incomeCategories.filter((c) => Number(c.in) > 0).map((c) => ({ ...c, now: c.in, before: c.previousIn }));
  if (items.length === 0) return null;
  return (
    <SectionCard title="Where money comes in" action={{ label: "All", href: expensesHref(d, { type: "INCOME" }) }}>
      <CategoryRows d={d} items={items} total={d.totals.in} what="income" tone="bg-(--sp-income)" filter={{ type: "INCOME" }} />
    </SectionCard>
  );
}
