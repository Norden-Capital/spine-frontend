import type { Metadata } from "next";
import { getDateSettings } from "@/lib/prefs-server";
import { PageHeader } from "@/components/spine-ui";
import { AccountSections } from "@/components/settings/account-sections";
import { getMe } from "@/components/settings/settings-data";
import { SettingsProfile } from "@/components/settings/settings-profile";

export const metadata: Metadata = { title: "My account" };

// Blocks on the server on purpose (session data), so nothing flashes.
export const instant = false;

export default async function AccountPage() {
  const [me, dates] = await Promise.all([getMe("/settings/account"), getDateSettings()]);

  return (
    <>
      <div className="contents lg:hidden">
        <PageHeader back={{ href: "/settings", label: "Back to settings" }} title="My account" />
        {me ? <SettingsProfile me={me} dates={dates} /> : null}
      </div>
      <AccountSections me={me} dates={dates} />
    </>
  );
}
