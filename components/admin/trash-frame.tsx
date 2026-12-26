import type { ReactNode } from "react";
import Link from "next/link";
import { IconDelete, IconExpenses, IconRepeat, TxHero } from "@/components/spine-ui";
import { BalancesIcon } from "@/components/balances/balance-parts";
import { TrashTabs } from "@/components/nav/trash-tabs";
import { getBalanceTrash } from "@/lib/balances-server";
import { getRecurringTrash } from "@/lib/recurring-server";
import { getTrash } from "@/lib/transactions-server";
import { cn } from "@/lib/utils";

type Kind = "expenses" | "repeats" | "balances";

/** The trash pages. A phone: tabs, then the list. Desktop: the list, and at the right what is in each trash. */
export async function TrashFrame({ value, children }: { value: Kind; children: ReactNode }) {
  const [expenses, repeats, balances] = await Promise.all([getTrash(), getRecurringTrash(), getBalanceTrash()]);
  const all = [
    { kind: "expenses", name: "Expenses", href: "/admin/trash", icon: <IconExpenses />, res: expenses },
    { kind: "repeats", name: "Repeat expenses", href: "/admin/trash/recurring", icon: <IconRepeat />, res: repeats },
    { kind: "balances", name: "Balances", href: "/admin/trash/balances", icon: <BalancesIcon />, res: balances },
  ].map((x) => ({ ...x, n: x.res.ok ? x.res.data.length : null }));
  const total = all.reduce((sum, x) => sum + (x.n ?? 0), 0);
  return (
    <div className="dk-grow contents">
      <div className="dk-rep-box contents lg:block">
        <div className="dk-rep-grid contents">
          <div className="dk-table dk-rep-table contents">
            <div className="contents lg:hidden">
              <TrashTabs value={value} />
            </div>
            {children}
          </div>
          <div className="dk-rep-side hidden flex-col gap-[14px] lg:flex">
            {/* The same card as an opened expense. */}
            <TxHero
              className="shrink-0"
              icon={<IconDelete />}
              tag="Admin"
              title="In the trash"
              meta="Only you can see and restore them."
              amount={`${total} ${total === 1 ? "item" : "items"}`}
            />
            <nav aria-label="Trash" className="dk-rep-fill flex flex-col gap-[6px] rounded-[24px] bg-(--sp-panel) p-[10px]">
              {all.map((x) => (
                <Link
                  key={x.kind}
                  href={x.href}
                  aria-current={x.kind === value ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-[12px] rounded-[18px] p-[10px] text-[0.875rem] font-medium outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring)",
                    x.kind === value ? "bg-(--dk-out) text-(--dk-ink)" : "text-(--sp-text) hover:bg-(--sp-soft)",
                  )}
                >
                  <span className="flex size-[38px] items-center justify-center rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[17px]">
                    {x.icon}
                  </span>
                  <span className="flex-1">{x.name}</span>
                  <span className="pr-[6px] font-semibold tabular-nums">{x.n ?? "–"}</span>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
}
