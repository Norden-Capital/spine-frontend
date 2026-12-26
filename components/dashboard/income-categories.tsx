import { SectionCard } from "@/components/spine-ui";
import { formatMoney } from "@/lib/transactions-types";
import { periodPhrase, previousName, spanName, type Dashboard } from "@/lib/dashboard-types";
import { CategoryTiles } from "./category-tiles";
import { expensesHref } from "./rows";
import { EASY_LINK, TileMosaic } from "./tiles";

/** Where the money comes from: the same tiles as "Top categories", in yellow. */
export function IncomeCategories({
  d,
  grow,
  always,
}: {
  d: Dashboard;
  /** Desktop: this much taller (px), so the columns of Home end on the same line. */
  grow?: number;
  /** Desktop: a $0.00 tile when there is no income, and the title says for which time. */
  always?: boolean;
}) {
  const note = always ? spanName(d) : undefined;
  const before = Number(d.previous.in);
  const items = d.incomeCategories.filter((c) => Number(c.in) > 0).map((c) => ({ ...c, now: c.in, before: c.previousIn }));
  if (items.length === 0 && always)
    return (
      <SectionCard title="Where money comes in" note={note}>
        <div className="px-[14px] pt-[2px] pb-[8px]">
          <p className="mb-[12px] text-[0.8125rem] leading-snug text-(--sp-text)">
            {d.current ? "No income yet." : `No income ${d.period === "CUSTOM" ? "in these days" : periodPhrase(d)}.`}
            {before > 0 ? ` ${previousName(d)}: ${formatMoney(before)}.` : ""}
          </p>
          <TileMosaic
            tiles={[{ id: "none", name: "Income", icon: "banknote", now: 0, before: null }]}
            total={0}
            what="income"
            tone="in"
            grow={grow}
            testId="dashboard-income-categories"
          />
        </div>
      </SectionCard>
    );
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
      note={note}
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
