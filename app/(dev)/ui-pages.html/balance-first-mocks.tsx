"use client";

// New balance: the first amount is a top-up = a company expense with a REQUIRED proof.
// DESIGN MOCK ONLY (dev).

import { useState, type ReactNode } from "react";
import { AmountField, DateField, IconReceipt, PageHeader, SpButton, SpField, SpInput, SpPanel } from "@/components/spine-ui";
import { ProofPicker, type ProofItem } from "@/components/transactions/proof-picker";

const MONEY_ICON = <span className="text-[1rem] font-medium text-(--sp-text-muted)">$</span>;

const PROOF: ProofItem = {
  key: "p1",
  name: "openai-receipt.jpg",
  contentType: "image/jpeg",
  size: 184_000,
  ref: { id: "p1", name: "openai-receipt.jpg", contentType: "image/jpeg", size: 184_000 } as ProofItem["ref"],
  status: "done",
  progress: 1,
  preview: "/icon-192.png",
};

function NewBalance({ withProof }: { withProof?: boolean }) {
  const [amount, setAmount] = useState("100");
  const [day, setDay] = useState<string | null>("2026-12-08");
  const [proofs, setProofs] = useState<ProofItem[]>(withProof ? [PROOF] : []);
  const ready = proofs.length > 0;
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader back={{ href: "#", label: "Back to Balances" }} title="New balance" subtitle="Company" />
      <p className="px-[4px] text-[0.75rem] text-(--sp-text-muted)">“The account” panel stays the same (name, website, category).</p>

      <SpPanel title="First top-up">
        <div className="space-y-[16px]">
          <AmountField id="f-amount" label="Amount" symbol="$" value={amount} onChange={(e) => setAmount(e.target.value)} onStep={() => {}} canDecrement />
          <DateField label="Date" value={day} onChange={setDay} today="2026-12-08" max="2026-12-08" surface="panel" />
          <div className="space-y-[8px]">
            <p className="px-[4px] text-[0.8125rem] leading-snug font-medium text-(--sp-text)">Proof</p>
            <ProofPicker items={proofs} onChange={setProofs} surface="panel" />
            {!ready && (
              <p className="px-[4px] text-[0.6875rem] leading-snug text-(--sp-text-muted)">
                Required. “Add balance” turns on once a proof is added.
              </p>
            )}
          </div>
          <div className="flex gap-[10px] rounded-[16px] bg-[color-mix(in_oklab,var(--sp-card-front)_12%,var(--sp-panel))] px-[14px] py-[12px]">
            <span className="mt-[1px] text-(--sp-card-front) [&_svg]:size-[18px]">
              <IconReceipt aria-hidden />
            </span>
            <p className="text-[0.75rem] leading-snug text-(--sp-text)">
              A <span className="font-semibold">$100.00</span> company expense will be added: OpenAI API recharge · Software › API · openai.com.
            </p>
          </div>
        </div>
      </SpPanel>

      <SpPanel title="The cuts">
        <div className="space-y-[16px]">
          <SpField label="Each cut" htmlFor="f-cut" hint="How much the account takes each time.">
            <SpInput id="f-cut" icon={MONEY_ICON} defaultValue="12.00" className="tabular-nums" />
          </SpField>
          <p className="px-[4px] text-[0.75rem] text-(--sp-text-muted)">How often, Next cut, Alerts and Note: no change.</p>
        </div>
      </SpPanel>

      <div className="grid grid-cols-[1fr_2fr] gap-[8px]">
        <SpButton variant="secondary">Cancel</SpButton>
        <SpButton disabled={!ready}>Add balance</SpButton>
      </div>
    </div>
  );
}

export const BALANCE_FIRST_MOCKS: Record<string, () => ReactNode> = {
  "balance-first-1-no-proof": () => <NewBalance />,
  "balance-first-2-ready": () => <NewBalance withProof />,
};
