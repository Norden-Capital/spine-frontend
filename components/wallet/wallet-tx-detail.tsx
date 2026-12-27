import Link from "next/link";
import { notFound } from "next/navigation";
import { IconCopy, IconEdit, IconNoResults, IconRepeat, IconWarning } from "@/components/spine-ui";
import { formatDateTime, formatDay } from "@/lib/prefs";
import { getDateSettings } from "@/lib/prefs-server";
import { monthOf } from "@/lib/transactions-types";
import { getWalletTx } from "@/lib/wallet-server";
import { walletMoney } from "@/lib/wallet-types";
import { TxLogo } from "@/components/expenses/tx-logo";
import { WebsiteLink } from "@/components/transactions/website-link";
import { ProofGallery } from "@/components/transactions/proof-gallery";
import { DeleteWalletTx } from "@/components/wallet/delete-wallet-tx";
import { SpLinkButton } from "@/components/transactions/sp-link";
import { WalletRail } from "@/components/nav/wallet-rail";
import { cn } from "@/lib/utils";
import { EmptyState, InfoList, PageHeader, SpPanel, Timeline, TxHero } from "@/components/spine-ui";

/**
 * One wallet transaction: the page (/wallet/transactions/<id>), and on desktop also the panel beside the list
 * (/wallet/transactions?open=<id>). `beside` only changes the frame around the parts.
 */
export async function WalletTxDetail({ id, beside }: { id: string; beside?: boolean }) {
  const [res, dates] = await Promise.all([getWalletTx(id), getDateSettings()]);
  const missing = !res.ok && (res.status === 404 || res.status === 400);
  if (!res.ok && beside) {
    // The list beside it still works.
    return (
      <EmptyState
        framed
        tone={missing ? "accent" : "danger"}
        icon={missing ? <IconNoResults /> : <IconWarning />}
        title={missing ? "Transaction not found" : "Could not be loaded"}
        text={missing ? "It does not exist any more." : "Please try again later."}
      />
    );
  }
  if (missing) notFound();
  if (!res.ok) throw new Error(`Loading wallet transaction failed (${res.status})`);
  const tx = res.data;

  const month = monthOf(tx.date);
  const kind = tx.type === "INCOME" ? "Income" : "Expense";

  return (
    <div className={cn("flex flex-col gap-[16px]", beside ? "lg:gap-[10px]" : "dk-fit dk-fit-col")}>
      {beside ? null : <WalletRail path="/wallet/transactions" />}
      <PageHeader
        className={beside ? "lg:hidden" : undefined}
        back={{ href: `/wallet/transactions?month=${month}`, label: "Back to wallet transactions" }}
        deskBack={{ href: `/wallet/transactions?month=${month}`, label: "Back to wallet transactions" }}
        title={`Wallet ${kind.toLowerCase()}`}
        subtitle="Only you can see this"
      />

      {/* Desktop page: two columns down to the actions. A phone and the panel: one ("contents" = no box). */}
      <div className={cn("contents", !beside && "dk-rep-box dk-rep-left lg:block")}>
      <div className={cn("contents", !beside && "dk-rep-grid")}>
      <div className={cn("contents", !beside && "dk-rep-side lg:flex lg:flex-col lg:gap-[14px]")}>
      <TxHero
        tone="wallet"
        icon={<TxLogo logoUrls={tx.logoUrls} icon={tx.category.icon} />}
        tag="Personal wallet"
        title={tx.description || tx.category.name}
        meta={`${tx.category.name} · ${formatDay(tx.date, dates)}`}
        amount={walletMoney(tx.amount, tx.currency, tx.type === "INCOME" ? "+" : "-")}
        kind={kind}
      />

      {tx.goalId ? (
        // Goal money is made on the Goals page: change it there (delete still works here).
        <div className="flex flex-col gap-[8px]" data-testid="wallet-tx-goal">
          <p className="px-[4px] text-[0.8125rem] leading-snug text-(--sp-text-muted)">
            Goal money ·{" "}
            <Link
              href="/wallet/goals"
              className="font-medium text-(--sp-text) underline underline-offset-2 outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
            >
              change it on the Goals page
            </Link>
          </p>
          <div className="grid grid-cols-3 gap-[8px]">
            <DeleteWalletTx id={tx.id} month={month} goal={tx.type === "INCOME" ? "out" : "add"} />
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-[8px]">
          <SpLinkButton href={`/wallet/transactions/${encodeURIComponent(tx.id)}/edit`} icon={<IconEdit aria-hidden />}>
            Edit
          </SpLinkButton>
          <SpLinkButton
            href={`/wallet/transactions/new?copy=${encodeURIComponent(tx.id)}`}
            variant="secondary"
            icon={<IconCopy aria-hidden />}
          >
            Copy
          </SpLinkButton>
          <DeleteWalletTx id={tx.id} month={month} />
        </div>
      )}

      <InfoList
        title={beside ? "Details" : undefined}
        className={beside ? "max-lg:[&>h2]:hidden" : "dk-rep-fill"}
        rows={[
          { label: "Category", value: tx.category.name + (tx.category.archived ? " (archived)" : "") },
          ...(tx.website ? [{ label: "Website", value: <WebsiteLink domain={tx.website} /> }] : []),
          { label: "Added", value: formatDateTime(tx.createdAt, dates) },
          ...(tx.updatedAt ? [{ label: "Edited", value: formatDateTime(tx.updatedAt, dates) }] : []),
          ...(tx.recurringId
            ? [
                {
                  label: "Repeats",
                  value: (
                    <Link
                      href="/wallet/recurring"
                      className="inline-flex min-h-[44px] items-center gap-[6px] underline underline-offset-2 [&_svg]:size-[14px]"
                    >
                      <IconRepeat aria-hidden />
                      See recurring
                    </Link>
                  ),
                },
              ]
            : []),
        ]}
      />

      </div>
      <div className={cn("contents", !beside && "dk-rep-main")}>
      {tx.files.length > 0 && (
        <SpPanel title="Proof" description="Optional for wallet items.">
          <ProofGallery files={tx.files} />
        </SpPanel>
      )}

      <SpPanel title="History" className={beside ? undefined : "dk-rep-fill"}>
        <Timeline
          entries={[
            ...(tx.updatedAt ? [{ id: "edited", title: "Edited", meta: formatDateTime(tx.updatedAt, dates) }] : []),
            {
              id: "added",
              title: tx.recurringId ? "Added by a recurring item" : "Added",
              meta: formatDateTime(tx.createdAt, dates),
            },
          ].map((e, i) => ({ ...e, current: i === 0 }))}
        />
      </SpPanel>
      </div>
      </div>
      </div>
    </div>
  );
}
