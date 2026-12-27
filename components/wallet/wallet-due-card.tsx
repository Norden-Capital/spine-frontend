import Link from "next/link";
import { DueBadge, RowIcon, SectionCard, SpMoney, SpRow } from "@/components/spine-ui";
import { CategoryIcon } from "@/components/expenses/category-icon";
import type { DateFormat } from "@/lib/prefs";
import { daysBetween, dueState, repeatLabel, shortDay } from "@/lib/repeat-schedule";
import { txDirection } from "@/lib/transactions-types";
import { walletSigned, type Recurring } from "@/lib/wallet-types";

/** Running items (not paused) whose next date is in the next 7 days, or already passed. Soonest first. */
export function walletDueSoon(items: Recurring[], today: string): Recurring[] {
  return items
    .filter(
      (r) =>
        r.active &&
        !(r.pausedUntil && r.pausedUntil > today) &&
        r.nextDate !== null &&
        daysBetween(today, r.nextDate) <= 7
    )
    .sort((a, b) => a.nextDate!.localeCompare(b.nextDate!));
}

/** Wallet dashboard: up to 3 recurring items due within 7 days, + "See all". Hidden when none. */
export function WalletDueCard({
  items,
  today,
  dateFormat,
  className,
}: {
  items: Recurring[];
  today: string;
  dateFormat: DateFormat;
  className?: string;
}) {
  const soon = walletDueSoon(items, today);
  if (soon.length === 0) return null;
  return (
    <SectionCard className={className} title="Due soon" action={{ label: "See all", href: "/wallet/recurring" }}>
      <div className="px-[4px]" data-testid="wallet-due-card">
        {soon.slice(0, 3).map((r) => {
          const dir = txDirection(r.type);
          const due = dueState(r.nextDate, today, { dateFormat });
          return (
            <SpRow
              key={r.id}
              href="/wallet/recurring"
              leading={
                <RowIcon>
                  <CategoryIcon name={r.category.icon} />
                </RowIcon>
              }
              title={r.name}
              subtitle={`${repeatLabel(r.unit, r.every)} · ${shortDay(r.nextDate!, { dateFormat, today, weekday: true })}`}
              trailing={
                <span className="flex shrink-0 flex-col items-end gap-[4px]" data-testid="wallet-due-card-row">
                  <SpMoney direction={dir} className="text-[0.8125rem] font-semibold whitespace-nowrap">
                    {walletSigned(r.amount, dir, r.currency)}
                  </SpMoney>
                  {due && <DueBadge state={due.state} label={due.label} />}
                </span>
              }
            />
          );
        })}
      </div>
    </SectionCard>
  );
}

/** Desktop wallet: the next date of everything that repeats, soonest first; the list scrolls. */
export function WalletNextCard({ items, today, dateFormat }: { items: Recurring[]; today: string; dateFormat: DateFormat }) {
  const next = items
    .filter((r) => r.active && !(r.pausedUntil && r.pausedUntil > today) && r.nextDate !== null)
    .sort((a, b) => a.nextDate!.localeCompare(b.nextDate!));
  return (
    <section
      aria-label="Coming next"
      className="dk-rep-fill dk-rep-scroll hidden flex-col rounded-[24px] bg-(--sp-panel) p-[14px] lg:flex"
      data-testid="wallet-next-card"
    >
      <h2 className="mb-[10px] text-[0.9375rem] leading-snug font-medium text-(--sp-text)">Coming next</h2>
      {next.length === 0 ? (
        <p className="text-[0.75rem] leading-snug text-(--sp-text-muted)">Nothing repeats now.</p>
      ) : (
        <ul className="flex flex-col gap-[4px]" data-scroll="">
          {next.map((r) => {
            const dir = txDirection(r.type);
            const due = dueState(r.nextDate, today, { dateFormat });
            return (
              <li key={r.id}>
                <Link
                  href="/wallet/recurring"
                  className="flex items-center gap-[10px] rounded-[14px] bg-(--sp-soft) px-[10px] py-[8px] text-(--sp-text) outline-none hover:brightness-97 focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
                >
                  <span className="flex size-[30px] shrink-0 items-center justify-center rounded-full bg-(--sp-panel) [&_svg]:size-[14px]">
                    <CategoryIcon name={r.category.icon} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.75rem] leading-snug font-medium">{r.name}</span>
                    <span className="block truncate text-[0.6875rem] leading-snug text-(--sp-text-muted)">
                      {due && due.state !== "later" ? due.label : shortDay(r.nextDate!, { dateFormat, today, weekday: true })}
                    </span>
                  </span>
                  <SpMoney direction={dir} className="text-[0.75rem] font-semibold whitespace-nowrap">
                    {walletSigned(r.amount, dir, r.currency)}
                  </SpMoney>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
