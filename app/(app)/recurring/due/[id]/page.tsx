import type { Metadata } from "next";
import { IconError, IconNoResults, IconSuccess } from "@/components/spine-ui";
import { DueBadge, EmptyState, InfoList, PageHeader, SpBadge, SpMoney, TxHero } from "@/components/spine-ui";
import { requireUser } from "@/lib/auth";
import { formatDay, todayIn } from "@/lib/prefs";
import { dueState, repeatLabel } from "@/lib/repeat-schedule";
import { getDateSettings } from "@/lib/prefs-server";
import { getCompanyRecurring, getOccurrence } from "@/lib/recurring-server";
import { duePath } from "@/lib/recurring-types";
import { signedMoney } from "@/lib/transactions-types";
import { TxLogo } from "@/components/expenses/tx-logo";
import { DesktopOnly } from "@/components/desktop/desktop-only";
import { ViewSwitch } from "@/components/desktop/view-switch";
import { NextDates } from "@/components/recurring/next-dates";
import { RepeatHistory } from "@/components/recurring/repeat-history";
import { SkipOccurrence } from "@/components/recurring/skip-occurrence";
import { SpLinkButton } from "@/components/transactions/sp-link";
import { PLAIN_STATE_ICON } from "@/components/nav/state-icon";

export const metadata: Metadata = { title: "Reminder" };

// Blocks on the server on purpose (session data), so nothing flashes.
export const instant = false;

/**
 * One repeat-expense reminder (the alert opens it). DUE: everyone may add
 * the expense (the form opens prefilled); the person who added the repeat
 * expense (or the owner) may skip it (`canEdit`).
 * DONE / SKIPPED: a small state with a link.
 */
