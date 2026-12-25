import type { ReactNode } from "react";
import Link from "next/link";
import { CategoryIcon } from "@/components/expenses/category-icon";
import { changeText, previousName, shareOf, shareText, type Dashboard } from "@/lib/dashboard-types";
import { filtersToQuery, type Filters } from "@/lib/filters";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";

// Rows shared by the dashboard blocks.

export const ROW_LINK =
  "-mx-[6px] flex gap-[11px] rounded-[12px] px-[6px] outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:bg-(--sp-soft)";
export const ROUND =
  "flex size-[33px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[15px]";

/** The company list for the same period (expenses, + a category, a person or another type). */
export function expensesHref(d: Pick<Dashboard, "period" | "from" | "to">, more: Filters = {}): string {
  const when: Filters = d.period === "MONTH" ? { month: d.from.slice(0, 7) } : { from: d.from, to: d.to };
  return `/transactions?${filtersToQuery({ ...when, type: "EXPENSE", ...more })}`;
}

/** Icon, name + money, a bar and a gray line (categories, income, members). */
export function ShareRow({
  icon,
  name,
  amount,
  share,
  note,
  tone,
  href,
}: {
  icon: ReactNode;
  name: string;
  amount: string;
  share: number;
  note: string;
  tone: string;
  href?: string;
}) {
  const body = (
    <>
      {icon}
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-[8px]">
          <span className="min-w-0 truncate text-[0.75rem] leading-snug font-medium text-(--sp-text)">{name}</span>
          <span className="shrink-0 text-[0.8125rem] leading-snug font-semibold text-(--sp-text) tabular-nums">
            {formatMoney(amount)}
          </span>
        </span>
        {/* The % is in the text under it. */}
        <span aria-hidden className="mt-[6px] block h-[6px] overflow-hidden rounded-full bg-(--sp-soft)">
          <span className={cn("block h-full rounded-full", tone)} style={{ width: `${Math.max(share * 100, share > 0 ? 2 : 0)}%` }} />
        </span>
        <span className="mt-[5px] block text-[0.625rem] leading-snug text-(--sp-text-muted)">{note}</span>
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={cn(ROW_LINK, "items-start")}>
      {body}
    </Link>
  ) : (
    <div className="flex items-start gap-[11px]">{body}</div>
  );
}

const TOP = 5;

export type CategoryAmount = { id: string; name: string; icon: string; parentName: string | null; now: string; before: string };

/** The 5 biggest categories + "Other (N categories)": icon, bar, % and the change. */
export function CategoryRows({
  d,
  items,
  total,
  what,
  tone,
  filter,
}: {
  d: Dashboard;
  /** Biggest first, none empty. */
  items: CategoryAmount[];
  total: string;
  /** "% of spending" / "% of income". */
  what: "spending" | "income";
  tone: string;
  /** More filters for the list a row opens. */
  filter?: Filters;
}) {
  const rest = items.slice(TOP);
  const sum = (key: "now" | "before") => rest.reduce((t, c) => t + Number(c[key]), 0).toFixed(2);
  const other = { now: sum("now"), before: sum("before") };
  const versus = previousName(d, true);
  // The list's filter on a main category also takes its subcategories: when those have money
  // too, the list would show more than this row, so the row is not a link.
  const exact = (c: CategoryAmount) => c.parentName !== null || !items.some((x) => x.parentName === c.name);
  const note = (c: { now: string; before: string }) =>
    `${shareText(shareOf(c.now, total))} of ${what} · vs ${versus} ${changeText(c.now, c.before)}`;
  const icon = (name: string) => (
    <span className={ROUND}>
      <CategoryIcon name={name} />
    </span>
  );
  return (
    <ul className="space-y-[14px] px-[14px] pb-[14px]" data-testid={`dashboard-${what}-categories`}>
      {items.slice(0, TOP).map((c) => (
        <li key={c.id}>
          <ShareRow
            icon={icon(c.icon)}
            name={c.parentName ? `${c.parentName} › ${c.name}` : c.name}
            amount={c.now}
            share={shareOf(c.now, total)}
            note={note(c)}
            tone={tone}
            href={exact(c) ? expensesHref(d, { ...filter, categoryIds: [c.id] }) : undefined}
          />
        </li>
      ))}
      {rest.length > 0 ? (
        <li>
          <ShareRow
            icon={icon("folder")}
            name={`Other (${rest.length} ${rest.length === 1 ? "category" : "categories"})`}
            amount={other.now}
            share={shareOf(other.now, total)}
            note={note(other)}
            tone={tone}
          />
        </li>
      ) : null}
    </ul>
  );
}
