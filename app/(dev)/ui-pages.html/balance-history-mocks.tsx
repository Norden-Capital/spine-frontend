"use client";

// Balances: (1) history as list rows ("Activity"), (2) reminders 7 · 3 · 1 days before empty.
// DESIGN MOCKS ONLY (dev). Fake data, "today" = Wed 9 Dec 2026. Contabo, $33.04, 3 cuts.

import { useState, type ReactNode } from "react";
import { BatteryEmpty, EmptyWalletTime } from "iconsax-react";
import {
  AlertRow,
  FilterChip,
  IconButton,
  IconCalendar,
  IconClock,
  IconEdit,
  IconOffice,
  IconReceipt,
  IconWarning,
  InfoList,
  PageHeader,
  SectionCard,
  SpButton,
  SpField,
  SpInput,
  SpMoney,
  SpPanel,
  StatTiles,
} from "@/components/spine-ui";
import { BalanceBar } from "@/components/balances/balance-parts";
import { TxLogo } from "@/components/expenses/tx-logo";
import { cn } from "@/lib/utils";

const MONEY_ICON = <span className="text-[1rem] font-medium text-(--sp-text-muted)">$</span>;
const LOGO = ["https://contabo.com/apple-touch-icon.png", "https://contabo.com/favicon.ico"];
const bulk = (Icon: typeof BatteryEmpty, cls = "size-[15px]") => <Icon variant="Bulk" color="currentColor" className={cls} />;

/* ---------- 1. history rows ---------- */

type Kind = "next" | "cut" | "recharge" | "created" | "fix";
type Item = { kind: Kind; title: string; meta: string; amount: string; proof?: boolean };

/** Same grid as the kit ListItem (33 circle, title 12/500, meta 10 gray, amount 13/600). */
function HistoryRow({ it }: { it: Item }) {
  const guessed = it.kind === "cut" || it.kind === "next";
  const icon =
    it.kind === "recharge" || it.kind === "created" ? (
      <span className="flex size-[33px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[15px]">
        <TxLogo logoUrls={LOGO} icon="server" />
      </span>
    ) : (
      <span
        className={cn(
          "flex size-[33px] shrink-0 items-center justify-center rounded-full text-(--sp-text-muted) [&_svg]:size-[15px]",
          // Guessed = dashed ring, no fill: "not a real money move".
          guessed ? "border-[1.5px] border-dashed border-(--sp-text-faint)" : "bg-(--sp-soft) text-(--sp-text)"
        )}
      >
        {it.kind === "fix" ? <IconEdit aria-hidden /> : it.kind === "next" ? <IconCalendar aria-hidden /> : <IconClock aria-hidden />}
      </span>
    );
  const amount = it.kind === "fix" || guessed ? (
    <span className={cn("tabular-nums", guessed ? "text-(--sp-text-muted)" : "text-(--sp-text)")}>{it.amount}</span>
  ) : (
    <SpMoney direction="in">{it.amount}</SpMoney>
  );
  const linked = it.kind === "recharge" || it.kind === "created";
  return (
    <a
      href={linked ? "#expense" : undefined}
      className={cn("flex min-h-[48px] items-start rounded-2xl pr-[12px] pb-[7.5px] pl-[14px] leading-[1.5]", linked && "active:bg-(--sp-soft)", it.kind === "next" && "opacity-80")}
    >
      <span className="mt-[7.5px]">{icon}</span>
      <span className="mt-[10.5px] ml-[10.8px] min-w-0 flex-1">
        <span className="-my-[0.25em] block truncate text-[12px] font-medium text-(--sp-text)">{it.title}</span>
        <span className="mt-[calc(3.9px-0.075em)] block text-[10px] text-(--sp-text-faint)">{it.meta}</span>
        {it.proof ? (
          <span className="mt-[3px] flex items-center gap-[4px] text-[10px] font-medium text-(--sp-card-front) [&_svg]:size-[12px]">
            <IconReceipt aria-hidden />
            Expense with proof
          </span>
        ) : null}
      </span>
      <span className="mt-[9px] ml-3 shrink-0 text-[13px] font-semibold">{amount}</span>
    </a>
  );
}

