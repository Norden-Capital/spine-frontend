import type { Metadata } from "next";
import {
  EmptyState,
  IconCalendar,
  IconClock,
  IconEdit,
  IconError,
  IconNoResults,
  IconReceipt,
  InfoList,
  PageHeader,
  SpPanel,
  StatTiles,
} from "@/components/spine-ui";
import { requireUser } from "@/lib/auth";
import { todayIn } from "@/lib/prefs";
import { getDateSettings } from "@/lib/prefs-server";
import { getActiveCategories } from "@/lib/catalog-server";
import { getBalance } from "@/lib/balances-server";
import {
  aboutDay,
  balancePath,
  barValue,
  frequencyLabel,
  frequencyShort,
  heroStatus,
  inWords,
  remindWords,
} from "@/lib/balances-types";
import { shortDay } from "@/lib/repeat-schedule";
import { formatMoney } from "@/lib/transactions-types";
import { BalanceBar, BalanceLogo, categoryPath } from "@/components/balances/balance-parts";
import { FixButton, RechargeButton } from "@/components/balances/balance-actions";
import { ActivityFilter } from "@/components/balances/activity-filter";
import { BalanceActivity, cutName } from "@/components/balances/balance-activity";
import { SpIconLink, SpLinkButton } from "@/components/transactions/sp-link";
import { PLAIN_STATE_ICON } from "@/components/nav/state-icon";

export const metadata: Metadata = { title: "Balance" };

// Blocks on the server on purpose (session data), so nothing flashes.
export const instant = false;

/**
 * One balance: hero (guess, bar, empty date, Recharge), tiles, Fix, activity, cuts, details.
 * Everyone in the company changes it. In the trash (the owner only sees it): read only.
 */
