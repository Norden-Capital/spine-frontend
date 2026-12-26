import { SectionCard } from "@/components/spine-ui";
import { periodPhrase, type Dashboard } from "@/lib/dashboard-types";
import { CategoryTiles } from "./category-tiles";
import { expensesHref } from "./rows";
import { EASY_LINK } from "./tiles";

/** Where the money comes from: the same tiles as "Top categories", in yellow. */
export function IncomeCategories({ d, grow }: { d: Dashboard; /** Desktop: this much taller (px), so the columns of Home end on the same line. */ grow?: number }) {
  const items = d.incomeCategories.filter((c) => Number(c.in) > 0).map((c) => ({ ...c, now: c.in, before: c.previousIn }));
  if (items.length === 0)
    return (
      <SectionCard title="Where money comes in">
        <p className="px-[14px] pt-[2px] pb-[8px] text-[0.8125rem] leading-snug text-(--sp-text-muted)">
          {d.current ? "No income yet." : `No income ${periodPhrase(d)}.`}
        </p>
      </SectionCard>
    );
  return (
    <SectionCard
      title="Where money comes in"
      action={{ label: "All", href: expensesHref(d, { type: "INCOME" }) }}
      className={EASY_LINK}
    >
      <CategoryTiles
        d={d}
        items={items}
        total={d.totals.in}
        beforeTotal={d.previous.in}
        what="income"
        tone="in"
        grow={grow}
        filter={{ type: "INCOME" }}
      />
    </SectionCard>
  );
}