const FULL: Item[] = [
  { kind: "next", title: "Next · Cloud VPS 4 MP + Location", meta: "Sun 13 Dec · in 4 days · guessed", amount: "−$10.90" },
  { kind: "fix", title: "Fixed to $33.04", meta: "Mon 7 Dec · Sam Tremblay · Spine guessed $34.90", amount: "−$1.86" },
  { kind: "cut", title: "Cut · Cloud VPS 4 + Location", meta: "Sat 5 Dec · guessed", amount: "−$8.50" },
  { kind: "cut", title: "Cut · Cloud VPS 4", meta: "Thu 3 Dec · guessed", amount: "−$6.60" },
  { kind: "recharge", title: "Recharge", meta: "Wed 2 Dec · Sam Tremblay", amount: "+$30.00", proof: true },
  { kind: "created", title: "Added · first top-up", meta: "Tue 1 Dec · Sam Tremblay", amount: "+$20.00", proof: true },
];

const JUST_ADDED: Item[] = [
  { kind: "next", title: "Next · Cloud VPS 4 MP + Location", meta: "Sun 13 Dec · in 4 days · guessed", amount: "−$10.90" },
  { kind: "created", title: "Added · first top-up", meta: "Wed 9 Dec · Sam Tremblay", amount: "+$33.04", proof: true },
];

function Activity({ items }: { items: Item[] }) {
  return (
    <SectionCard title="Activity">
      <div className="pb-[4px]">
        {items.map((it, i) => (
          <HistoryRow key={i} it={it} />
        ))}
      </div>
      <p className="px-[14px] pt-[2px] pb-[12px] text-[10px] leading-snug text-(--sp-text-faint)">
        Newest first. Cuts are guessed from the plan; recharges and fixes are real. Tap a recharge to see its expense and proof.
      </p>
    </SectionCard>
  );
}

function Hero({ start }: { start: string }) {
  return (
    <section className="rounded-(--sp-radius) bg-(--sp-card-front) px-[17px] pt-[16px] pb-[17px] text-(--sp-card-front-text)">
      <div className="flex items-center justify-between gap-3">
        <span className="flex size-[44px] items-center justify-center overflow-hidden rounded-full bg-white/15 [&_svg]:size-[45%]">
          <TxLogo logoUrls={LOGO} icon="server" />
        </span>
        <span className="text-[0.75rem] leading-snug font-medium">Runs out in 5 weeks</span>
      </div>
      <p className="mt-[16px] text-[0.75rem] leading-snug">Guessed balance today</p>
      <p className="mt-[2px] text-[34px] leading-[1.3] font-semibold tracking-tight tabular-nums">$33.04</p>
      <p className="text-[0.6875rem] leading-snug">{start}</p>
      <div className="mt-[12px]">
        <BalanceBar value={1} tone="bg-white" onCard label="$33.04 left" />
      </div>
      <div className="mt-[14px] flex items-end justify-between gap-3">
        <div>
          <p className="text-[0.6875rem] leading-snug">Runs out</p>
          <p className="text-[0.9375rem] leading-snug font-medium">~Wed 13 Jan · in 5 weeks</p>
        </div>
        <span className="sp-glass-pill inline-flex h-[44px] items-center rounded-full px-[18px] text-[0.875rem] font-medium">Recharge</span>
      </div>
    </section>
  );
}

function Detail() {
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader back={{ href: "#", label: "Back" }} title="Contabo" subtitle="contabo.com · Tech › Server" action={<IconButton label="Edit" icon={<IconEdit aria-hidden />} />} />
      <Hero start="of $33.04 after the last recharge or fix · Mon 7 Dec" />
      <StatTiles
        items={[
          { icon: <IconCalendar />, tone: "violet", value: "$26.00", label: "A month · 3 cuts" },
          { icon: <IconClock />, tone: "ink", value: "$10.90", label: "Next cut · Sun 13 Dec" },
        ]}
      />
      <SpButton variant="secondary" className="w-full">
        Fix the real balance
      </SpButton>
      {/* MOVED UP: right under the actions, before the cuts. Was "History" at the very bottom. */}
      <Activity items={FULL} />
      <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">“The cuts” panel stays the same (below Activity).</p>
      <InfoList
        title="Details"
        rows={[
          { label: "Low limit", value: "$10.90 · from ~Tue 5 Jan" },
          { label: "Reminders", value: "7, 3 and 1 day before empty" },
          { label: "Alerts", value: "Below $10.90 · at $0" },
          { label: "Category", value: "Tech › Server" },
        ]}
      />
    </div>
  );
}

