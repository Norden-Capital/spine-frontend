"use client";

import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { NotificationBing } from "iconsax-react";
import {
  IconAdmin,
  IconCalendar,
  IconExpenses,
  IconHome,
  IconLock,
  IconLogout,
  IconPalette,
  IconRepeat,
  IconRestore,
  IconSettings,
  IconUser,
  IconWallet,
  SpineLogo,
} from "@/components/spine-ui";
import { LogoutDialog } from "@/components/auth/logout-button";
import { BalancesIcon } from "@/components/balances/balance-parts";
import { ActionMenu, ActionMenuItem } from "@/components/nav/action-menu";
import { useShownPath } from "@/components/nav/app-dock";
import { displayName, type CurrentUser } from "@/lib/auth-types";
import { avatarDataUri, seedOf } from "@/lib/avatar";
import { cn } from "@/lib/utils";
import { useDesk } from "./desk-data";
import { bellTop } from "./paths";

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

const MENU: { href: string; label: string; icon: ReactNode; on: (path: string) => boolean; ownerOnly?: boolean }[] = [
  // Home and Dashboard are one page on desktop (desk-home.tsx); /dashboard still works.
  { href: "/", label: "Home", icon: <IconHome aria-hidden />, on: (p) => p === "/" || under(p, "/dashboard") },
  {
    href: "/transactions",
    label: "Expenses",
    icon: <IconExpenses aria-hidden />,
    on: (p) => under(p, "/transactions"),
  },
  { href: "/recurring", label: "Repeat", icon: <IconRepeat aria-hidden />, on: (p) => under(p, "/recurring") },
  { href: "/balances", label: "Balances", icon: <BalancesIcon />, on: (p) => under(p, "/balances") },
  { href: "/wallet", label: "Wallet", icon: <IconWallet aria-hidden />, on: (p) => under(p, "/wallet") },
  { href: "/settings", label: "Settings", icon: <IconSettings aria-hidden />, on: (p) => under(p, "/settings") },
  {
    href: "/admin/users",
    label: "Admin",
    icon: <IconAdmin aria-hidden />,
    on: (p) => under(p, "/admin"),
    ownerOnly: true,
  },
];

/** Desktop only: the black top bar. Logo and the menu (names always shown). */
export function DeskBar({ owner }: { owner: boolean }) {
  const path = useShownPath();
  const active = MENU.find((m) => (owner || !m.ownerOnly) && m.on(path))?.href ?? null;
  const { nav, at } = useNotch(active);
  return (
    <header className="dk-chrome relative hidden h-[64px] shrink-0 items-center gap-[6px] px-[22px] text-white lg:flex">
      <a
        href="#main"
        onClick={(e) => {
          e.preventDefault();
          document.getElementById("main")?.focus();
        }}
        className="sr-only rounded-full bg-white px-[16px] py-[10px] text-[0.8125rem] font-medium text-black outline-none focus:not-sr-only focus:absolute focus:top-[12px] focus:left-[18px] focus:z-30 focus:px-[16px] focus:py-[10px]"
      >
        Skip to the page
      </a>
      <Link
        href="/"
        aria-label="Spine, home"
        className="flex shrink-0 items-center gap-[10px] rounded-[11px] outline-none xl:w-[142px] focus-visible:ring-3 focus-visible:ring-white/60"
      >
        <span aria-hidden className="flex size-[36px] items-center justify-center rounded-[11px] bg-white text-black">
          <SpineLogo className="size-[18px]" />
        </span>
        <span className="hidden text-[1.0625rem] font-semibold xl:inline">Spine</span>
      </Link>
      <nav ref={nav} aria-label="Main" className="relative mx-auto flex min-w-0 items-center xl:gap-[6px]">
        {MENU.filter((m) => owner || !m.ownerOnly).map((m) => {
          const on = m.href === active;
          return (
            <Link
              key={m.href}
              href={m.href}
              aria-current={on ? "page" : undefined}
              className={cn(
                "dk-nav relative flex h-[40px] items-center gap-[6px] rounded-full px-[9px] text-[0.8125rem] font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-white/60 xl:gap-[8px] xl:px-[14px] [&_svg]:size-[18px] [&_svg]:shrink-0",
                on ? "text-white" : "text-white/70 hover:bg-white/12 hover:text-white",
              )}
            >
              {m.icon}
              {m.label}
              {/* First HTML only: in its place until the sliding one below is measured. */}
              {on && !at ? <Notch className="absolute top-full left-1/2 w-[calc(100%+64px)] -translate-x-1/2" /> : null}
            </Link>
          );
        })}
        {at ? (
          <span
            aria-hidden
            className="dk-notch-at pointer-events-none absolute top-full left-0"
            data-slide={at.slide ? "" : undefined}
            data-off={active ? undefined : ""}
            style={{ width: at.w, transform: `translateX(${at.x}px)` }}
          >
            <Notch className="w-full" />
          </span>
        ) : null}
      </nav>
      <ComingToggle />
    </header>
  );
}

