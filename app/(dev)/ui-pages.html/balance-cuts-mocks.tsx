"use client";

// Balances with SEVERAL cuts — DESIGN MOCKS ONLY (dev). Not wired.
// Fake data, "today" = Wed 9 Dec 2026. Real case: Contabo, $33.04, 3 monthly cuts.
// Screens: form with 3 cuts, form with 1 cut, low limit too low, detail, list + dashboard.

import { useState, type ReactNode } from "react";
import {
  AmountField,
  BalanceCard,
  DateField,
  FilterChip,
  IconAdd,
  IconButton,
  IconCalendar,
  IconClock,
  IconDelete,
  IconEdit,
  IconReceipt,
  InfoList,
  PageHeader,
  SectionCard,
  SpButton,
  SpField,
  SpInput,
  SpPanel,
  StatTiles,
} from "@/components/spine-ui";
import { ProofPicker, type ProofItem } from "@/components/transactions/proof-picker";
import { BalanceBar, BalanceLogo } from "@/components/balances/balance-parts";
import { cn } from "@/lib/utils";

const TODAY = "2026-12-09";
const MONEY_ICON = <span className="text-[1rem] font-medium text-(--sp-text-muted)">$</span>;
const PRESETS = ["Every day", "Every week", "Once a month"];

type Cut = { label: string; amount: string; often: string; next: string; nextText: string };

const CONTABO: Cut[] = [
  { label: "Cloud VPS 4 MP + Location", amount: "10.90", often: "Once a month", next: "2026-12-13", nextText: "Sun 13 Dec" },
  { label: "Cloud VPS 4", amount: "6.60", often: "Once a month", next: "2027-01-03", nextText: "Sun 3 Jan" },
  { label: "Cloud VPS 4 + Location", amount: "8.50", often: "Once a month", next: "2027-01-05", nextText: "Tue 5 Jan" },
];
const ANTERMENA: Cut[] = [{ label: "", amount: "7.92", often: "Once a month", next: "2026-12-13", nextText: "Sun 13 Dec" }];

const usd = (n: number) => "$" + n.toFixed(2);
const sum = (cuts: Cut[]) => cuts.reduce((t, c) => t + Number(c.amount), 0);
const biggest = (cuts: Cut[]) => cuts.reduce((m, c) => Math.max(m, Number(c.amount)), 0);

const PROOF: ProofItem = {
  key: "p1",
  name: "invoice.pdf",
  contentType: "application/pdf",
  size: 84_000,
  ref: { id: "p1", name: "invoice.pdf", contentType: "application/pdf", size: 84_000 } as ProofItem["ref"],
  status: "done",
  progress: 1,
};

/* ---------- the form ---------- */

/** One cut's fields. `many` = 2+ cuts: a "Cut N" header, a remove button and a label field. */
function CutFields({ cut, n, many }: { cut: Cut; n: number; many: boolean }) {
  const [next, setNext] = useState<string | null>(cut.next);
  const id = `c${n}`;
  return (
    <div className={cn("space-y-[16px]", many && n > 1 && "border-t border-(--sp-divider) pt-[16px]")}>
      {many ? (
        <div className="-my-[6px] flex items-center justify-between gap-[8px]">
          <p className="text-[0.8125rem] leading-[1.5] font-semibold text-(--sp-text)">Cut {n}</p>
          <IconButton variant="ghost" label={`Remove cut ${n}`} icon={<IconDelete aria-hidden />} className="-mr-[10px] text-(--sp-text-muted)" />
        </div>
      ) : null}
      {many ? (
        <SpField label="Label" optional htmlFor={`${id}-label`}>
          <SpInput id={`${id}-label`} defaultValue={cut.label} placeholder="e.g. Cloud VPS 4" maxLength={60} autoComplete="off" />
        </SpField>
      ) : null}
      <SpField label={many ? "Amount" : "Each cut"} htmlFor={`${id}-amount`} hint={many ? undefined : "How much the account takes each time."}>
        <SpInput id={`${id}-amount`} icon={MONEY_ICON} defaultValue={cut.amount} inputMode="decimal" className="tabular-nums" />
      </SpField>
      <div className="space-y-[8px]" role="group" aria-label={`How often, cut ${n}`}>
        <p className="px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)">How often</p>
        <div className="chip-row">
          {PRESETS.map((p) => (
            <FilterChip key={p} type="button" surface="panel" label={p} active={p === cut.often} />
          ))}
          <FilterChip type="button" surface="panel" label="Custom…" />
        </div>
      </div>
      <DateField label="Next cut" value={next} onChange={setNext} today={TODAY} hint={many ? undefined : "Spine counts the cuts from this day."} />
    </div>
  );
}

