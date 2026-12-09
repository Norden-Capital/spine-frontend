"use client";

// Site logos: a skeleton until the logo has loaded — DESIGN MOCK ONLY (dev).
// The real part is TxLogo (components/expenses/tx-logo.tsx). Same skeleton as the proof
// thumbnails (LoadingImage): gray pulse at 14% text colour, no pulse with "reduce motion".
// Same size and shape as the logo (it fills the round slot), so nothing moves.

import type { ReactNode } from "react";
import { ListItem, SectionCard } from "@/components/spine-ui";
import { TxLogo } from "@/components/expenses/tx-logo";
import { CategoryIcon } from "@/components/expenses/category-icon";
import { BalanceBar } from "@/components/balances/balance-parts";
import { cn } from "@/lib/utils";

type State = "loading" | "loaded";

const urls = (site: string) => [`https://${site}/apple-touch-icon.png`, `https://${site}/favicon.ico`];

/**
 * The proposed TxLogo look. While any URL of the chain is still loading: the skeleton.
 * Loaded: the logo. All URLs failed (or no site): the category icon, as today. Never letters.
 */
function Logo({ state, site, icon, onCard }: { state: State; site?: string; icon: string; onCard?: boolean }) {
  // No site = nothing to wait for: the category icon at once (no skeleton).
  if (!site) return <CategoryIcon name={icon} />;
  if (state === "loading") {
    return (
      <span
        aria-hidden
        className={cn(
          "block size-full animate-pulse rounded-full motion-reduce:animate-none",
          // On the purple card: white only (card rule).
          onCard ? "bg-white/30" : "bg-[color-mix(in_oklab,var(--sp-text)_14%,transparent)]"
        )}
      />
    );
  }
  return <TxLogo logoUrls={urls(site)} icon={icon} />;
}

const ROWS = [
  { title: "GitHub Team", site: "github.com", icon: "code", meta: "Software › Code • 8 Dec", amount: "−$44.00" },
  { title: "Twilio SMS", site: "twilio.com", icon: "smartphone", meta: "Software › SMS • 7 Dec", amount: "−$20.00" },
  { title: "Google Ads", site: "google.com", icon: "ads", meta: "Marketing › Ads • 6 Dec", amount: "−$90.00" },
  { title: "Office lunch", site: undefined, icon: "utensils", meta: "Food › Meals • 5 Dec", amount: "−$48.20" },
];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-[8px]">
      <p className="px-[4px] text-[0.6875rem] leading-snug font-medium tracking-wide text-(--sp-text-muted) uppercase">{title}</p>
      {children}
    </div>
  );
}

function Screen({ state }: { state: State }) {
  return (
    <div className="flex flex-col gap-[20px] pt-[8px] pb-[24px]">
      <div className="min-h-[5.25rem]">
        <h1 className="text-[1.375rem] leading-snug font-medium text-(--sp-text)">{state === "loading" ? "1 · Loading" : "2 · Loaded"}</h1>
        <p className="mt-[2px] text-[0.75rem] leading-snug text-(--sp-text-muted)">
          {state === "loading"
            ? "Gray pulse in the logo circle, same size. Rows with no site show the category icon at once."
            : "The logo takes the place of the skeleton. Nothing moves."}
        </p>
      </div>

      <Section title="Dashboard · Recent">
        <SectionCard title="Recent" action={{ label: "See all", href: "#" }}>
          {ROWS.slice(0, 3).map((r) => (
            <ListItem key={r.title} icon={<Logo state={state} site={r.site} icon={r.icon} />} title={r.title} meta={r.meta} amount={r.amount} />
          ))}
        </SectionCard>
      </Section>

      <Section title="Balance page · hero">
        <section className="rounded-(--sp-radius) bg-(--sp-card-front) px-[17px] pt-[16px] pb-[17px] text-(--sp-card-front-text)">
          <div className="flex items-center justify-between gap-3">
            <span className="flex size-[44px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-white/15 text-white [&_svg]:size-[45%]">
              <Logo state={state} site="twilio.com" icon="smartphone" onCard />
            </span>
            <span className="text-[0.75rem] leading-snug font-medium">Runs out in 9 days</span>
          </div>
          <p className="mt-[16px] text-[0.75rem] leading-snug">Guessed balance today</p>
          <p className="mt-[2px] text-[34px] leading-[1.3] font-semibold tracking-tight tabular-nums">$18.40</p>
          <div className="mt-[12px]">
            <BalanceBar value={0.31} tone="bg-white" onCard label="$18.40 of $60.00 left" />
          </div>
        </section>
      </Section>

      <Section title="Expenses list">
        <section className="rounded-(--sp-radius) bg-(--sp-panel) py-[6px]">
          {ROWS.map((r) => (
            <ListItem key={r.title} icon={<Logo state={state} site={r.site} icon={r.icon} />} title={r.title} meta={r.meta} amount={r.amount} />
          ))}
        </section>
      </Section>
    </div>
  );
}

export const LOGO_LOADING_MOCKS: Record<string, () => ReactNode> = {
  "logo-loading-1-loading": () => <Screen state="loading" />,
  "logo-loading-2-loaded": () => <Screen state="loaded" />,
};