/** Opens and closes the "Coming up" column. The number: what waits for you now. As wide as the logo, so the menu is in the middle. */
function ComingToggle() {
  const { data, side, toggleSide } = useDesk();
  const now = (data?.due?.length ?? 0) + (data?.balances?.items ?? []).filter((b) => b.urgency === "RED").length;
  return (
    <span className="dk-coming-toggle flex shrink-0 justify-end xl:w-[142px]">
      <button
        type="button"
        id="coming-up-toggle"
        data-testid="coming-up-toggle"
        aria-expanded={side}
        aria-controls="coming-up"
        aria-label={`Coming up${now ? `, ${now} waiting` : ""}`}
        title={side ? "Close Coming up" : "Open Coming up"}
        onClick={toggleSide}
        className={cn(
          "relative flex h-[40px] items-center gap-[8px] rounded-full px-[11px] text-[0.8125rem] font-medium whitespace-nowrap outline-none transition-colors focus-visible:ring-3 focus-visible:ring-white/60 xl:px-[14px] [&_svg]:size-[18px]",
          side ? "bg-white text-black" : "bg-white/12 text-white hover:bg-white/20",
        )}
      >
        <IconCalendar aria-hidden />
        <span className="hidden xl:inline">Coming up</span>
        {now ? (
          <span
            aria-hidden
            className="absolute -top-[4px] -right-[4px] flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-(--sp-card-front) px-1 text-[10px] font-semibold text-white"
          >
            {now}
          </span>
        ) : null}
      </button>
    </span>
  );
}

/** The notch: the work area rises under the current page. */
function Notch({ className }: { className: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 140 12"
      preserveAspectRatio="none"
      className={cn("dk-notch pointer-events-none", className)}
    >
      <path d="M0 12 C 18 12 16 0 34 0 H 106 C 124 0 122 12 140 12 Z" fill="var(--dk-work)" />
    </svg>
  );
}

/** How far the notch reaches past the menu item, on each side. */
const NOTCH_OUT = 32;

/**
 * Where the notch is. It slides from page to page (`slide`; desktop.css has the motion). When only
 * the window or the text size changes, or it comes back from a page that is not in the menu
 * (Alerts), it goes straight to its place.
 */
function useNotch(active: string | null) {
  const nav = useRef<HTMLElement>(null);
  const [at, setAt] = useState<{ x: number; w: number; slide: boolean } | null>(null);
  const before = useRef<string | null>(null);

  const measure = useCallback((slide: boolean) => {
    const a = nav.current?.querySelector<HTMLElement>("a[aria-current=page]");
    if (!a || !a.offsetWidth) return; // not in the menu, or the phone layout
    const x = a.offsetLeft - NOTCH_OUT;
    const w = a.offsetWidth + 2 * NOTCH_OUT;
    // Same place: keep the old value, or a running slide would stop.
    setAt((old) => (old && old.x === x && old.w === w ? old : { x, w, slide }));
  }, []);

  useLayoutEffect(() => {
    measure(before.current !== null);
    before.current = active;
  }, [active, measure]);

  useLayoutEffect(() => {
    const el = nav.current;
    if (!el) return;
    const seen = new ResizeObserver(() => measure(false));
    seen.observe(el);
    return () => seen.disconnect();
  }, [measure]);

  return { nav, at };
}

/** Desktop only: your account (picture + menu), under the bell on the left edge. */
export function DeskAccount({ user }: { user: CurrentUser }) {
  const top = bellTop(usePathname()) + 44 + 12;
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const name = displayName(user);
  return (
    <>
      <ActionMenu
        align="start"
        side="right"
        trigger={
          <button
            type="button"
            aria-label={`Your account: ${name}`}
            data-testid="desk-user-menu"
            title="Your account"
            style={{ top }}
            className="dk-chrome fixed left-[39px] z-10 hidden size-[44px] items-center justify-center rounded-full bg-(--sp-panel) outline-none hover:bg-(--sp-soft) focus-visible:ring-3 focus-visible:ring-(--sp-ring) lg:flex"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- small local SVG */}
            <img
              src={avatarDataUri(seedOf(user))}
              alt=""
              className="size-[38px] rounded-full bg-white"
              draggable={false}
            />
          </button>
        }
      >
        <div className="px-[12px] pt-[10px] pb-[8px]">
          <p className="max-w-[240px] truncate text-[0.8125rem] leading-snug font-medium">{name}</p>
          <p className="max-w-[240px] truncate text-[0.6875rem] leading-snug text-(--sp-text-muted)">{user.email}</p>
        </div>
        <ActionMenuItem icon={<IconUser aria-hidden />} onClick={() => router.push("/settings/account")}>
          My account
        </ActionMenuItem>
        <ActionMenuItem
          icon={<NotificationBing variant="Bulk" color="currentColor" aria-hidden />}
          onClick={() => router.push("/settings/notifications")}
        >
          Notifications
        </ActionMenuItem>
        <ActionMenuItem icon={<IconLock aria-hidden />} onClick={() => router.push("/settings/security")}>
          Security
        </ActionMenuItem>
        <ActionMenuItem icon={<IconPalette aria-hidden />} onClick={() => router.push("/settings/preferences")}>
          Preferences
        </ActionMenuItem>
        <ActionMenuItem icon={<IconRestore aria-hidden />} onClick={() => window.location.reload()}>
          Refresh the page
        </ActionMenuItem>
        <ActionMenuItem icon={<IconLogout aria-hidden />} danger onClick={() => setLeaving(true)}>
          Log out
        </ActionMenuItem>
      </ActionMenu>
      <LogoutDialog open={leaving} onOpenChange={setLeaving} />
    </>
  );
}
