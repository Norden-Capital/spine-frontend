"use client";

// New Spine logo — DESIGN MOCKS ONLY (dev). Three stacked cards (yellow, purple, black) with a
// white check, redrawn as a vector from the picture the user chose (free to use, internal app).

import { useId, type ReactNode } from "react";
import { IconBell, PageHeader } from "@/components/spine-ui";
import { Wallet, Wallet1, Wallet2, Wallet3, WalletMoney, WalletCheck, EmptyWallet, Cards, CardCoin } from "iconsax-react";

/** The mark. `square` = no rounded corners (phone home-screen icon: the phone rounds it). */
export function NewMark({ size = 24, square, className }: { size?: number; square?: boolean; className?: string }) {
  const clip = useId();
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} role="img" aria-label="Spine" className={className}>
      <defs>
        <clipPath id={clip}>
          <rect width="100" height="100" rx={square ? 0 : 24} />
        </clipPath>
      </defs>
      <g clipPath={`url(#${clip})`}>
        <rect width="100" height="100" fill="#F8E3A3" />
        <path d="M0 31 Q0 20.5 10.5 21.3 L90 27.6 Q100 28.4 100 38.5 V100 H0 Z" fill="#9B83F2" />
        <path d="M0 74 Q0 64.4 9.6 63.7 L89 57.4 Q100 56.6 100 67 V100 H0 Z" fill="#000000" />
        <polyline points="10.5,78.5 18.5,86.5 33.5,71.5" fill="none" stroke="#FFFFFF" strokeWidth="5.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

function Frame({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-[10px]">
      <p className="px-[4px] text-[0.75rem] font-medium text-(--sp-text-muted)">{label}</p>
      {children}
    </section>
  );
}

/** 1. The mark, big and small. */
function Sizes() {
  return (
    <div className="flex flex-col gap-[24px] pb-[24px]">
      <PageHeader title="New logo" subtitle="Vector, sharp at every size" />
      <div className="flex items-center justify-center rounded-(--sp-radius) bg-(--sp-panel) py-[32px]">
        <NewMark size={180} />
      </div>
      <div className="flex items-end justify-center gap-[24px] rounded-(--sp-radius) bg-(--sp-panel) py-[24px]">
        {[64, 48, 32, 24, 16].map((s) => (
          <div key={s} className="flex flex-col items-center gap-[6px]">
            <NewMark size={s} />
            <span className="text-[0.625rem] text-(--sp-text-muted)">{s}px</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** 2. Where it goes: login, top bar, purple card, phone icon. */
function InPlace() {
  return (
    <div className="flex flex-col gap-[22px] pb-[24px]">
      <Frame label="Login page (was the wallet line icon in a white square)">
        <div className="rounded-(--sp-radius) bg-(--sp-bg) px-[4px]">
          <NewMark size={52} />
          <h1 className="mt-[28px] text-[1.8125rem] leading-tight font-medium text-(--sp-text)">Welcome back</h1>
          <p className="mt-[8px] text-[0.75rem] text-(--sp-text-muted)">Log in to Spine.</p>
        </div>
      </Frame>

      <Frame label="Top bar">
        <div className="flex h-[56px] items-center justify-between rounded-full bg-(--sp-panel) px-[14px]">
          <div className="flex items-center gap-[8px]">
            <NewMark size={26} />
            <span className="text-[1rem] font-semibold text-(--sp-text)">Spine</span>
          </div>
          <span className="flex size-[40px] items-center justify-center rounded-full bg-(--sp-soft) [&_svg]:size-[18px]">
            <IconBell aria-hidden />
          </span>
        </div>
      </Frame>

      <Frame label="Purple cards (top-left)">
        <div className="relative h-[180px] rounded-(--sp-radius) bg-(--sp-card-front) text-white">
          <span className="absolute top-[14px] left-[14px] rounded-[9px] bg-white/95 p-[3px]">
            <NewMark size={22} />
          </span>
          <span className="absolute top-[18px] right-[18px] text-[13px]">Private wallet</span>
          <p className="absolute top-[60px] left-[17px] text-[12px] text-white/75">Available balance</p>
          <p className="absolute top-[78px] left-[16px] text-[34px] font-semibold tabular-nums">12,450.00 MAD</p>
        </div>
      </Frame>

      <Frame label="Phone home screen + browser tab">
        <div className="flex items-end gap-[28px] rounded-(--sp-radius) bg-[linear-gradient(160deg,#5b6bd6,#b06fd0)] px-[24px] py-[22px]">
          <div className="flex flex-col items-center gap-[6px]">
            <span className="overflow-hidden rounded-[16px] shadow-[0_4px_12px_rgb(0_0_0/0.25)]">
              <NewMark size={62} square />
            </span>
            <span className="text-[0.75rem] text-white">Spine</span>
          </div>
          <div className="flex h-[36px] items-center gap-[8px] rounded-t-[10px] bg-white px-[12px] text-[0.75rem] text-black">
            <NewMark size={16} />
            Spine
          </div>
        </div>
      </Frame>
    </div>
  );
}

const WALLETS = [
  { name: "Wallet (used in Spine today)", I: Wallet },
  { name: "Wallet1", I: Wallet1 },
  { name: "Wallet2", I: Wallet2 },
  { name: "Wallet3", I: Wallet3 },
  { name: "WalletMoney", I: WalletMoney },
  { name: "WalletCheck", I: WalletCheck },
  { name: "EmptyWallet", I: EmptyWallet },
  { name: "Cards", I: Cards },
  { name: "CardCoin", I: CardCoin },
];

/** 3. Iconsax wallet icons, Bulk style (what Spine uses). */
function IconsaxWallets() {
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader title="Iconsax wallets" subtitle="Bulk style, like the rest of Spine" />
      <div className="grid grid-cols-3 gap-[10px]">
        {WALLETS.map(({ name, I }) => (
          <div key={name} className="flex flex-col items-center gap-[10px] rounded-(--sp-radius) bg-(--sp-panel) px-[6px] py-[18px] text-center">
            <I variant="Bulk" size={44} color="currentColor" className="text-(--sp-text)" />
            <span className="text-[0.6875rem] leading-tight text-(--sp-text-muted)">{name}</span>
          </div>
        ))}
      </div>
      <p className="px-[4px] text-[0.75rem] font-medium text-(--sp-text-muted)">In Spine purple, as an app icon:</p>
      <div className="flex justify-center gap-[14px]">
        {[Wallet, Wallet3, EmptyWallet].map((I, n) => (
          <span key={n} className="flex size-[72px] items-center justify-center rounded-[18px] bg-(--sp-card-front) text-white">
            <I variant="Bulk" size={40} color="currentColor" />
          </span>
        ))}
      </div>
    </div>
  );
}

export const LOGO_MOCKS: Record<string, () => ReactNode> = {
  "logo-1-sizes": () => <Sizes />,
  "logo-2-in-place": () => <InPlace />,
  "logo-3-iconsax-wallets": () => <IconsaxWallets />,
};
