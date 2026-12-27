import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { backendGet } from "@/lib/auth";
import { displayName, type AdminUser } from "@/lib/auth-types";
import { roleLabel } from "@/lib/roles";
import { formatDate, formatDateTime, todayIn } from "@/lib/prefs";
import { getDateSettings } from "@/lib/prefs-server";
import { InfoList, PageHeader, ProfileHero } from "@/components/spine-ui";
import { RoleBadge, StatusBadge } from "@/components/admin/user-badges";
import { UserDetailActions } from "@/components/admin/user-detail-actions";
import { monthYear } from "@/components/settings/settings-data";
import { STATUS } from "@/components/settings/settings-profile";
import { UserSignIns } from "./sign-ins";
import { TipText } from "@/components/ui/tip";
import { UserAvatar } from "@/components/nav/user-avatar";
import { seedOf } from "@/lib/avatar";

export const metadata: Metadata = { title: "User" };

// Blocks on the server on purpose (session + URL data), so nothing flashes.
export const instant = false;

// One user: details, their sign-ins and actions (if I may manage them).
// The backend answers 404 for a user I am not allowed to see.
export default async function UserPage({ params }: PageProps<"/admin/users/[id]">) {
  const { id } = await params;
  const path = `/admin/users/${encodeURIComponent(id)}`;
  const [res, dates] = await Promise.all([backendGet(path), getDateSettings()]);
  if (res.status === 401) redirect(`/login?next=${encodeURIComponent(path)}`);
  if (res.status === 403) notFound(); // not the owner: the Admin area does not exist
  if (res.status === 404 || res.status === 400) notFound();
  if (!res.ok) throw new Error(`Loading user failed (${res.status})`);
  const user = (await res.json()) as AdminUser;
  const name = displayName(user);

  return (
    <div className="dk-fit dk-fit-col flex flex-col gap-[16px]">
      <PageHeader
        deskBack={{ href: "/admin/users", label: "Back to users" }}
        back={{ href: "/admin/users", label: "Back to users" }}
        title={name}
        subtitle={name !== user.email ? user.email : undefined}
      />
      {/* Desktop, like My account: the person on the left, one panel with rows on the right. A phone: one column. */}
      <div className="dk-rep-box dk-rep-left contents lg:block">
      <div className="dk-rep-grid contents">
      <div className="dk-rep-side contents lg:flex lg:flex-col lg:gap-[14px]">
      <div className="relative hidden lg:block">
        <ProfileHero
          name={name}
          email={user.email}
          role={roleLabel(user.role)}
          status={STATUS[user.status] ?? user.status}
          since={`Since ${monthYear(user.createdAt, dates.zone)}`}
        />
        <UserAvatar
          seed={seedOf(user)}
          size={64}
          className={`absolute top-[40px] left-[17px] ${user.status === "DISABLED" ? "opacity-50" : ""}`}
        />
      </div>
      <div className="flex items-center gap-[12px] px-[2px] lg:hidden">
        <UserAvatar seed={seedOf(user)} size={64} className={user.status === "DISABLED" ? "opacity-50" : undefined} />
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-[6px]">
          <RoleBadge role={user.role} />
          <StatusBadge status={user.status} />
        </div>
      </div>

      <InfoList
        className="dk-rep-fill"
        rows={[
          { label: "Email", value: <TipText text={user.email} /> },
          { label: "Role", value: roleLabel(user.role) },
          { label: "Created", value: formatDate(user.createdAt, dates) },
          { label: "Last login", value: user.lastLoginAt ? formatDateTime(user.lastLoginAt, dates) : "Never" },
        ]}
      />

      </div>
      <div className="dk-table dk-rep-table dk-set dk-set-user contents lg:block">
        <UserSignIns path={`${path}/sign-ins`} today={todayIn(dates.zone)} />

        <UserDetailActions user={user} />
      </div>
      </div>
      </div>
    </div>
  );
}