export default async function DueReminderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [, dates, res, all] = await Promise.all([
    requireUser(duePath(id)),
    getDateSettings(),
    getOccurrence(id),
    getCompanyRecurring(),
  ]);
  const back = { href: "/recurring", label: "Back to repeat expenses" };

  if (!res.ok) {
    const missing = res.status === 404;
    return (
      <div className="flex flex-col gap-[16px]">
        <PageHeader title="Reminder" back={back} deskBack={back} />
        <EmptyState
          className={PLAIN_STATE_ICON}
          tone={missing ? "accent" : "danger"}
          icon={missing ? <IconNoResults /> : <IconError />}
          title={missing ? "Reminder not found" : "Could not load"}
          text={
            missing
              ? "This reminder no longer exists. Its repeat expense may be deleted."
              : "Please try again later."
          }
          action={
            <SpLinkButton href="/recurring" size="lg">
              Repeat expenses
            </SpLinkButton>
          }
        />
      </div>
    );
  }

  const o = res.data;
  const income = o.type === "INCOME";
  const day = formatDay(o.dueDate, dates);
  const today = todayIn(dates.zone);
  // Its repeat expense (desktop); it may be in the trash.
  const repeat = all.ok ? all.data.find((x) => x.id === o.recurringId) : undefined;
  const due = dueState(o.dueDate, today, { dateFormat: dates.dateFormat });
  const badge =
    o.status === "DONE" ? (
      <SpBadge tone="success">Done</SpBadge>
    ) : o.status === "SKIPPED" ? (
      <SpBadge>Skipped</SpBadge>
    ) : due ? (
      <DueBadge state={due.state} label={due.label} />
    ) : (
      <SpBadge tone="warning">Due</SpBadge>
    );

  return (
    <div className="dk-fit dk-fit-col flex flex-col gap-[16px]" data-testid="due-page" data-status={o.status}>
      <PageHeader title="Reminder" subtitle="Repeat expense" back={back} deskBack={back} />
      {/* Beside the search: the next dates as rows or as cards. */}
      <div className="dk-cat-add hidden lg:block">
        <ViewSwitch list="dates" />
      </div>

      {/* Desktop: this date on the left, its repeat expense on the right. A phone: one column ("contents" = no box). */}
      <div className="dk-rep-box dk-rep-left contents lg:block">
      <div className="dk-rep-grid contents">
      <div className="dk-rep-side contents lg:flex lg:flex-col lg:gap-[14px]">
      <div className="hidden lg:block">
        <TxHero
          icon={<TxLogo logoUrls={o.logoUrls} icon={o.category.icon} />}
          tag={o.status === "DONE" ? "Done" : o.status === "SKIPPED" ? "Skipped" : (due?.label ?? "Company")}
          title={o.description || o.category.name}
          meta={`${o.category.name} · ${day}`}
          amount={signedMoney(o.amount, income ? "in" : "out")}
          kind={income ? "Income" : "Expense"}
        />
      </div>
      <section className="lg:hidden flex flex-col items-center gap-[10px] rounded-(--sp-radius) bg-(--sp-panel) px-[16px] py-[22px] text-center">
        <span className="flex size-[48px] items-center justify-center rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[20px] [&_svg]:stroke-[1.6]">
          <TxLogo logoUrls={o.logoUrls} icon={o.category.icon} />
        </span>
        <p className="max-w-full truncate text-[0.875rem] leading-normal font-medium text-(--sp-text)">
          {o.description || o.category.name}
        </p>
        <p className="text-[1.75rem] leading-snug font-semibold">
          <SpMoney direction={income ? "in" : "out"}>{signedMoney(o.amount, income ? "in" : "out")}</SpMoney>
        </p>
        {badge}
      </section>

      <InfoList
        className="dk-rep-shrink"
        rows={[
          { label: "Due date", value: day },
          { label: "Category", value: o.category.name },
          { label: "Type", value: income ? "Income" : "Expense" },
          ...(o.website ? [{ label: "Website", value: o.website }] : []),
        ]}
      />

      {o.status === "DUE" ? (
        <div className="flex flex-col gap-[8px]">
          <SpLinkButton
            href={`/transactions/new?occurrence=${encodeURIComponent(o.id)}`}
            size="lg"
            className="w-full"
            data-testid="due-add-expense"
          >
            {income ? "Add the income" : "Add the expense"}
          </SpLinkButton>
          {o.canEdit && <SkipOccurrence id={o.id} dueDate={o.dueDate} size="lg" className="w-full" />}
          <p className="px-[4px] text-center text-[0.6875rem] leading-snug text-(--sp-text-muted)">
            The form opens filled in. You add the proof there.
          </p>
        </div>
      ) : (
        <EmptyState
          framed
          icon={o.status === "DONE" ? <IconSuccess /> : <IconNoResults />}
          title={o.status === "DONE" ? "Already done" : "Skipped"}
          text={o.status === "DONE" ? "It is saved as an expense." : "Nothing was added for this date."}
          action={
            o.status === "DONE" && o.transactionId ? (
              <SpLinkButton href={`/transactions/${encodeURIComponent(o.transactionId)}`} data-testid="due-open-transaction">
                Open the expense
              </SpLinkButton>
            ) : (
              <SpLinkButton href="/recurring" variant="secondary">
                Repeat expenses
              </SpLinkButton>
            )
          }
        />
      )}
      </div>
      <div className="dk-table dk-rep-table hidden px-[18px] lg:block">
        {repeat?.upcoming?.length ? (
          <section aria-label="Next dates" className="pt-[18px]">
            <h2 className="mb-[12px] flex items-baseline gap-[8px] text-[0.9375rem] leading-snug font-medium text-(--sp-text)">
              Next dates
              <span className="text-[0.75rem] font-normal text-(--sp-text-muted)">{repeatLabel(repeat.unit, repeat.every)}</span>
            </h2>
            <NextDates dates={repeat.upcoming} today={today} settings={dates} />
          </section>
        ) : null}
        <div className="pt-[20px] pb-[18px]">
          <DesktopOnly>
            <RepeatHistory id={o.recurringId} />
          </DesktopOnly>
        </div>
      </div>
      </div>
      </div>
    </div>
  );
}
