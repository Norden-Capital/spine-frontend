"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { IconAdd, IconBell, IconCamera, IconReceipt, IconRepeat, IconSearch } from "@/components/spine-ui";
import { BalancesIcon } from "@/components/balances/balance-parts";
import { ActionMenu, ActionMenuItem } from "@/components/nav/action-menu";
import { isFormPath, useShownPath } from "@/components/nav/app-dock";
import { addDays } from "@/lib/filters";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { useDesk } from "./desk-data";
import { TONE, type Tone } from "./desk-parts";
import { hasOwnSearch, isWalletPath, railHeight } from "./paths";
import { isDesktopNow } from "./use-desktop";

/** Desktop only: the bell, under the page's tool pill (or in its place). */
export function DeskBell({ unread }: { unread: number }) {
  const path = usePathname();
  const rail = railHeight(path);
  const on = path.startsWith("/alerts");
  return (
    <Link
      href="/alerts"
      aria-label={unread > 0 ? `Alerts, ${unread} unread` : "Alerts"}
      aria-current={on ? "page" : undefined}
      title="Alerts"
      data-testid="desk-bell"
      style={{ top: 86 + (rail ? rail + 14 : 0) }}
      className={cn(
        "dk-chrome fixed left-[39px] z-10 hidden size-[44px] items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) lg:flex [&_svg]:size-[18px]",
        on
          ? "bg-(--sp-chip-active) text-(--sp-chip-active-text)"
          : "bg-(--sp-panel) text-(--sp-text) hover:bg-(--sp-soft)",
      )}
    >
      <IconBell aria-hidden />
      {unread > 0 ? (
        <span className="absolute -top-[3px] -right-[3px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-(--sp-card-front) px-1 text-[10px] font-semibold text-white">
          {unread > 99 ? "99+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

/**
 * Desktop only: search at the top right of the work area. It opens the Expenses list (the wallet's
 * own list inside the wallet) with the text, over the last 12 months. The two lists show their own
 * box in this place. It goes away with the page title when you scroll. "/" goes to the box from anywhere.
 */
export function DeskSearch() {
  const router = useRouter();
  const path = usePathname();
  const { today } = useDesk();
  const box = useRef<HTMLInputElement>(null);
  const [away, setAway] = useState(false);

  useEffect(() => {
    const main = document.getElementById("main");
    if (!main) return;
    const onScroll = () => setAway(main.scrollTop > 24);
    onScroll();
    main.addEventListener("scroll", onScroll, { passive: true });
    return () => main.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented || !isDesktopNow()) return;
      const t = e.target as HTMLElement | null;
      if (t?.closest("input, textarea, select, [contenteditable=true], [role=dialog], [role=menu]")) return;
      e.preventDefault();
      // The box is at the top of the page.
      flushSync(() => setAway(false));
      document.getElementById("main")?.scrollTo(0, 0);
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

  if (hasOwnSearch(path)) return null;
  return (
    <form
      role="search"
      data-away={away ? "" : undefined}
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

const ROUND =
  "flex size-[44px] items-center justify-center rounded-full outline-none transition hover:brightness-95 focus-visible:ring-3 focus-visible:ring-white/70 active:scale-95 motion-reduce:transition-none dark:hover:brightness-125 [&_svg]:size-[18px]";
const toneCls = (tone: Tone) => cn(ROUND, tone === "plain" ? "bg-(--dk-plain) text-(--dk-ink)" : TONE[tone]);

/** The label over an action (hover and keyboard focus). */
function Tip({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden
      className="pointer-events-none absolute bottom-[calc(100%+18px)] left-1/2 -translate-x-1/2 rounded-[8px] bg-black px-[8px] py-[4px] text-[0.75rem] leading-snug font-medium whitespace-nowrap text-white opacity-0 transition-opacity group-hover:opacity-100 group-has-focus-visible:opacity-100 dark:bg-white dark:text-black"
    >
      {children}
    </span>
  );
}

function ActionLink({ href, label, tone, icon }: { href: string; label: string; tone: Tone; icon: ReactNode }) {
  return (
    <span className="group relative">
      <Link href={href} aria-label={label} className={toneCls(tone)}>
        {icon}
      </Link>
      <Tip>{label}</Tip>
    </span>
  );
}

/** Desktop only: the black action tab at the bottom of the frame. Forms have none (they have Save). */
export function DeskActions() {
  const path = useShownPath();
  if (isFormPath(path)) return null;
  const wallet = isWalletPath(path);
  const base = wallet ? "/wallet/transactions/new" : "/transactions/new";
  return (
    <div className="dk-chrome dk-actions hidden lg:block">
      <nav aria-label={wallet ? "Wallet actions" : "Quick actions"} className="flex items-center gap-[10px]">
        <ActionLink
          href={base}
          label={wallet ? "Add to my wallet" : "Add expense"}
          tone="out"
          icon={<IconAdd aria-hidden />}
        />
        <ActionLink
          href={`${base}?type=INCOME`}
          label={wallet ? "Add wallet income" : "Add income"}
          tone="in"
          icon={<IconReceipt aria-hidden />}
        />
        {wallet ? null : (
          <>
            <ActionLink
              href="/transactions/new?proof=1"
              label="Add a receipt"
              tone="plain"
              icon={<IconCamera aria-hidden />}
            />
            <RechargeAction />
            <ActionLink href="/recurring?new=1" label="New repeat" tone="rep" icon={<IconRepeat aria-hidden />} />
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
  if (list.length === 0) return <ActionLink href="/balances" label={label} tone="bal" icon={<BalancesIcon />} />;
  return (
    <span className="group relative">
      <ActionMenu
        align="center"
        side="top"
        trigger={
          <button type="button" aria-label={label} className={toneCls("bal")} data-testid="desk-recharge">
            <BalancesIcon />
          </button>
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
      <Tip>{label}</Tip>
    </span>
  );
}
