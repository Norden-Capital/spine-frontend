// Server component: what "My account" shows under the profile card. The desktop also shows it at /settings.
import type { ReactNode } from "react";
import { IconAdmin, IconCalendar, IconClock, IconSuccess } from "@/components/spine-ui";
import { IconTile, RowGroup, SpBadge, SpPanel, SpRow, type SpBadgeProps } from "@/components/spine-ui";
import type { MyAccount } from "@/lib/auth-types";
import { formatDate, formatDateTime, todayIn, type DateSettings } from "@/lib/prefs";
import { roleLabel } from "@/lib/roles";
import { AccountDetailsForm } from "./account-details-form";
import { STATUS } from "./settings-profile";
import { LoadError, SignInsCard } from "./sign-ins-card";

const STATUS_TONE: Record<string, SpBadgeProps["tone"]> = { ACTIVE: "success", INVITED: "warning", DISABLED: "danger" };

function Value({ children }: { children: ReactNode }) {
  return <span className="shrink-0 text-[0.75rem] font-medium text-(--sp-text)">{children}</span>;
}

export function AccountSections({ me, dates }: { me: MyAccount | null; dates: DateSettings }) {
  return (
    <>
      <SpPanel title="Your details" description="Your name shows on your expenses and comments.">
        {me ? (
          <AccountDetailsForm email={me.email} firstName={me.firstName} lastName={me.lastName} />
        ) : (
          <LoadError what="Your details" />
        )}
      </SpPanel>

      {/* On desktop these facts are in the column at the right (settings-side.tsx). */}
      {me ? (
        <RowGroup title="Account" className="section-phone">
          <SpRow
            leading={<IconTile tone="violet"><IconAdmin /></IconTile>}
            title="Role"
            trailing={<SpBadge tone="accent">{roleLabel(me.role)}</SpBadge>}
            className="pr-[14px]"
          />
          <SpRow
            leading={<IconTile tone="green"><IconSuccess /></IconTile>}
            title="Status"
            trailing={<SpBadge tone={STATUS_TONE[me.status] ?? "neutral"}>{STATUS[me.status] ?? me.status}</SpBadge>}
            className="pr-[14px]"
          />
          <SpRow
            leading={<IconTile tone="sun"><IconCalendar /></IconTile>}
            title="Created"
            trailing={<Value>{formatDate(me.createdAt, dates)}</Value>}
            className="pr-[14px]"
          />
          <SpRow
            leading={<IconTile tone="ink"><IconClock /></IconTile>}
            title="Last login"
            trailing={<Value>{me.lastLoginAt ? formatDateTime(me.lastLoginAt, dates) : "Never"}</Value>}
            className="pr-[14px]"
          />
        </RowGroup>
      ) : (
        <SpPanel title="Account">
          <LoadError what="Your account" />
        </SpPanel>
      )}

      <SignInsCard path="/me/sign-ins" today={todayIn(dates.zone)} variant="activity" />
    </>
  );
}
