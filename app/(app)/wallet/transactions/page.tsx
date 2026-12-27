import type { Metadata } from "next";
import { Suspense } from "react";
import { IconNoResults, IconReceipt, PageHeader, SpMoney } from "@/components/spine-ui";
import { filtersToQuery, hasFilters, parseFilters } from "@/lib/filters";
import { todayIn } from "@/lib/prefs";
import { getDateSettings, getPreferences } from "@/lib/prefs-server";
import { getList } from "@/lib/list-server";
import { monthLabel, monthOf } from "@/lib/transactions-types";
import { getWalletCategories } from "@/lib/wallet-server";
import { walletCurrencyOf, walletSigned, type WalletCurrency } from "@/lib/wallet-types";
import { ListDates } from "@/components/desktop/list-dates";
import { OpenBeside } from "@/components/desktop/open-beside";
import { TransactionPanelSk } from "@/components/desktop/side-panel";
import { periodName } from "@/components/filters/period";
import { WalletTxDetail } from "@/components/wallet/wallet-tx-detail";
import { FilterBar } from "@/components/filters/filter-bar";
import { TxList, type ListPage } from "@/components/transactions/tx-list";
import { PageEmpty } from "@/components/nav/page-empty";
import { HeaderAddLink } from "@/components/nav/header-add-link";
import { WalletLoadError } from "@/components/wallet/wallet-page-head";

export const metadata: Metadata = { title: "Wallet transactions" };

// Blocks on the server on purpose (session/URL data), so nothing flashes.
export const instant = false;

/** My private wallet transactions: month (or range), search, filters, totals. */
export default async function WalletTransactionsPage({ searchParams }: PageProps<"/wallet/transactions">) {
  const params = await searchParams;
  const [dates, prefs] = await Promise.all([getDateSettings(), getPreferences()]);
  const today = todayIn(dates.zone);
  const current = monthOf(today);
  const filters = parseFilters(params);
  delete filters.createdBy; // not used on the wallet
  const range = Boolean(filters.from || filters.to);
  if (!range) filters.month = filters.month && filters.month <= current ? filters.month : current;
  const query = filtersToQuery(filters);
  const [list, categories] = await Promise.all([getList("/wallet/transactions", query), getWalletCategories()]);
  const currency = walletCurrencyOf(list?.currency ?? prefs.walletCurrency);

  // ?open=<id>: that transaction beside the list (desktop). On a phone the address shows it alone.
  const open = typeof params.open === "string" && params.open ? params.open : null;
  const listQuery = filtersToQuery({ ...filters, month: filters.month === current ? undefined : filters.month });
  const closeHref = `/wallet/transactions${listQuery ? `?${listQuery}` : ""}`;

  return (
    <OpenBeside
      open={open}
      closeHref={closeHref}
      label="Transaction"
      skeleton={<TransactionPanelSk />}
      item={
        open ? (
          <Suspense key={open} fallback={<TransactionPanelSk />}>
            <WalletTxDetail id={open} beside />
          </Suspense>
        ) : null
      }
    >
      <PageHeader
        title="Wallet transactions"
        subtitle={
          <>
            <span className="lg:hidden">Personal · only you</span>
            {/* Desktop: what the list shows now (on a phone the month switch says it). */}
            <span className="hidden lg:inline" data-testid="list-shown">
              <span className="font-medium text-(--sp-text)">{periodName(filters, today)}</span>
              {list ? <ListSums list={list} currency={currency} /> : null}
            </span>
          </>
        }
        back={{ href: "/wallet", label: "Wallet" }}
        action={
          <div className="flex items-center gap-[8px]">
            <ListDates filters={filters} today={today} />
            <HeaderAddLink href="/wallet/transactions/new" label="Add to wallet" />
          </div>
        }
      />

      <FilterBar
        filters={filters}
        today={today}
        categories={categories.ok ? categories.data : []}
        people={[]}
        apiPath="/wallet/transactions"
        placeholder="Description, website"
        totalItems={list?.totalItems}
        totals={list?.totals ?? undefined}
        currency={currency}
        deskDates
      />

      {list ? (
        <TxList
          key={query}
          first={list}
          query={query}
          apiPath="/wallet/transactions"
          hrefBase="/wallet/transactions"
          empty={
            hasFilters(filters) ? (
              <PageEmpty icon={<IconNoResults />} title="Nothing matches these filters" />
            ) : (
              <PageEmpty icon={<IconReceipt />} title={`Nothing in ${monthLabel(filters.month ?? current)}`} />
            )
          }
        />
      ) : (
        <WalletLoadError what="Your transactions" />
      )}
    </OpenBeside>
  );
}

/** " · +500.00 MAD in · −120.00 MAD out · 12 transactions" (a side with no money is left out). */
function ListSums({ list, currency }: { list: ListPage; currency: WalletCurrency }) {
  const { in: moneyIn, out } = list.totals ?? {};
  const n = list.totalItems;
  return (
    <span className="tabular-nums">
      {Number(moneyIn) ? <> · <SpMoney direction="in">{walletSigned(moneyIn!, "in", currency)} in</SpMoney></> : null}
      {Number(out) ? <> · <SpMoney direction="out">{walletSigned(out!, "out", currency)} out</SpMoney></> : null}
      {n === undefined ? "" : ` · ${n.toLocaleString("en-US")} ${n === 1 ? "transaction" : "transactions"}`}
    </span>
  );
}
