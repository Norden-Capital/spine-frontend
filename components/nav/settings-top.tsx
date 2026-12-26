"use client";

import { usePathname } from "next/navigation";
import { PageHeader, Segmented } from "@/components/spine-ui";

export const SETTINGS_TABS = [
  { value: "/settings/account", label: "My account", text: "Your name, picture and sign-ins" },
  { value: "/settings/notifications", label: "Notifications", text: "Alerts on this computer" },
  { value: "/settings/security", label: "Security", text: "Password, Face ID and fingerprint" },
  { value: "/settings/preferences", label: "Preferences", text: "Changes show right away and are saved" },
];

/** The tab of a settings address. /settings itself shows My account on desktop. */
export const settingsTab = (path: string) => SETTINGS_TABS.find((t) => path === t.value) ?? SETTINGS_TABS[0];

/** Desktop only: title and tabs of all settings pages. A phone has the list (/settings) and a back button on each page. */
export function SettingsTop({ path }: { path?: string }) {
  const pathname = usePathname();
  const tab = settingsTab(path ?? pathname);
  return (
    <>
      <PageHeader title="Settings" subtitle={tab.text} className="hidden lg:flex" />
      <Segmented
        className="dk-center dk-center-wide hidden lg:flex"
        label="Settings"
        value={tab.value}
        items={SETTINGS_TABS.map((t) => ({ value: t.value, label: t.label, href: t.value }))}
      />
    </>
  );
}