function JustAdded() {
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader back={{ href: "#", label: "Back" }} title="Contabo" subtitle="contabo.com · Tech › Server" action={<IconButton label="Edit" icon={<IconEdit aria-hidden />} />} />
      <Hero start="of $33.04 after the last recharge or fix · Wed 9 Dec" />
      <SpButton variant="secondary" className="w-full">
        Fix the real balance
      </SpButton>
      <Activity items={JUST_ADDED} />
      <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
        Just added: the first top-up and the next cut, so the list is never empty. Tiles, cuts and details stay the same.
      </p>
    </div>
  );
}

/* ---------- 2. reminders: the form ---------- */

const DAY_CHIPS = [14, 7, 3, 1];

function RemindersForm({ other }: { other?: boolean }) {
  const [days, setDays] = useState<number[]>(other ? [14, 7, 5, 1] : [7, 3, 1]);
  const toggle = (d: number) => setDays((ds) => (ds.includes(d) ? ds.filter((x) => x !== d) : [...ds, d].sort((a, b) => b - a)));
  const chips = [...new Set([...DAY_CHIPS, ...days])].sort((a, b) => b - a);
  const list = [...days].sort((a, b) => b - a);
  const words = list.length === 0 ? "" : list.length === 1 ? `${list[0]}` : `${list.slice(0, -1).join(", ")} and ${list[list.length - 1]}`;
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader back={{ href: "#", label: "Back" }} title="Edit balance" subtitle="Contabo" />
      <p className="px-[4px] text-[0.75rem] leading-snug text-(--sp-text-muted)">“The account” and “The cuts” stay the same.</p>
      <SpPanel title="Alerts">
        <div className="space-y-[16px]">
          <SpField label="Low limit" optional htmlFor="r-limit">
            <SpInput id="r-limit" icon={MONEY_ICON} defaultValue="10.90" inputMode="decimal" className="tabular-nums" />
            <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
              At least the biggest cut ($10.90). If the balance goes under one cut, the next payment can fail, so you get the alert in time.
            </p>
          </SpField>

          {/* NEW: replaces "Warn me before it runs out: [7] days before". */}
          <div className="space-y-[8px]" role="group" aria-labelledby="r-days">
            <p id="r-days" className="px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)">
              Remind before it runs out
            </p>
            <div className="flex flex-wrap gap-[8px]">
              {chips.map((d) => (
                <FilterChip
                  key={d}
                  type="button"
                  surface="panel"
                  label={d === 1 ? "1 day" : `${d} days`}
                  active={days.includes(d)}
                  onClick={() => toggle(d)}
                />
              ))}
              <FilterChip type="button" surface="panel" label="Other…" active={!!other} />
            </div>
            {other ? (
              <div className="flex items-center gap-[10px] rounded-[16px] bg-(--sp-soft) p-[10px]">
                <SpInput aria-label="Days before" defaultValue="5" inputMode="numeric" className="w-[84px] shrink-0 bg-(--sp-panel) px-[14px] text-center tabular-nums" />
                <span className="flex-1 text-[0.8125rem] text-(--sp-text-muted)">days before</span>
                <SpButton size="md">Add</SpButton>
              </div>
            ) : null}
            <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
              Tap to turn a day on or off. Up to 5 days, from 1 to 60.
            </p>
          </div>

          <p className="rounded-[16px] bg-(--sp-soft) px-[14px] py-[12px] text-[0.75rem] leading-snug text-(--sp-text-2)">
            Everyone in the company gets these alerts, also on their phone: below the limit,{" "}
            {words ? `${words} ${list[list.length - 1] === 1 ? "day" : "days"} before empty, ` : ""}and when it reaches $0.
          </p>
        </div>
      </SpPanel>
      <div className="grid grid-cols-[1fr_2fr] gap-[8px]">
        <SpButton variant="secondary">Cancel</SpButton>
        <SpButton>Save</SpButton>
      </div>
    </div>
  );
}

