"use client";

// Website quick picks — DESIGN MOCKS ONLY (dev). Company side only (expense, repeat, balance
// forms); the private wallet does not change. A tap on a logo fills the Website field.

import { useState, type ReactNode } from "react";
import { PageHeader, SpButton, SpField, SpInput } from "@/components/spine-ui";
import { TxLogo } from "@/components/expenses/tx-logo";
import { cn } from "@/lib/utils";
import { IconClose } from "@/components/spine-ui";
import { TransactionForm } from "@/components/transactions/transaction-form";
import { PrefsProvider } from "@/components/prefs/prefs-provider";
import { DEFAULT_PREFERENCES } from "@/lib/prefs";
import type { Category } from "@/lib/catalog-types";

const CATS: Category[] = [
  { id: "c1", name: "Cloud & Hosting", icon: "cloud", archived: false, kind: "EXPENSE", parentId: null },
  { id: "c2", name: "Domains", icon: "globe", archived: false, kind: "EXPENSE", parentId: null },
  { id: "c3", name: "AI Tools", icon: "laptop", archived: false, kind: "EXPENSE", parentId: null },
];

/** 4. The REAL company expense form with the quick picks in it. */
function RealForm() {
  return (
    <PrefsProvider initialPrefs={DEFAULT_PREFERENCES} deviceZone="UTC">
      <div className="mx-auto flex w-[390px] flex-col gap-[16px] px-(--sp-gutter) pt-[8px]">
        <PageHeader
          title="New transaction"
          subtitle="Company"
          action={
            <span className="flex size-[44px] items-center justify-center rounded-full bg-(--sp-icon-btn) [&_svg]:size-[20px]">
              <IconClose aria-hidden />
            </span>
          }
        />
        <TransactionForm transaction={null} categories={CATS} today="2026-11-27" />
      </div>
    </PrefsProvider>
  );
}

const SITES = [
  { name: "Namecheap", domain: "namecheap.com" },
  { name: "Contabo", domain: "contabo.com" },
  { name: "Vercel", domain: "vercel.com" },
  { name: "Claude", domain: "claude.com" },
  { name: "Google", domain: "google.com" },
  { name: "ChatGPT", domain: "openai.com" },
  { name: "Accs Market", domain: "accsmarket.com" },
  { name: "OMPIC", domain: "ompic.ma" },
  { name: "GitHub", domain: "github.com" },
  { name: "Hostinger", domain: "hostinger.com" },
  { name: "HostingPerTe", domain: "hostingperte.it" },
  { name: "Cloudflare", domain: "cloudflare.com" },
  { name: "Google Workspace", domain: "workspace.google.com" },
  { name: "Twilio", domain: "twilio.com" },
];

const urls = (d: string) => [`https://www.google.com/s2/favicons?domain=${d}&sz=64`, `https://${d}/favicon.ico`];

function QuickSites({ value, onPick, wrap }: { value: string; onPick: (d: string) => void; wrap?: boolean }) {
  return (
    <div className="flex flex-col gap-[8px]">
      <p className="px-[2px] text-[0.6875rem] font-medium text-(--sp-text-muted)">Quick pick</p>
      <div className={wrap ? "flex flex-wrap gap-[8px]" : "-mx-(--sp-gutter) flex gap-[8px] overflow-x-auto px-(--sp-gutter) pb-[2px] [scrollbar-width:none]"}>
        {SITES.map((s) => {
          const on = value.trim().toLowerCase() === s.domain;
          return (
            <button
              key={s.domain}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(on ? "" : s.domain)}
              className={cn(
                "flex h-[40px] shrink-0 items-center gap-[8px] rounded-full pr-[14px] pl-[5px] text-[0.75rem] font-medium whitespace-nowrap transition active:scale-[0.97]",
                on ? "bg-(--sp-text) text-(--sp-panel)" : "bg-(--sp-panel) text-(--sp-text)"
              )}
            >
              <span className="flex size-[30px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-white [&_svg]:size-[14px]">
                <TxLogo logoUrls={urls(s.domain)} icon="globe" />
              </span>
              {s.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Form({ start }: { start: string }) {
  const [site, setSite] = useState(start);
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader back={{ href: "#", label: "Back" }} title="Add an expense" subtitle="Company" />
      <SpField label="Description" htmlFor="d">
        <SpInput id="d" defaultValue="Domain renewal" />
      </SpField>
      <SpField label="Website" htmlFor="w" optional hint="We show the shop's logo.">
        <SpInput id="w" placeholder="e.g. amazon.com" value={site} onChange={(e) => setSite(e.target.value)} />
      </SpField>
      <QuickSites value={site} onPick={setSite} />
      <SpButton className="mt-[8px] w-full">Save</SpButton>
    </div>
  );
}

function All() {
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader title="All 14 quick picks" subtitle="The row scrolls sideways in the form" />
      <QuickSites value="" onPick={() => {}} wrap />
    </div>
  );
}

export const QUICK_SITES_MOCKS: Record<string, () => ReactNode> = {
  "sites-1-empty": () => <Form start="" />,
  "sites-2-picked": () => <Form start="namecheap.com" />,
  "sites-3-all": () => <All />,
  "sites-4-real-form": () => <RealForm />,
};
