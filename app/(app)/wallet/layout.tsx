import { getWalletStatus } from "@/lib/wallet-server";
import { PinSetup, PinUnlock, WalletSession } from "@/components/wallet/pin-gate";
import type { ReactNode } from "react";
import Link from "next/link";
import { EmptyState, IconBack, IconWarning } from "@/components/spine-ui";

// The private wallet: only the user, not even the company owner. The PIN check blocks
// on the server, so no wallet data renders before the wallet is unlocked.
export const instant = false;

/** PIN screens. Desktop: without the frame (data-bare, see desktop.css), so with their own way out. */
function PinScreen({ children }: { children: ReactNode }) {
  return (
    <div className="contents" data-bare="">
      <Link
        href="/"
        className="fixed top-[24px] left-[24px] hidden h-[44px] items-center gap-[8px] rounded-full bg-(--sp-panel) pr-[18px] pl-[12px] text-[0.8125rem] font-medium text-(--sp-text) outline-none hover:bg-(--dk-hover) focus-visible:ring-3 focus-visible:ring-(--sp-ring) lg:flex [&_svg]:size-[20px]"
      >
        <IconBack aria-hidden />
        Back to Home
      </Link>
      {children}
    </div>
  );
}

export default async function WalletLayout({ children }: LayoutProps<"/wallet">) {
  const status = await getWalletStatus();
  if (!status) {
    return (
      <EmptyState
        framed
        className="lg:mt-[62px]"
        tone="danger"
        icon={<IconWarning aria-hidden />}
        title="The wallet could not be opened"
        text="Please try again later."
      />
    );
  }
  if (!status.hasPin) {
    return (
      <PinScreen>
        <PinSetup />
      </PinScreen>
    );
  }
  if (!status.unlocked) {
    return (
      <PinScreen>
        <PinUnlock lockedUntil={status.lockedUntil} passkey={Boolean(status.passkey)} />
      </PinScreen>
    );
  }
  return <WalletSession>{children}</WalletSession>;
}
