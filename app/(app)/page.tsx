import Link from "next/link";
import {
  BalanceCard,
  IconExpenses,
  IconLock,
  IconRepeat,
  IconReports,
  IconSearch,
  ListItem,
  PageHeader,
  SectionCard,
  SwapStack,
} from "@/components/spine-ui";
import { requireUser } from "@/lib/auth";
import { formatDay, todayIn } from "@/lib/prefs";
import { getDateSettings } from "@/lib/prefs-server";
import { getRecurringDue } from "@/lib/recurring-server";
import { getMonth } from "@/lib/transactions-server";
import { monthOf, signedMoney, txDirection, type Transaction } from "@/lib/transactions-types";
import { TxLogo } from "@/components/expenses/tx-logo";
import { LinkAddPill, LinkIconButton, LinkQuickAction, QuickActionsPanel } from "@/components/home/home-links";
import { DueSoonCard } from "@/components/recurring/due-soon-card";
import { BalancesCard } from "@/components/balances/balances-card";
import { BalancesIcon } from "@/components/balances/balance-parts";
import { getBalances } from "@/lib/balances-server";
import { ByWidth } from "@/components/desktop/by-width";
import { DeskHome } from "@/components/desktop/desk-home";
import { RECENT_ROWS } from "@/components/desktop/paths";
import { isOwner } from "@/lib/roles";
import { byUrgency } from "@/lib/balances-types";

// Blocks on the server on purpose (session data), so nothing flashes.
export const instant = false;

/**
 * Company home (one structure with the wallet): header, two cards (Company
 * in front, the locked Personal wallet behind, swap them), quick actions,
 * due soon, recent. The wallet balance is never loaded here (privacy).
 */
export default async function HomePage() {
  const [user, dates] = await Promise.all([requireUser("/"), getDateSettings()]);
  const today = todayIn(dates.zone);
  const month = monthOf(today);
  // Repeat-expense reminders waiting ("Due soon" card): everyone sees them, like the alerts.
  const [res, due, balances] = await Promise.all([
    getMonth(month),
    getRecurringDue(),
    // Balances: owner and members (everyone manages them).
    getBalances(),
  ]);
  const items = res.ok ? res.data.items : [];

  // The Company card: this month's company money (USD).
  const totals = res.ok ? res.data.totals : undefined;
  const out = totals?.out ?? "0";
  const income = totals?.in ?? "0";
  const net = totals?.net ?? "0";

  const newest = [...items].sort((a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt));
  const recent = newest.slice(0, 5);

  const phone = (
    <div className="flex flex-col gap-[16px]">
      <PageHeader
        title="Company"
        subtitle="Norden Capital · your team's expenses"
        action={<LinkIconButton href="/transactions?search=1" label="Search" icon={<IconSearch />} />}
      />

      <SwapStack
        labels={["Company", "Personal wallet"]}
        cards={[
          <BalanceCard
            key="company"
            tag="Company"
            amountLabel="Out this month"
            amount={signedMoney(out, "out")}
            detail={{ label: "In", value: signedMoney(income, "in") }}
            footer={{ label: "Net", value: signedMoney(net, "net"), direction: "net" }}
            action={<LinkAddPill glass href="/transactions/new" label="Expense" testId="home-add-expense" />}
          />,
          // Always locked here: no wallet data is loaded on the company home.
          <div key="wallet" className="sp-card-sun" data-testid="home-wallet-card">
            <BalanceCard
              tag={
                <span className="flex items-center gap-[5px]">
                  Personal wallet <IconLock className="size-[14px]" aria-hidden />
                </span>
              }
              amountLabel="Balance"
              amount="••••••"
              detail={{ label: "Status", value: "Locked" }}
              footer={{ label: "Only you", value: "PIN to open" }}
              action={
                <LinkAddPill glass href="/wallet" label="Unlock" icon={<IconLock aria-hidden />} testId="home-wallet-unlock" />
              }
            />
          </div>,
        ]}
      />

      {/* Same for every role. No "Add": the card's "+ Expense" pill does it. No "Alerts": the bell opens them. No "Search": it is in the header. */}
      <QuickActionsPanel>
        <LinkQuickAction href="/dashboard" label="Dashboard" icon={<IconReports />} />
        <LinkQuickAction href="/recurring" label="Repeat" icon={<IconRepeat />} />
        <LinkQuickAction href="/transactions" label="All" icon={<IconExpenses />} />
        <LinkQuickAction href="/balances" label="Balances" icon={<BalancesIcon />} />
      </QuickActionsPanel>

      {due?.ok && <DueSoonCard items={due.data} dates={dates} today={today} />}

      {balances.ok && (
        <BalancesCard
          list={{ ...balances.data, items: [...balances.data.items].sort(byUrgency) }}
          dates={dates}
          today={today}
        />
      )}

      <SectionCard title="Recent" action={{ label: "View All", href: "/transactions" }}>
        {!res.ok ? (
          <p className="px-[14px] pt-[4px] pb-[12px] text-[0.75rem] leading-snug text-(--sp-text-muted)">
            Could not load. Please try again later.
          </p>
        ) : recent.length === 0 ? (
          <div className="flex flex-col items-start gap-[12px] px-[14px] pt-[4px] pb-[12px]">
            <p className="text-[0.75rem] leading-snug text-(--sp-text-muted)">Nothing this month yet.</p>
            <Link
              href="/transactions/new"
              className="inline-flex min-h-[44px] items-center py-[8px] rounded-full bg-(--sp-chip-active) px-[18px] text-[0.8125rem] leading-snug font-medium text-(--sp-chip-active-text) outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-[0.97]"
            >
              Add your first transaction
            </Link>
          </div>
        ) : (
          recent.map((tx) => <RecentRow key={tx.id} tx={tx} day={formatDay(tx.date, dates)} />)
        )}
      </SectionCard>
    </div>
  );

  // Desktop: Home and the dashboard are one page; its numbers load in the browser, so a phone never loads them.
  return (
    <ByWidth
      phone={phone}
      desktop={
        <DeskHome
          page="/"
          today={today}
          canOpen={isOwner(user)}
          month={totals}
          recent={newest.slice(0, RECENT_ROWS)}
          due={due.ok ? due.data : undefined}
          balances={balances.ok ? balances.data : undefined}
        />
      }
    />
  );
}

function RecentRow({ tx, day }: { tx: Transaction; day: string }) {
  const dir = txDirection(tx.type);
  return (
    <ListItem
      href={`/transactions/${encodeURIComponent(tx.id)}`}
      icon={<TxLogo logoUrls={tx.logoUrls} icon={tx.category.icon} />}
      title={tx.description || tx.category.name}
      meta={`${tx.category.name} • ${day}`}
      amount={signedMoney(tx.amount, dir)}
      tone={dir === "in" ? "income" : "expense"}
    />
  );
}
