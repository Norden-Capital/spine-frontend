import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  EmptyState,
  IconAdd,
  IconCalendarRepeat,
  IconNoResults,
  IconReceipt,
  IconWarning,
  PageHeader,
  SpMoney,
} from "@/components/spine-ui";
import { backendGet, requireUser } from "@/lib/auth";
import { displayName, type AdminUser, type CurrentUser } from "@/lib/auth-types";
import { isOwner } from "@/lib/roles";
import { getActiveCategories } from "@/lib/catalog-server";
import { filtersToQuery, hasFilters, parseFilters } from "@/lib/filters";
import { todayIn } from "@/lib/prefs";
import { getDateSettings } from "@/lib/prefs-server";
import { getList } from "@/lib/list-server";
import { monthLabel, monthOf, signedMoney } from "@/lib/transactions-types";
import { FilterBar, type PersonOption } from "@/components/filters/filter-bar";
import { periodName } from "@/components/filters/period";
import { ListDates } from "@/components/desktop/list-dates";
import { TxList, type ListPage } from "@/components/transactions/tx-list";
import { TransactionDetail } from "@/components/transactions/transaction-detail";
import { SidePanel, TransactionPanelSk } from "@/components/desktop/side-panel";
import { cn } from "@/lib/utils";
import { PageEmpty } from "@/components/nav/page-empty";
import { HeaderAddLink } from "@/components/nav/header-add-link";

export const metadata: Metadata = { title: "Expenses" };

// Blocks on the server on purpose (session/URL data), so nothing flashes.
export const instant = false;

/** Company transactions: month (or date range), search, filters, totals. */
export default async function TransactionsPage({ searchParams }: PageProps<"/transactions">) {
  const params = await searchParams;
  const [user, dates] = await Promise.all([requireUser("/transactions"), getDateSettings()]);
  const today = todayIn(dates.zone);
  const current = monthOf(today);
  const filters = parseFilters(params);
  // "Created by" is the owner's filter only (the backend says 403 to members).
  if (!isOwner(user) && filters.createdBy) {
    // Keep the address clean too: the same page without ?createdBy=.
    const clean = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (k === "createdBy" || v === undefined) continue;
      for (const one of Array.isArray(v) ? v : [v]) clean.append(k, one);
    }
    redirect(`/transactions${clean.size ? `?${clean}` : ""}`);
  }
  const range = Boolean(filters.from || filters.to);
  if (!range) filters.month = filters.month ?? current;
  if (filters.month && filters.month > current) redirect("/transactions");
  const query = filtersToQuery(filters);

  // ?open=<id>: that transaction beside the list (desktop). On a phone the address shows it alone.
  const open = typeof params.open === "string" && params.open ? params.open : null;
  const listQuery = filtersToQuery({ ...filters, month: filters.month === current ? undefined : filters.month });
  const closeHref = `/transactions${listQuery ? `?${listQuery}` : ""}`;

  const [list, categories, people] = await Promise.all([
    getList("/transactions", query),
    getActiveCategories(),
    peopleFor(user),
  ]);

  return (
    <div className="dk-split dk-fit">
      <div className={cn("dk-fit-col flex min-w-0 flex-col gap-4", open && "max-lg:hidden")}>
        <PageHeader
          title="Expenses"
          subtitle={
            <>
              <span className="lg:hidden">Company</span>
              {/* Desktop: what the list shows now (on a phone the month switch says it). */}
              <span className="hidden lg:inline" data-testid="list-shown">
                <span className="font-medium text-(--sp-text)">{periodName(filters, today)}</span>
                {list ? <ListSums list={list} /> : null}
              </span>
            </>
          }
          action={
            // Phone: repeat expenses (/recurring), desktop: the calendar (repeats are in the menu); then "+" (right-most).
            <div className="flex items-center gap-[8px]">
              <div className="contents lg:hidden">
                <HeaderAddLink
                  href="/recurring"
                  label="Repeat expenses"
                  testId="repeat-expenses-link"
                  icon={<IconCalendarRepeat aria-hidden />}
                  plain
                />
              </div>
              <ListDates filters={filters} today={today} />
              <HeaderAddLink href="/transactions/new" label="Add expense" />
            </div>
          }
        />

        <FilterBar
          filters={filters}
          today={today}
          categories={categories ?? []}
          people={people}
          apiPath="/transactions"
          placeholder="Search transactions"
          totalItems={list?.totalItems}
          totals={list?.totals ?? undefined}
          deskDates
          autoFocusSearch={params.search === "1"}
        />

        {list ? (
          <TxList
            key={query}
            first={list}
            query={query}
            apiPath="/transactions"
            hrefBase="/transactions"
            beside={{ open }}
            empty={
              hasFilters(filters) ? (
                <PageEmpty icon={<IconNoResults />} title="Nothing matches these filters" />
              ) : (
                <Empty month={filters.month} />
              )
            }
          />
        ) : (
          <EmptyState
            framed
            tone="danger"
            icon={<IconWarning aria-hidden />}
            title="Transactions could not be loaded"
            text="Please try again later."
          />
        )}
      </div>
      {open ? (
        <SidePanel closeHref={closeHref} label="Transaction">
          <Suspense key={open} fallback={<TransactionPanelSk />}>
            <TransactionDetail id={open} beside />
          </Suspense>
        </SidePanel>
      ) : null}
    </div>
  );
}

/** "Created by" choices: the owner only (Me + every member); members get none (field hidden). */
async function peopleFor(user: CurrentUser): Promise<PersonOption[]> {
  if (!isOwner(user)) return [];
  const me: PersonOption = { id: user.id, name: "Me" };
  try {
    const res = await backendGet("/admin/users");
    if (!res.ok) return [me];
    const users = (await res.json()) as AdminUser[];
    return [me, ...users.filter((u) => u.status !== "INVITED").map((u) => ({ id: u.id, name: displayName(u) }))];
  } catch {
    return [me];
  }
}

/** " · +$500.00 in · −$120.00 out · 12 transactions" (a side with no money is left out). */
function ListSums({ list }: { list: ListPage }) {
  const { in: moneyIn, out } = list.totals ?? {};
  const n = list.totalItems;
  return (
    <span className="tabular-nums">
      {Number(moneyIn) ? <> · <SpMoney direction="in">{signedMoney(moneyIn!, "in")} in</SpMoney></> : null}
      {Number(out) ? <> · <SpMoney direction="out">{signedMoney(out!, "out")} out</SpMoney></> : null}
      {n === undefined ? "" : ` · ${n.toLocaleString("en-US")} ${n === 1 ? "transaction" : "transactions"}`}
    </span>
  );
}

/** No transactions this month (no filters): fills the page down to the dock. */
function Empty({ month }: { month?: string }) {
  return (
    <PageEmpty
      icon={<IconReceipt />}
      title={`No transactions${month ? ` in ${monthLabel(month)}` : ""}`}
      text="Add an expense or an income with its proof."
      action={
        <Link
          href="/transactions/new"
          className="inline-flex min-h-[44px] items-center py-[8px] gap-[8px] rounded-full bg-(--sp-chip-active) px-[18px] text-[0.8125rem] leading-snug font-medium text-(--sp-chip-active-text) outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-[0.97] [&_svg]:size-[18px]"
        >
          <IconAdd aria-hidden />
          Add your first transaction
        </Link>
      }
    />
  );
}
