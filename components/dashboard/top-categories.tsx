import { SectionCard } from "@/components/spine-ui";
import type { Dashboard } from "@/lib/dashboard-types";
import { CategoryRows, expensesHref } from "./rows";

/** Where the money goes. Simple rows for now: Design is drawing a new look (swap only this file). */
export function TopCategories({ d }: { d: Dashboard }) {
  const items = d.categories.filter((c) => Number(c.out) > 0).map((c) => ({ ...c, now: c.out, before: c.previousOut }));
  if (items.length === 0) return null;
  return (
    <SectionCard title="Top categories" action={{ label: "All", href: expensesHref(d) }}>
      <CategoryRows d={d} items={items} total={d.totals.out} what="spending" tone="bg-(--sp-card-front)" />
    </SectionCard>
  );
}