/** Totals under the cuts: plain gray text, the numbers in the normal text colour. */
function CutsTotal({ cuts }: { cuts: Cut[] }) {
  const first = [...cuts].sort((a, b) => a.next.localeCompare(b.next))[0];
  return (
    <p className="rounded-[16px] bg-(--sp-soft) px-[14px] py-[12px] text-[0.75rem] leading-snug text-(--sp-text-2)">
      <span className="font-semibold text-(--sp-text) tabular-nums">{usd(sum(cuts))} a month</span> · {cuts.length}{" "}
      {cuts.length === 1 ? "cut" : "cuts"}
      <br />
      Next cut: <span className="font-semibold text-(--sp-text) tabular-nums">{usd(Number(first.amount))}</span> on {first.nextText}
      {first.label ? ` · ${first.label}` : ""}
    </p>
  );
}

function NewBalanceForm({ cuts, name, site, low, start }: { cuts: Cut[]; name: string; site: string; low: string; start: string }) {
  const [amount, setAmount] = useState(start);
  const [day, setDay] = useState<string | null>(TODAY);
  const [proofs, setProofs] = useState<ProofItem[]>([PROOF]);
  const many = cuts.length > 1;
  const big = biggest(cuts);
  const lowBad = low !== "" && Number(low) < big;
  const word = many ? "the biggest cut" : "the cut";

  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader back={{ href: "#", label: "Back to Balances" }} title="New balance" subtitle="Company" />
      <p className="px-[4px] text-[0.75rem] leading-snug text-(--sp-text-muted)">
        “The account” panel stays the same: {name} · {site} · Tech › Server.
      </p>

      <SpPanel title="First top-up">
        <div className="space-y-[16px]">
          <AmountField id="f-amount" label="Amount" symbol="$" value={amount} onChange={(e) => setAmount(e.target.value)} onStep={() => {}} canDecrement />
          <DateField label="Date" value={day} onChange={setDay} today={TODAY} max={TODAY} />
          <div className="space-y-[8px]">
            <p className="px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)">Proof</p>
            <ProofPicker items={proofs} onChange={setProofs} surface="panel" />
          </div>
          <div className="flex gap-[10px] rounded-[16px] bg-[color-mix(in_oklab,var(--sp-card-front)_12%,var(--sp-panel))] px-[14px] py-[12px]">
            <span className="mt-[1px] text-(--sp-card-front) [&_svg]:size-[18px]">
              <IconReceipt aria-hidden />
            </span>
            <p className="text-[0.75rem] leading-snug text-(--sp-text)">
              A <span className="font-semibold">${Number(amount || 0).toFixed(2)}</span> company expense will be added: {name} recharge · Tech › Server · {site}.
            </p>
          </div>
        </div>
      </SpPanel>

      <SpPanel title="The cuts" description={many ? "Each cut is taken on its own day." : undefined}>
        <div className="space-y-[16px]">
          {cuts.map((c, i) => (
            <CutFields key={i} cut={c} n={i + 1} many={many} />
          ))}
          <SpButton variant="secondary" icon={<IconAdd aria-hidden />} className="w-full">
            Add a cut
          </SpButton>
          {many ? <CutsTotal cuts={cuts} /> : null}
        </div>
      </SpPanel>

      <SpPanel title="Alerts">
        <div className="space-y-[16px]">
          <SpField
            label="Low limit"
            optional
            htmlFor="f-limit"
            error={lowBad ? `Must be at least ${word} (${usd(big)}).` : undefined}
          >
            <SpInput id="f-limit" icon={MONEY_ICON} defaultValue={low} inputMode="decimal" placeholder="0.00" className="tabular-nums" />
            <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
              At least {word} ({usd(big)}). If the balance goes under one cut, the next payment can fail, so you get the alert in time.
            </p>
          </SpField>
          <SpField label="Warn me before it runs out" htmlFor="f-days">
            <div className="flex items-center gap-[10px]">
              <SpInput id="f-days" defaultValue="7" inputMode="numeric" className="w-[84px] shrink-0 px-[14px] text-center tabular-nums" />
              <span className="text-[0.8125rem] text-(--sp-text-muted)">days before</span>
            </div>
          </SpField>
        </div>
      </SpPanel>

      <p className="px-[4px] text-[0.75rem] leading-snug text-(--sp-text-muted)">“Note” stays the same.</p>

      {/* Live preview: white text only on the purple card. */}
      <div className="rounded-(--sp-radius) bg-(--sp-card-front) px-[17px] py-[16px] text-(--sp-card-front-text)">
        <p className="text-[0.75rem] leading-snug">With these numbers</p>
        <p className="mt-[6px] text-[1.25rem] leading-snug font-semibold tabular-nums">{usd(sum(cuts))} a month</p>
        <p className="mt-[2px] text-[0.75rem] leading-snug">
          {many ? "3 cuts · " : ""}
          {many ? "Runs out in 5 weeks, ~Wed 13 Jan" : "Runs out in 9 weeks, ~Sat 13 Feb"}
        </p>
      </div>

      <div className="grid grid-cols-[1fr_2fr] gap-[8px]">
        <SpButton variant="secondary">Cancel</SpButton>
        <SpButton disabled={lowBad}>Add balance</SpButton>
      </div>
    </div>
  );
}

