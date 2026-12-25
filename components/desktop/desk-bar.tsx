"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NotificationBing } from "iconsax-react";
import {
  IconAdmin,
  IconChevronDown,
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

/** Desktop only: the black top bar. Logo, the menu (names always shown), your account. */
export function DeskBar({ user, owner }: { user: CurrentUser; owner: boolean }) {
  const path = useShownPath();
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
        className="flex shrink-0 items-center gap-[10px] rounded-[11px] outline-none focus-visible:ring-3 focus-visible:ring-white/60"
      >
        <span aria-hidden className="flex size-[36px] items-center justify-center rounded-[11px] bg-white text-black">
          <SpineLogo className="size-[18px]" />
        </span>
        <span className="hidden text-[1.0625rem] font-semibold xl:inline">Spine</span>
      </Link>
      <nav aria-label="Main" className="mx-auto flex min-w-0 items-center xl:gap-[6px]">
        {MENU.filter((m) => owner || !m.ownerOnly).map((m) => {
          const on = m.on(path);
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
              {/* The notch: the work area rises under the current page. */}
              {on ? (
                <svg
                  aria-hidden
                  viewBox="0 0 140 12"
                  preserveAspectRatio="none"
                  className="dk-notch pointer-events-none absolute top-full left-1/2 -translate-x-1/2"
                >
                  <path d="M0 12 C 18 12 16 0 34 0 H 106 C 124 0 122 12 140 12 Z" fill="var(--dk-work)" />
                </svg>
              ) : null}
            </Link>
          );
        })}
      </nav>
      <UserMenu user={user} />
    </header>
  );
}

function UserMenu({ user }: { user: CurrentUser }) {
  const router = useRouter();
  const [leaving, setLeaving] = useState(false);
  const name = displayName(user);
  return (
    <>
      <ActionMenu
        trigger={
          <button
            type="button"
            aria-label={`Your account: ${name}`}
            data-testid="desk-user-menu"
            className="flex shrink-0 items-center gap-[8px] rounded-full p-[4px] outline-none hover:bg-white/12 focus-visible:ring-3 focus-visible:ring-white/60"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- small local SVG */}
            <img
              src={avatarDataUri(seedOf(user))}
              alt=""
              className="size-[36px] rounded-full bg-white"
              draggable={false}
            />
            <IconChevronDown aria-hidden className="mr-[4px] size-[16px] text-white/80 max-xl:hidden" />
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
