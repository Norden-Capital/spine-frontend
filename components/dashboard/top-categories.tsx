import { SectionCard } from "@/components/spine-ui";
import type { Dashboard } from "@/lib/dashboard-types";
import { CategoryTiles } from "./category-tiles";
import { expensesHref } from "./rows";
import { EASY_LINK } from "./tiles";

/** Where the money goes: tiles sized by amount, each opens its expenses. Hidden with no expenses. */
export function TopCategories({ d, grow }: { d: Dashboard; /** Desktop: this much taller (px), so the columns of Home end on the same line. */ grow?: number }) {
  const items = d.categories.filter((c) => Number(c.out) > 0).map((c) => ({ ...c, now: c.out, before: c.previousOut }));
  if (items.length === 0) return null;
  return (
    <SectionCard title="Top categories" action={{ label: "All", href: expensesHref(d) }} className={EASY_LINK}>
      <CategoryTiles d={d} items={items} total={d.totals.out} beforeTotal={d.previous.out} what="spending" tone="out" grow={grow} />
    </SectionCard>
  );
}
