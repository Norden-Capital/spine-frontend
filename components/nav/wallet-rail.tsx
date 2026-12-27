"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Rail, type Pill } from "@/components/desktop/rail";
import { IconCalendarRepeat, IconCategories, IconExpenses, IconGoal, IconSavings, IconWallet } from "@/components/spine-ui";

const SECTIONS = [
  { value: "/wallet", label: "Wallet", icon: <IconWallet /> },
  { value: "/wallet/transactions", label: "Transactions", icon: <IconExpenses /> },
  { value: "/wallet/budgets", label: "Budgets", icon: <IconSavings /> },
  { value: "/wallet/goals", label: "Goals", icon: <IconGoal /> },
  { value: "/wallet/recurring", label: "Recurring", icon: <IconCalendarRepeat /> },
  { value: "/wallet/categories", label: "Categories", icon: <IconCategories /> },
];

/** The sections of the wallet as icons (desktop, left edge). */
export function walletPill(path: string): Pill {
  const on = SECTIONS.find((s) => path === s.value || (s.value !== "/wallet" && path.startsWith(`${s.value}/`)));
  return { label: "Wallet", value: on?.value ?? "/wallet", items: SECTIONS.map((s) => ({ ...s, href: s.value })) };
}

/** Desktop only. Also on the loading page (with `path`), so the icons never blink. */
export function WalletRail({ path, below }: { path?: string; below?: ReactNode }) {
  const here = usePathname();
  return <Rail {...walletPill(path ?? here)} below={below} />;
}