/* ---------- the balance page ---------- */

const CONTABO_LOGO = { logoUrls: ["https://contabo.com/apple-touch-icon.png", "https://contabo.com/favicon.ico"], category: { icon: "server" } };

function Detail() {
  const sorted = [...CONTABO].sort((a, b) => a.next.localeCompare(b.next));
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader
        back={{ href: "#", label: "Back to Balances" }}
        title="Contabo"
        subtitle="contabo.com · Tech › Server"
        action={<IconButton label="Edit balance" icon={<IconEdit aria-hidden />} />}
      />

      {/* Same hero as today: white text only. */}
      <section className="rounded-(--sp-radius) bg-(--sp-card-front) px-[17px] pt-[16px] pb-[17px] text-(--sp-card-front-text)">
        <div className="flex items-center justify-between gap-3">
          <BalanceLogo b={CONTABO_LOGO as never} size={44} onCard />
          <span className="text-[0.75rem] leading-snug font-medium">Runs out in 5 weeks</span>
        </div>
        <p className="mt-[16px] text-[0.75rem] leading-snug">Guessed balance today</p>
        <p className="mt-[2px] text-[34px] leading-[1.3] font-semibold tracking-tight tabular-nums">$33.04</p>
        <p className="text-[0.6875rem] leading-snug">of $41.54 after the last recharge or fix · Fri 4 Dec</p>
        <div className="mt-[12px]">
          <BalanceBar value={33.04 / 41.54} tone="bg-white" onCard label="$33.04 of $41.54 left" />
        </div>
        <div className="mt-[14px] flex items-end justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[0.6875rem] leading-snug">Runs out</p>
            <p className="text-[0.9375rem] leading-snug font-medium">~Wed 13 Jan · in 5 weeks</p>
          </div>
          <span className="sp-glass-pill inline-flex h-[44px] shrink-0 items-center rounded-full px-[18px] text-[0.875rem] font-medium">Recharge</span>
        </div>
      </section>

      <StatTiles
        items={[
          { icon: <IconCalendar />, tone: "violet", value: "$26.00", label: "A month · 3 cuts" },
          { icon: <IconClock />, tone: "ink", value: "$10.90", label: "Next cut · Sun 13 Dec" },
        ]}
      />

      <SpButton variant="secondary" className="w-full">
        Fix the real balance
      </SpButton>

      {/* NEW: the cuts, soonest first. */}
      <SpPanel title="The cuts" aside={<span className="text-[0.625rem] text-(--sp-text-faint)">Soonest first</span>}>
        <ul className="space-y-[14px]">
          {sorted.map((c) => (
            <li key={c.label} className="flex items-start gap-[12px]">
              <span className="flex size-[33px] shrink-0 items-center justify-center rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[15px]">
                <IconReceipt aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-[0.8125rem] leading-snug font-medium text-(--sp-text)">{c.label}</p>
                <p className="mt-[2px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
                  {c.often} · next {c.nextText}
                </p>
              </div>
              <p className="shrink-0 text-[0.8125rem] leading-snug font-semibold text-(--sp-text) tabular-nums">−{usd(Number(c.amount))}</p>
            </li>
          ))}
        </ul>
        <div className="mt-[14px] flex items-center justify-between border-t border-(--sp-divider) pt-[12px] text-[0.8125rem] leading-snug">
          <span className="text-(--sp-text-muted)">Total a month</span>
          <span className="font-semibold text-(--sp-text) tabular-nums">$26.00</span>
        </div>
      </SpPanel>

      <InfoList
        title="Details"
        rows={[
          { label: "Low limit", value: "$10.90 · from ~Tue 5 Jan" },
          { label: "Alerts", value: "Below limit · 7 days before · at $0" },
          { label: "Category", value: "Tech › Server" },
        ]}
      />

      <SpPanel title="History" aside={<span className="text-[0.625rem] text-(--sp-text-faint)">Newest first</span>}>
        <ul className="space-y-[12px] text-[0.75rem] leading-snug">
          <li>
            <p className="font-medium text-(--sp-text)">Cut (guessed): Cloud VPS 4 + Location</p>
            <p className="text-(--sp-text-muted)">Sat 5 Dec · −$8.50</p>
          </li>
          <li>
            <p className="font-medium text-(--sp-text)">Recharge +$41.54 by Sam</p>
            <p className="text-(--sp-text-muted)">Fri 4 Dec · Expense added: $41.54 · Tech › Server</p>
          </li>
        </ul>
        <p className="mt-[12px] text-[0.6875rem] leading-snug text-(--sp-text-faint)">(Same timeline as today; a cut line now names its label.)</p>
      </SpPanel>
    </div>
  );
}