/* ---------- 2. reminders: the alerts + phone ---------- */

const PUSH = [
  { t: "Contabo runs out tomorrow", d: "About $7.04 left. The $10.90 cut on Wed 13 Jan can fail. Top it up today.", time: "9:00" },
  { t: "Contabo runs out in 3 days", d: "About $7.04 left, empty ~Wed 13 Jan. Time to top it up.", time: "Sun" },
  { t: "Contabo runs out in 7 days", d: "About $15.54 left, empty ~Wed 13 Jan. Time to top it up.", time: "Wed" },
];

function Banner({ t, d, time }: { t: string; d: string; time: string }) {
  return (
    <div className="flex items-start gap-[10px] rounded-[22px] bg-white/72 px-[12px] py-[11px] text-black shadow-[0_1px_2px_rgb(0_0_0/.08)] backdrop-blur-xl">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/apple-touch-icon.png" alt="" className="size-[38px] shrink-0 rounded-[9px]" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-[8px]">
          <p className="text-[15px] leading-[1.3] font-semibold">Spine</p>
          <p className="text-[13px] leading-[1.3] opacity-55">{time}</p>
        </div>
        <p className="text-[15px] leading-[1.3]">{t}</p>
        <p className="text-[15px] leading-[1.3] opacity-80">{d}</p>
      </div>
    </div>
  );
}

function ReminderAlerts() {
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <h1 className="pt-[8px] text-[1.375rem] leading-snug font-medium text-(--sp-text)">Alerts</h1>
      <SectionCard title="Latest">
        <AlertRow unread titleIcon={<IconOffice />} tone="danger" icon={<IconWarning aria-hidden />} title="Contabo runs out tomorrow" message="About $7.04 left. The $10.90 cut on Wed 13 Jan can fail. Top it up today." time="Tue 12 Jan" href="#" />
        <AlertRow titleIcon={<IconOffice />} tone="warning" icon={bulk(EmptyWalletTime)} title="Contabo runs out in 3 days" message="About $7.04 left, empty ~Wed 13 Jan. Time to top it up." time="Sun 10 Jan" href="#" />
        <AlertRow titleIcon={<IconOffice />} tone="warning" icon={bulk(EmptyWalletTime)} title="Contabo runs out in 7 days" message="About $15.54 left, empty ~Wed 13 Jan. Time to top it up." time="Wed 6 Jan" href="#" />
        <AlertRow titleIcon={<IconOffice />} tone="danger" icon={<IconWarning aria-hidden />} title="Contabo is below $10.90" message="About $7.04 left. Your limit is $10.90." time="Tue 5 Jan" href="#" />
        <AlertRow titleIcon={<IconOffice />} tone="danger" icon={bulk(BatteryEmpty)} title="Contabo is empty" message="Spine guesses $0.00 since Wed 13 Jan. Recharge it, or fix the real balance." time="(if not topped up)" href="#" />
      </SectionCard>
      <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
        Colours: 7 and 3 days = amber, 1 day (tomorrow) = red, like the due dates. All are company alerts: everyone gets
        them, also on the phone.
      </p>

      <p className="mt-[4px] px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)">On the phone (lock screen)</p>
      <div className="space-y-[8px] rounded-(--sp-radius) bg-[linear-gradient(160deg,#3b1a63_0%,#7121a8_55%,#e0a3ff_100%)] p-[10px]">
        {PUSH.map((p) => (
          <Banner key={p.t} {...p} />
        ))}
      </div>
      <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">Tap one: the Contabo balance page opens.</p>
    </div>
  );
}

/* ---------- registry ---------- */

export const BALANCE_HISTORY_MOCKS: Record<string, () => ReactNode> = {
  "balance-hist-1-detail": () => <Detail />,
  "balance-hist-2-just-added": () => <JustAdded />,
  "balance-rem-1-form": () => <RemindersForm />,
  "balance-rem-2-form-other": () => <RemindersForm other />,
  "balance-rem-3-alerts": () => <ReminderAlerts />,
};