export default async function BalancePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [, dates, res, categories] = await Promise.all([
    requireUser(balancePath(id)),
    getDateSettings(),
    getBalance(id),
    getActiveCategories(),
  ]);
  const today = todayIn(dates.zone);
  const back = { href: "/balances", label: "Back to Balances" };

  if (!res.ok) {
    const missing = res.status === 404;
    return (
      <div className="flex flex-col gap-[16px]">
        <PageHeader title="Balance" back={back} deskBack={back} />
        <EmptyState
          className={PLAIN_STATE_ICON}
          tone={missing ? "accent" : "danger"}
          icon={missing ? <IconNoResults /> : <IconError />}
          title={missing ? "Balance not found" : "Could not load"}
          text={missing ? "This balance no longer exists. It may be in the trash." : "Please try again later."}
          action={
            <SpLinkButton href="/balances" size="lg">
              Balances
            </SpLinkButton>
          }
        />
      </div>
    );
  }

  const b = res.data.balance;
  // Everyone may change it (the backend says so); not while it is in the trash.
  const trashed = !!b.deletedAt;
  const canEdit = b.canEdit !== false && !trashed;
  const fmt = { today, dateFormat: dates.dateFormat };
  const guess = formatMoney(b.guess);
  const category = categoryPath(b.category, categories);
  const days = b.daysLeft;
  const runsOut =
    !b.emptyDate || days === null
      ? "Lasts a long time"
      : days < 0
        ? `Since ${aboutDay(b.emptyDate, fmt)}`
        : days === 0
          ? "Today"
          : `${aboutDay(b.emptyDate, fmt)} · in ${inWords(days)}`;
  // 1 cut: the page stays as before (3 tiles, "How often" in Details). 2+: 2 tiles and "The cuts".
  const many = b.cuts.length > 1;
  const only = b.cuts[0];
  const nextDay = shortDay(b.nextCut, { ...fmt, weekday: true });

  return (
    <div className="dk-fit dk-fit-col flex flex-col gap-[16px]" data-testid="balance-page" data-urgency={b.urgency}>
      <PageHeader
        back={back}
        deskBack={back}
        title={b.name}
        subtitle={[b.website, category].filter(Boolean).join(" · ")}
        action={
          canEdit ? (
            <SpIconLink href={`${balancePath(b.id)}/edit`} label="Edit balance" icon={<IconEdit aria-hidden />} />
          ) : undefined
        }
      />

      {/* Desktop: the balance on the left, what happened on the right. A phone: one column ("contents" = no box). */}
      <div className="dk-rep-box dk-rep-left contents lg:block">
      <div className="dk-rep-grid contents">
        <div className="dk-rep-side contents lg:flex lg:flex-col lg:gap-[14px]">
          {/* Purple hero: white text only (no pills, no other colours). */}
          <section
            className="max-lg:order-1 rounded-(--sp-radius) bg-(--sp-card-front) px-[17px] pt-[16px] pb-[17px] text-(--sp-card-front-text)"
            data-testid="balance-hero"
          >
            <div className="flex items-center justify-between gap-3">
              <BalanceLogo b={b} size={44} onCard />
              <span className="text-[0.75rem] leading-snug font-medium">
                {trashed ? "In the trash" : heroStatus(b, today)}
              </span>
            </div>
            <p className="mt-[16px] text-[0.75rem] leading-snug">Guessed balance today</p>
            <p
              className="mt-[2px] text-[34px] leading-[1.3] font-semibold tracking-tight tabular-nums"
              data-testid="balance-guess"
            >
              {guess}
            </p>
            <p className="text-[0.6875rem] leading-snug">
              of {formatMoney(b.startAmount)} after the last recharge or fix ·{" "}
              {shortDay(b.startDate, { ...fmt, weekday: true })}
            </p>
            <div className="mt-[12px]">
              <BalanceBar
                value={barValue(b)}
                tone="bg-white"
                onCard
                label={`${guess} of ${formatMoney(b.startAmount)} left`}
              />
            </div>
            <div className="mt-[14px] flex items-end justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[0.6875rem] leading-snug">Runs out</p>
                <p className="text-[0.9375rem] leading-snug font-medium">{runsOut}</p>
              </div>
              {canEdit ? <RechargeButton b={b} today={today} categoryText={category} /> : null}
            </div>
          </section>

          {canEdit ? (
            <div className="max-lg:order-3">
              <FixButton b={b} today={today} />
            </div>
          ) : null}
          <InfoList
            title="Details"
            className="dk-rep-shrink max-lg:order-6"
            rows={[
              ...(!many && only ? [{ label: "How often", value: frequencyLabel(only.unit, only.every) }] : []),
              {
                label: "Low limit",
                value: b.lowLimit
                  ? `${formatMoney(b.lowLimit)}${b.lowFrom ? ` · ${b.lowFrom <= today ? "since" : "from"} ${aboutDay(b.lowFrom, fmt)}` : ""}`
                  : "None",
              },
              {
                label: "Reminders",
                value: b.remindDays?.length ? `${remindWords(b.remindDays)} before empty` : "Off",
              },
              {
                label: "Alerts",
                value: [b.lowLimit ? `Below ${formatMoney(b.lowLimit)}` : null, "at $0"].filter(Boolean).join(" · "),
              },
              { label: "Category", value: category },
              ...(b.note ? [{ label: "Note", value: b.note }] : []),
            ]}
          />
        </div>
        <div className="dk-rep-main contents">
          <StatTiles
            className="dk-bal-tiles max-lg:order-2"
            items={
              many || !only
                ? [
                    {
                      icon: <IconCalendar />,
                      tone: "violet",
                      value: formatMoney(b.perMonth),
                      label: `A month · ${b.cuts.length} cuts`,
                    },
                    {
                      icon: <IconClock />,
                      tone: "ink",
                      value: formatMoney(b.nextCutAmount),
                      label: `Next cut · ${nextDay}`,
                    },
                  ]
                : [
                    { icon: <IconCalendar />, tone: "violet", value: formatMoney(b.perMonth), label: "A month" },
                    {
                      icon: <IconReceipt />,
                      tone: "sun",
                      value: formatMoney(only.amount),
                      label: `Each cut · ${frequencyShort(only.unit, only.every)}`,
                    },
                    {
                      icon: <IconClock />,
                      tone: "ink",
                      value: shortDay(b.nextCut, { dateFormat: dates.dateFormat }),
                      label: `Next cut · ${nextDay.split(" ")[0]}`,
                    },
                  ]
            }
          />
          <div className="dk-bal-main contents">
            <ActivityFilter>
              <BalanceActivity b={b} history={res.data.history} fmt={fmt} showNext={!trashed} />
            </ActivityFilter>
            {many && (
              <SpPanel
                className="dk-bal-cuts max-lg:order-5"
                title="The cuts"
                aside={<span className="text-[0.625rem] text-(--sp-text-faint)">Soonest first</span>}
              >
                <ul className="dk-cuts space-y-[14px]" data-testid="balance-cuts">
                  {b.cuts.map((c, i) => (
                    <li key={c.id} className="flex items-start gap-[12px]">
                      <span className="flex size-[33px] shrink-0 items-center justify-center rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[15px]">
                        <IconReceipt aria-hidden />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[0.8125rem] leading-snug font-medium text-(--sp-text)">
                          {cutName(c, i)}
                        </p>
                        <p className="mt-[2px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
                          {frequencyLabel(c.unit, c.every)} · next {shortDay(c.nextCut, { ...fmt, weekday: true })}
                        </p>
                      </div>
                      <p className="shrink-0 text-[0.8125rem] leading-snug font-semibold text-(--sp-text) tabular-nums">
                        −{formatMoney(c.amount)}
                      </p>
                    </li>
                  ))}
                </ul>
                <div className="mt-[14px] flex items-center justify-between border-t border-(--sp-divider) pt-[12px] text-[0.8125rem] leading-snug">
                  <span className="text-(--sp-text-muted)">Total a month</span>
                  <span className="font-semibold text-(--sp-text) tabular-nums">{formatMoney(b.perMonth)}</span>
                </div>
              </SpPanel>
            )}
          </div>

        </div>
      </div>
      </div>

      {trashed && (
        <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted) max-lg:order-7" data-testid="balance-in-trash">
          In the trash{b.deletedBy?.name ? ` · deleted by ${b.deletedBy.name}` : ""}. Restore it from Admin › Trash ›
          Balances.
        </p>
      )}
    </div>
  );
}