/* ---------- list + dashboard ---------- */

function Row({ name, guess, value, tone, line, logo }: { name: string; guess: string; value: number; tone: string; line: string; logo: string }) {
  return (
    <div className="flex gap-[12px] rounded-[16px] px-[10px] py-[10px]">
      <BalanceLogo b={{ logoUrls: [`https://${logo}/apple-touch-icon.png`, `https://${logo}/favicon.ico`], category: { icon: "server" } } as never} />
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline justify-between gap-[10px]">
          <span className="min-w-0 truncate text-[0.8125rem] leading-[1.5] font-medium text-(--sp-text)">{name}</span>
          <span className="shrink-0 text-[0.8125rem] leading-[1.5] font-semibold text-(--sp-text) tabular-nums">{guess}</span>
        </span>
        <span className="mt-[6px] block">
          <BalanceBar value={value} tone={tone} label={`${name}: ${guess} left`} />
        </span>
        <span className="mt-[7px] block text-[0.6875rem] leading-snug text-(--sp-text-muted)">{line}</span>
      </span>
    </div>
  );
}

function Lists() {
  const rows = (
    <>
      <Row name="Contabo" guess="$33.04" value={33.04 / 41.54} tone="bg-(--sp-success)" line="Runs out in 5 weeks · ~Wed 13 Jan" logo="contabo.com" />
      <Row name="Antermena" guess="$23.76" value={1} tone="bg-(--sp-success)" line="Runs out in 9 weeks · ~Sat 13 Feb" logo="antermena.com" />
    </>
  );
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader back={{ href: "#", label: "Back" }} title="Balances" subtitle="Company" />
      <BalanceCard
        tag="Company"
        amountLabel="Cuts a month (guessed)"
        amount="$33.92"
        detail={{ label: "Need a recharge", value: "0" }}
        footer={{ label: "Next to run out", value: "Contabo · in 5 weeks" }}
      />
      <section className="rounded-(--sp-radius) bg-(--sp-panel) px-[4px] py-[6px]">{rows}</section>
      <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
        Guessed from all the cuts. Most urgent first. <span className="text-(--sp-text-faint)">(was: “from the cut and how often”)</span>
      </p>

      <p className="mt-[8px] px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)">On the company dashboard</p>
      <SectionCard title="Balances" action={{ label: "See all", href: "#" }}>
        <div className="px-[4px] pb-[6px]">
          <p className="px-[10px] pb-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
            <span className="font-semibold text-(--sp-text)">$33.92</span> a month · all fine
          </p>
          {rows}
        </div>
      </SectionCard>
      <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
        No change here: rows never showed the cut. The month total now adds every cut ($26.00 + $7.92).
      </p>
    </div>
  );
}

/* ---------- registry ---------- */

export const BALANCE_CUTS_MOCKS: Record<string, () => ReactNode> = {
  "balance-cuts-1-form-3-cuts": () => <NewBalanceForm cuts={CONTABO} name="Contabo" site="contabo.com" low="10.90" start="33.04" />,
  "balance-cuts-2-form-1-cut": () => <NewBalanceForm cuts={ANTERMENA} name="Antermena" site="antermena.com" low="7.92" start="23.76" />,
  "balance-cuts-3-low-too-low": () => <NewBalanceForm cuts={CONTABO} name="Contabo" site="contabo.com" low="8.50" start="33.04" />,
  "balance-cuts-4-detail": () => <Detail />,
  "balance-cuts-5-list-dashboard": () => <Lists />,
};
