"use client";

import { usePathname } from "next/navigation";
import { NotificationBing } from "iconsax-react";
import { Rail } from "@/components/desktop/rail";
import { IconLock, IconPalette, IconUser, PageHeader } from "@/components/spine-ui";

export const SETTINGS_TABS = [
  { value: "/settings/account", label: "My account", text: "Your name, picture and sign-ins", icon: <IconUser /> },
  { value: "/settings/notifications", label: "Notifications", text: "Alerts on this computer", icon: <NotificationBing variant="Bulk" color="currentColor" aria-hidden /> },
  { value: "/settings/security", label: "Security", text: "Password, Face ID and fingerprint", icon: <IconLock /> },
  { value: "/settings/preferences", label: "Preferences", text: "Changes show right away and are saved", icon: <IconPalette /> },
];

/** The tab of a settings address. /settings itself shows My account on desktop. */
export const settingsTab = (path: string) => SETTINGS_TABS.find((t) => path === t.value) ?? SETTINGS_TABS[0];

/** Desktop only: title of all settings pages, and their tabs as icons on the left edge (like Admin). A phone has the list (/settings) and a back button on each page. */
export function SettingsTop({ path }: { path?: string }) {
  const pathname = usePathname();
  const tab = settingsTab(path ?? pathname);
  return (
    <>
      <PageHeader title="Settings" subtitle={tab.text} className="hidden lg:flex" />
      <Rail label="Settings" value={tab.value} items={SETTINGS_TABS.map(({ value, label, icon }) => ({ value, label, icon, href: value }))} />
    </>
  );
}
