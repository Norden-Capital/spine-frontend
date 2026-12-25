"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { api, errorMessage } from "@/lib/api";
import { signedMoney, type Totals, type Transaction } from "@/lib/transactions-types";
import { walletCurrencyOf, type WalletCurrency, type WalletTx } from "@/lib/wallet-types";
import { TxLogo } from "@/components/expenses/tx-logo";
import { useDates } from "@/components/prefs/prefs-provider";
import { TableHead } from "@/components/desktop/desk-table";
import { isDesktopNow } from "@/components/desktop/use-desktop";
import { todayIn } from "@/lib/prefs";
import { shortDay } from "@/lib/repeat-schedule";
import { ListItem, SpButton } from "@/components/spine-ui";

type Row = Pick<
  Transaction | WalletTx,
  "id" | "type" | "amount" | "date" | "description" | "logoUrls" | "category" | "createdAt"
> & {
  /** Wallet rows only: the row's own currency. */
  currency?: WalletCurrency;
  /** Company rows only (desktop column "Added by"). */
  createdBy?: Transaction["createdBy"];
};

export type ListPage<T extends Row = Row> = {
  items: T[];
  totals: Totals;
  /** Wallet only: the default currency the totals are in, and the rate used ("10.00"). */
  currency?: WalletCurrency;
  usdRate?: string;
  page?: number;
  hasNext?: boolean;
  totalItems?: number;
};

/**
 * Totals (they follow the filters) + rows grouped by day (kit list style)
 * + "Load more". `query` = the filter query string; `apiPath` = "/transactions"
 * or "/wallet/transactions"; `hrefBase` = where a row links to.
 */
export function TxList({
  first,
  query,
  apiPath,
  hrefBase,
  empty,
  beside,
}: {
  first: ListPage;
  query: string;
  apiPath: string;
  hrefBase: string;
  empty: React.ReactNode;
  /**
   * Company list, desktop: a click opens the item beside the list (?open=<id>) and not its page.
   * null = nothing open. On a phone a tap always opens the page.
   */
  beside?: { open: string | null };
}) {
  const router = useRouter();
  const dates = useDates();
  // Wallet rows show their own currency; company rows stay "$".
  const today = todayIn(dates.settings.zone);
  const wallet = apiPath.startsWith("/wallet/");
  const [items, setItems] = useState(first.items);
  const [page, setPage] = useState(first.page ?? 0);
  const [hasNext, setHasNext] = useState(Boolean(first.hasNext));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // New data from the server (router.refresh, a save or delete elsewhere, a page kept
  // alive by Activity and shown again): start over from it. Without this the rows
  // stay the old ones (useState keeps its first value), e.g. a deleted item.
  const [shown, setShown] = useState(first);
  if (shown !== first) {
    setShown(first);
    // Only another item was opened beside the list: same rows, so keep the "Load more" ones.
    const same = beside !== undefined && JSON.stringify(shown.items) === JSON.stringify(first.items);
    if (!same) {
      setItems(first.items);
      setPage(first.page ?? 0);
      setHasNext(Boolean(first.hasNext));
      setError(null);
    }
  }

  async function more() {
    setLoading(true);
    setError(null);
    try {
      const next = await api<ListPage>(`${apiPath}?${query}${query ? "&" : ""}page=${page + 1}`);
      const seen = new Set(items.map((i) => i.id));
      setItems([...items, ...next.items.filter((i) => !seen.has(i.id))]);
      setPage(next.page ?? page + 1);
      setHasNext(Boolean(next.hasNext));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }

  // The clicked row is marked at once, before the server answers.
  const [opening, startOpen] = useTransition();
  const [open, setOpen] = useOptimistic(beside?.open ?? null);
  const openBeside = (id: string) => (e: React.MouseEvent) => {
    if (!isDesktopNow() || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    // Not a page change: no page skeleton (NavPending listens on window).
    e.stopPropagation();
    if (id === open) return;
    const q = new URLSearchParams(window.location.search);
    q.set("open", id);
    startOpen(() => {
      setOpen(id);
      router.push(`${hrefBase}?${q}`, { scroll: false });
    });
  };

  const byDay = new Map<string, Row[]>();
  for (const tx of items) byDay.set(tx.date, [...(byDay.get(tx.date) ?? []), tx]);

  return (
    <div className="flex flex-col gap-4">
      {items.length === 0 ? (
        empty
      ) : (
        <>
          <div className="dk-table contents" aria-busy={opening || undefined}>
            <TableHead by={!wallet} />
            {[...byDay].map(([day, rows]) => (
              <section
                key={day}
                aria-label={dates.day(day)}
                className="dk-table-day rounded-(--sp-radius) bg-(--sp-panel) pt-2 pb-2"
              >
                <h2 className="dk-table-date px-[14px] pt-[8px] pb-[4px] text-[0.6875rem] leading-snug font-medium text-(--sp-text-faint)">
                  {dates.day(day)}
                </h2>
                {rows.map((tx) => {
                  const income = tx.type === "INCOME";
                  return (
                    <ListItem
                      key={tx.id}
                      href={`${hrefBase}/${encodeURIComponent(tx.id)}`}
                      icon={<TxLogo logoUrls={tx.logoUrls} icon={tx.category.icon} />}
                      title={tx.description || tx.category.name}
                      meta={tx.category.name}
                      columns={{
                        category: tx.category.name,
                        date: shortDay(tx.date, { dateFormat: dates.settings.dateFormat, today, weekday: true }),
                        by: wallet ? undefined : (tx.createdBy?.name ?? ""),
                      }}
                      current={open === tx.id}
                      onClick={beside ? openBeside(tx.id) : undefined}
                      amount={signedMoney(
                        tx.amount,
                        income ? "in" : "out",
                        wallet ? walletCurrencyOf(tx.currency) : undefined,
                      )}
                      tone={income ? "income" : "expense"}
                    />
                  );
                })}
              </section>
            ))}
          </div>
          {error && (
            <p role="alert" className="text-center text-[0.8125rem] leading-snug text-(--sp-danger)">
              {error}
            </p>
          )}
          {hasNext && (
            <SpButton variant="secondary" className="w-full" onClick={more} disabled={loading}>
              {loading ? "Loading…" : "Load more"}
            </SpButton>
          )}
        </>
      )}
    </div>
  );
}
