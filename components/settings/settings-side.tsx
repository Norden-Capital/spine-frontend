// Server component, desktop only: you, at the right of every settings page.
import { LogoutButton } from "@/components/auth/logout-button";
import { IconCalendar, IconClock, IconFaceId, IconLogin, IconTile, type IconTileTone } from "@/components/spine-ui";
import { formatDate } from "@/lib/prefs";
import { getDateSettings } from "@/lib/prefs-server";
import { getMe, getPasskeys, getSignInsThisMonth, lastLoginParts } from "./settings-data";
import { ProfileCard } from "./settings-profile";

export async function SettingsSide() {
  const [me, dates, passkeys] = await Promise.all([getMe("/settings"), getDateSettings(), getPasskeys()]);
  const month = await getSignInsThisMonth(dates.zone);
  // lastLoginAt is this session's login (about "now"), so show the one before it.
  const last = me ? (me.previousLoginAt !== undefined ? me.previousLoginAt : me.lastLoginAt) : null;
  const at = last ? lastLoginParts(last, dates) : null;
  // Real data only: what did not load is left out.
  const facts: { icon: React.ReactNode; tone: IconTileTone; name: string; value: string }[] = [];
  if (me) {
    facts.push({ icon: <IconClock />, tone: "sun", name: "Last login", value: at ? `${at.day}, ${at.time}` : "First time" });
  }
  if (month !== null) facts.push({ icon: <IconLogin />, tone: "violet", name: "Sign-ins this month", value: String(month) });
  if (passkeys !== null) facts.push({ icon: <IconFaceId />, tone: "ink", name: "Face ID devices", value: String(passkeys.length) });
  if (me) facts.push({ icon: <IconCalendar />, tone: "sun", name: "Account created", value: formatDate(me.createdAt, dates) });

  return (
    <>
      {me ? <ProfileCard me={me} dates={dates} /> : null}
      <section aria-label="Your account" className="dk-rep-fill flex flex-col rounded-[24px] bg-(--sp-panel) p-[14px]">
        <dl className="flex flex-col gap-[2px]">
          {facts.map((f) => (
            <div key={f.name} className="flex min-h-[40px] items-center gap-[12px]">
              <IconTile tone={f.tone}>{f.icon}</IconTile>
              <dt className="min-w-0 flex-1 truncate text-[0.8125rem] text-(--sp-text)">{f.name}</dt>
              <dd className="text-[0.8125rem] font-medium whitespace-nowrap text-(--sp-text) tabular-nums">{f.value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto pt-[8px]">
          <LogoutButton className="h-[44px]" />
        </div>
      </section>
    </>
  );
}
