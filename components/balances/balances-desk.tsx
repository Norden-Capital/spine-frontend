"use client";

import Link from "next/link";
import { SpButton, SpMoney, TxHero } from "@/components/spine-ui";
import { useDesk } from "@/components/desktop/desk-data";
import { TONE } from "@/components/desktop/desk-parts";
import type { DateFormat } from "@/lib/prefs";
import { balancePath, barValue, heroStatus, statusText, type Balance, type BalanceList, type BalanceUrgency } from "@/lib/balances-types";
import { shortDay } from "@/lib/repeat-schedule";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { cutName } from "./balance-activity";
import { BalanceLogo, BalancesIcon } from "./balance-parts";

/** Purple = recharge now, yellow = soon, gray = fine. */
const CARD_TONE: Record<BalanceUrgency, string> = { RED: TONE.out, AMBER: TONE.in, GREEN: "bg-(--sp-soft) text-(--sp-text)" };

/**
 * Desktop only: company balances. Left: a row or a card (ViewSwitch) for each, the ones to
 * recharge first, with Recharge on it; a click opens the balance. Right: what they cost and the next cuts.
 */
export function BalancesDesk({ list, today, dateFormat }: { list: BalanceList; today: string; dateFormat: DateFormat }) {
  const cards = useDesk().hasCards("balances");
  const left = list.items.reduce((sum, b) => sum + Number(b.guess), 0);
  const needs = list.summary.needRecharge;
  const cuts = list.items
    .flatMap((b) => b.cuts.map((c, i) => ({ b, c, name: b.cuts.length > 1 ? cutName(c, i) : null })))
    .sort((x, y) => x.c.nextCut.localeCompare(y.c.nextCut));
  return (
    <div className="dk-rep-box hidden lg:block" data-testid="balances-desk">
      <div className="dk-rep-grid">
        <div className="dk-table dk-rep-table">
          <h2 className="flex items-center gap-[8px] px-[10px] pt-[18px] pb-[12px] text-[1.0625rem] leading-snug font-medium text-(--sp-text)">
            Accounts you top up
            <span className="text-[0.75rem] font-normal text-(--sp-text-muted)">{list.items.length} · most urgent first</span>
          </h2>
          {cards ? null : (
            <div aria-hidden className="dk-bal-row dk-user-head">
              <span />
              <span>Name</span>
              <span>Left</span>
              <span className="dk-bal-date">Runs out</span>
              <span className="dk-bal-next">Next cut</span>
              <span />
            </div>
          )}
          <ul className={cards ? "dk-bal-cards pb-[8px]" : undefined}>
            {list.items.map((b) =>
              cards ? (
                <Card key={b.id} b={b} tone={CARD_TONE[b.urgency]} today={today} dateFormat={dateFormat} />
              ) : (
                <Line key={b.id} b={b} today={today} dateFormat={dateFormat} />
              ),
            )}
          </ul>
        </div>

        <div className="dk-rep-side flex flex-col gap-[14px]">
          <TxHero
            icon={<BalancesIcon />}
            tag="Company"
            title="Your balances use about"
            meta={`${formatMoney(left)} left in all · ${needs ? `${needs} to recharge` : "none to recharge"}`}
            amount={formatMoney(list.summary.perMonth)}
            kind="a month"
          />
          <section className="dk-rep-fill dk-rep-scroll flex flex-col rounded-[24px] bg-(--sp-panel) p-[14px]">
            <h2 className="text-[0.9375rem] leading-snug font-medium text-(--sp-text)">Next cuts</h2>
            <p className="mb-[10px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
              Taken from your balances. Already paid, so no new expense.
            </p>
            <ul className="flex flex-col gap-[4px]" data-scroll="">
              {cuts.map(({ b, c, name }) => (
                <li key={c.id}>
                  <Link
                    href={balancePath(b.id)}
                    className="flex items-center gap-[10px] rounded-[14px] bg-(--sp-soft) px-[10px] py-[8px] text-(--sp-text) outline-none hover:brightness-97 focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
                  >
                    <BalanceLogo b={b} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[0.75rem] leading-snug font-medium">{name ? `${b.name} · ${name}` : b.name}</span>
                      <span className="block text-[0.6875rem] leading-snug text-(--sp-text-muted)">
                        {shortDay(c.nextCut, { dateFormat, today, weekday: true })}
                      </span>
                    </span>
                    <SpMoney direction="out" className="text-[0.75rem] font-semibold">−{formatMoney(c.amount)}</SpMoney>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

function Line({ b, today, dateFormat }: { b: Balance; today: string; dateFormat: DateFormat }) {
  const { recharge } = useDesk();
  const status = statusText(b, today);
  return (
    <li data-testid="balance-line" className="dk-bal-row relative rounded-[18px] transition-colors hover:bg-(--sp-soft)">
      <BalanceLogo b={b} size={38} />
      <span className="min-w-0">
        {/* The whole row opens it; Recharge lies above this. */}
        <Link
          href={balancePath(b.id)}
          className="block truncate rounded-[6px] text-[0.875rem] leading-snug font-medium text-(--sp-text) outline-none after:absolute after:inset-0 after:rounded-[18px] after:content-[''] focus-visible:after:ring-3 focus-visible:after:ring-(--sp-ring) focus-visible:after:ring-inset"
        >
          {b.name}
        </Link>
        <span className="block truncate text-[0.75rem] leading-snug">{b.category.name}</span>
      </span>
      <span className="min-w-0">
        <span className="block text-[0.875rem] leading-snug font-semibold text-(--sp-text) tabular-nums">{formatMoney(b.guess)}</span>
        <span className="block truncate text-[0.75rem] leading-snug tabular-nums">of {formatMoney(b.startAmount)}</span>
      </span>
      <span className="dk-bal-date min-w-0">
        <span className="block truncate text-[0.8125rem] leading-snug text-(--sp-text)">
          {b.emptyDate ? shortDay(b.emptyDate, { dateFormat, today, weekday: true }) : "Not soon"}
        </span>
        {status ? (
          <span className={cn("mt-[2px] inline-block max-w-full truncate rounded-full px-[8px] py-[1px] align-top text-[0.6875rem] leading-snug font-medium", CARD_TONE[b.urgency])}>
            {status.label}
          </span>
        ) : null}
      </span>
      <span className="dk-bal-next min-w-0">
        <span className="block truncate text-[0.8125rem] leading-snug text-(--sp-text) tabular-nums">−{formatMoney(b.nextCutAmount)}</span>
        <span className="block truncate text-[0.75rem] leading-snug">{shortDay(b.nextCut, { dateFormat, today, weekday: true })}</span>
      </span>
      <span className="relative flex justify-end">
        {b.canEdit ? (
          <SpButton
            variant={b.urgency === "GREEN" ? "secondary" : "primary"}
            className="h-[34px] px-[14px] text-[0.75rem]"
            onClick={() => recharge(b)}
            aria-label={`Recharge ${b.name}`}
          >
            Recharge
          </SpButton>
        ) : null}
      </span>
    </li>
  );
}

function Card({ b, tone, today, dateFormat }: { b: Balance; tone: string; today: string; dateFormat: DateFormat }) {
  const { recharge } = useDesk();
  const guess = formatMoney(b.guess);
  const status = statusText(b, today);
  const value = Math.round(barValue(b) * 100);
  const facts: [string, string][] = [
    [b.empty ? "Empty since" : "Runs out", b.emptyDate ? shortDay(b.emptyDate, { dateFormat, today, weekday: true }) : "Not soon"],
    ["Next cut", `−${formatMoney(b.nextCutAmount)} · ${shortDay(b.nextCut, { dateFormat, today })}`],
  ];
  return (
    <li
      data-testid="balance-card"
      className={cn("relative flex flex-col rounded-[22px] p-[14px] transition-[filter] hover:brightness-98", tone)}
    >
      <div className="flex items-center gap-[10px]">
        <BalanceLogo b={b} size={40} />
        <div className="min-w-0 flex-1">
          {/* The whole card opens it; Recharge lies above this. */}
          <Link
            href={balancePath(b.id)}
            className="block truncate rounded-[6px] text-[0.875rem] leading-snug font-medium outline-none after:absolute after:inset-0 after:rounded-[22px] after:content-[''] focus-visible:after:ring-3 focus-visible:after:ring-(--sp-ring)"
          >
            {b.name}
          </Link>
          <p className="truncate text-[0.75rem] leading-snug opacity-70">{b.category.name}</p>
        </div>
      </div>
      <p className="mt-[14px] text-[1.625rem] leading-tight font-semibold tabular-nums">{guess}</p>
      <p className="text-[0.75rem] leading-snug opacity-70">
        left of {formatMoney(b.startAmount)}
        {status ? ` · ${status.label}` : ` · ${heroStatus(b, today).toLowerCase()}`}
      </p>
      <span
        role="progressbar"
        aria-label={`${b.name}: ${guess} of ${formatMoney(b.startAmount)} left`}
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
        className="mt-[10px] block h-[10px] overflow-hidden rounded-full bg-[color-mix(in_srgb,currentColor_12%,transparent)]"
      >
        <span
          className={cn("block h-full rounded-full", b.urgency === "GREEN" ? "bg-current" : b.urgency === "RED" ? "bg-(--sp-over)" : "bg-(--sp-warning)")}
          style={{ width: `${value > 0 ? Math.max(value, 4) : 0}%` }}
        />
      </span>
      <dl className="mt-[12px] mb-[14px] grid grid-cols-2 gap-[8px]">
        {facts.map(([name, text]) => (
          <div key={name} className="min-w-0">
            <dt className="text-[0.6875rem] leading-snug opacity-70">{name}</dt>
            <dd className="truncate text-[0.75rem] leading-snug font-medium tabular-nums">{text}</dd>
          </div>
        ))}
      </dl>
      {b.canEdit ? (
        <SpButton
          variant={b.urgency === "GREEN" ? "secondary" : "primary"}
          className="relative mt-auto h-[38px] w-full text-[0.8125rem]"
          onClick={() => recharge(b)}
          aria-label={`Recharge ${b.name}`}
        >
          Recharge
        </SpButton>
      ) : null}
    </li>
  );
}
