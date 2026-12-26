"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconAdd, IconReceipt, IconRepeat, IconSearch } from "@/components/spine-ui";
import { BalancesIcon } from "@/components/balances/balance-parts";
import { ActionMenu, ActionMenuItem } from "@/components/nav/action-menu";
import { isFormPath, useShownPath } from "@/components/nav/app-dock";
import { Tip } from "@/components/ui/tip";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { addDays } from "@/lib/filters";
import { formatMoney } from "@/lib/transactions-types";
import { useDesk } from "./desk-data";
import { hasOwnSearch, isHomePath, isWalletPath } from "./paths";
import { isDesktopNow } from "./use-desktop";

/**
 * Desktop only: search at the top right of the work area. It opens the Expenses list (the wallet's
 * own list inside the wallet) with the text, over the last 12 months. The two lists show their own
 * box in this place; Home has its calendar button there. It stays when the page scrolls. "/" goes to the box from anywhere.
 */
export function DeskSearch() {
  const router = useRouter();
  const path = usePathname();
  const { today } = useDesk();
  const box = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !isDesktopNow()) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=menu]")) return;
      e.preventDefault();
      // The shown one: hidden pages (Next keeps them) have boxes too.
      const input = [...document.querySelectorAll<HTMLInputElement>("input[data-desk-search]")].find(
        (el) => el.getClientRects().length > 0,
      );
      if (!input) return;
      input.focus();
      input.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (hasOwnSearch(path) || isHomePath(path)) return null;
  return (
    <form
      role="search"
      className="dk-chrome dk-search hidden lg:block"
      onSubmit={(e) => {
        e.preventDefault();
        const q = box.current?.value.trim();
        if (!q) return;
        const params = new URLSearchParams({ q, from: addDays(today, -364), to: today });
        router.push(`${isWalletPath(path) ? "/wallet" : ""}/transactions?${params}`);
        if (box.current) box.current.value = "";
        box.current?.blur();
      }}
    >
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-[16px] -translate-y-1/2 text-(--sp-text-faint) [&_svg]:size-[17px]"
      >
        <IconSearch />
      </span>
      <input
        ref={box}
        data-desk-search=""
        type="search"
        maxLength={100}
        autoComplete="off"
        aria-label={isWalletPath(path) ? "Search my wallet" : "Search expenses"}
        placeholder="Search"
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        className="peer h-[44px] w-full rounded-full bg-(--sp-panel) pr-[40px] pl-[42px] text-(--sp-text) outline-none placeholder:text-(--sp-text-faint) focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-[14px] -translate-y-1/2 rounded-[6px] bg-(--sp-soft) px-[6px] font-sans text-[0.6875rem] text-(--sp-text-muted) peer-focus:hidden"
      >
        /
      </kbd>
    </form>
  );
}

/** Desktop only: the search of the page itself (Admin > Users), in the place of the one above. It searches while you type. */
export function DeskPageSearch({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div role="search" className="dk-search dk-search-page hidden lg:block">
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 left-[16px] -translate-y-1/2 text-(--sp-text-faint) [&_svg]:size-[17px]"
      >
        <IconSearch />
      </span>
      <input
        data-desk-search=""
        type="search"
        maxLength={100}
        autoComplete="off"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Escape") e.currentTarget.blur();
        }}
        className="peer h-[44px] w-full rounded-full bg-(--sp-panel) pr-[40px] pl-[42px] text-(--sp-text) outline-none placeholder:text-(--sp-text-faint) focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&::-webkit-search-cancel-button]:hidden"
      />
      <kbd
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-[14px] -translate-y-1/2 rounded-[6px] bg-(--sp-soft) px-[6px] font-sans text-[0.6875rem] text-(--sp-text-muted) peer-focus:hidden"
      >
        /
      </kbd>
    </div>
  );
}

/** A glass button (desktop.css). */
const GLASS =
  "dk-glass flex size-[38px] items-center justify-center rounded-full text-white outline-none focus-visible:ring-3 focus-visible:ring-white/60 active:scale-95 [&_svg]:size-[16px]";

function ActionLink({ href, label, icon }: { href: string; label: string; icon: ReactNode }) {
  return (
    <Tip label={label} side="top" sideOffset={14}>
      <Link href={href} aria-label={label} className={GLASS}>
        {icon}
      </Link>
    </Tip>
  );
}

/** Desktop only: the black tab of actions at the bottom, with glass buttons. Forms have none (they have Save). */
export function DeskActions() {
  const path = useShownPath();
  if (isFormPath(path)) return null;
  const wallet = isWalletPath(path);
  const base = wallet ? "/wallet/transactions/new" : "/transactions/new";
  return (
    <div className="dk-chrome dk-actions hidden lg:block">
      <nav aria-label={wallet ? "Wallet actions" : "Quick actions"} className="flex items-center gap-[8px]">
        <ActionLink
          href={base}
          label={wallet ? "Add to my wallet" : "Add expense"}
          icon={<IconAdd aria-hidden />}
        />
        <ActionLink
          href={`${base}?type=INCOME`}
          label={wallet ? "Add wallet income" : "Add income"}
          icon={<IconReceipt aria-hidden />}
        />
        {wallet ? null : (
          <>
            <RechargeAction />
            <ActionLink href="/recurring?new=1" label="New repeat" icon={<IconRepeat aria-hidden />} />
          </>
        )}
      </nav>
    </div>
  );
}

/** Pick a balance, then the same Recharge sheet as on its page. */
function RechargeAction() {
  const { data, recharge } = useDesk();
  const router = useRouter();
  const list = data?.balances?.items ?? [];
  const label = "Recharge a balance";
  if (list.length === 0) return <ActionLink href="/balances" label={label} icon={<BalancesIcon />} />;
  return (
    <Tooltip>
      <ActionMenu
        align="center"
        side="top"
        trigger={
          <TooltipTrigger type="button" aria-label={label} className={GLASS} data-testid="desk-recharge">
            <BalancesIcon />
          </TooltipTrigger>
        }
      >
        <p className="px-[12px] pt-[8px] pb-[4px] text-[0.6875rem] text-(--sp-text-muted)">{label}</p>
        {list.slice(0, 8).map((b) => (
          <ActionMenuItem key={b.id} onClick={() => recharge(b)}>
            <span className="min-w-0 max-w-[200px] flex-1 truncate">{b.name}</span>
            <span className="text-(--sp-text-muted) tabular-nums">{formatMoney(b.guess)}</span>
          </ActionMenuItem>
        ))}
        {list.length > 8 ? (
          <ActionMenuItem onClick={() => router.push("/balances")}>All balances</ActionMenuItem>
        ) : null}
      </ActionMenu>
      <TooltipContent side="top" sideOffset={14}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
