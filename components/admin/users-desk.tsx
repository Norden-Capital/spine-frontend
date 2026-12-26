"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { IconUserAdd, SpButton } from "@/components/spine-ui";
import { RoleBadge, StatusBadge } from "@/components/admin/user-badges";
import { UserAvatar } from "@/components/nav/user-avatar";
import { useDates } from "@/components/prefs/prefs-provider";
import { seedOf } from "@/lib/avatar";
import { displayName, type AdminUser } from "@/lib/auth-types";
import { cn } from "@/lib/utils";

const NOTE = "text-[0.75rem] leading-snug text-(--sp-text-muted)";

/** Desktop only: the people. Left: everyone (a click opens the person). Right: how many, and who was here last. */
export function UsersDesk({
  users,
  shown,
  search,
  onInvite,
}: {
  users: AdminUser[];
  /** What the search leaves. */
  shown: AdminUser[];
  search: ReactNode;
  onInvite: () => void;
}) {
  const dates = useDates();
  const count = (status: AdminUser["status"]) => users.filter((u) => u.status === status).length;
  const last = users
    .filter((u) => u.lastLoginAt)
    .sort((a, b) => b.lastLoginAt!.localeCompare(a.lastLoginAt!))
    .slice(0, 8);
  const facts: [string, number][] = [
    ["Active", count("ACTIVE")],
    ["Invited", count("INVITED")],
    ["Disabled", count("DISABLED")],
  ];
  return (
    <div className="dk-rep-box hidden lg:block" data-testid="users-desk">
      <div className="dk-rep-grid">
        <div className="dk-table dk-rep-table">
          <div className="sticky top-0 z-[1] flex items-center gap-[10px] bg-(--sp-panel) px-[10px] pt-[14px] pb-[10px]">
            <h2 className="mr-auto text-[1.0625rem] leading-snug font-medium text-(--sp-text)">People</h2>
            <div className="w-[220px]">{search}</div>
          </div>
          {shown.length === 0 ? <p className={cn(NOTE, "px-[10px] py-[14px]")}>No user matches your search.</p> : null}
          <ul>
            {shown.map((u) => {
              const name = displayName(u);
              const off = u.status === "DISABLED";
              return (
                <li key={u.id}>
                  <Link
                    href={`/admin/users/${encodeURIComponent(u.id)}`}
                    className={cn(
                      "dk-user-row rounded-[18px] outline-none hover:bg-(--sp-soft) focus-visible:ring-3 focus-visible:ring-(--sp-ring) focus-visible:ring-inset",
                      off && "opacity-60",
                    )}
                  >
                    <UserAvatar seed={seedOf(u)} size={38} />
                    <span className="min-w-0">
                      <span className="block truncate text-[0.875rem] leading-snug font-medium text-(--sp-text)">{name}</span>
                      {name !== u.email ? <span className={cn(NOTE, "block truncate")}>{u.email}</span> : null}
                    </span>
                    <span className="dk-user-more">
                      <RoleBadge role={u.role} />
                    </span>
                    <span>
                      <StatusBadge status={u.status} />
                    </span>
                    <span className="dk-user-more text-right">
                      <span className={cn(NOTE, "block")}>Last login</span>
                      <span className="block text-[0.75rem] leading-snug whitespace-nowrap text-(--sp-text)">
                        {u.lastLoginAt ? dates.dateTime(u.lastLoginAt) : "Never"}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="dk-rep-side flex flex-col gap-[14px]">
          <section className="rounded-[26px] bg-(--sp-card-front) px-[18px] py-[16px] text-white">
            <p className="text-[0.75rem] leading-snug text-white/80">Your team</p>
            <p className="mt-[2px] text-[1.875rem] leading-tight font-semibold tabular-nums">
              {users.length}{" "}
              <span className="text-[0.8125rem] font-normal text-white/80">{users.length === 1 ? "member" : "members"}</span>
            </p>
            <dl className="mt-[12px] flex gap-[22px] border-t border-white/25 pt-[10px]">
              {facts.map(([k, n]) => (
                <div key={k}>
                  <dt className="text-[0.6875rem] leading-snug text-white/80">{k}</dt>
                  <dd className="text-[0.9375rem] leading-snug font-semibold tabular-nums">{n}</dd>
                </div>
              ))}
            </dl>
          </section>
          <section className="rounded-[24px] bg-(--dk-in) p-[16px] text-(--dk-ink)">
            <h2 className="text-[0.9375rem] leading-snug font-medium">Invite someone</h2>
            <p className="mt-[2px] mb-[12px] text-[0.75rem] leading-snug text-(--dk-ink-2)">
              They get an email to set a password and join as a Member.
            </p>
            <SpButton icon={<IconUserAdd />} className="w-full" onClick={onInvite}>
              Invite
            </SpButton>
          </section>
          <section className="dk-rep-fill rounded-[24px] bg-(--sp-panel) p-[14px]">
            <h2 className="mb-[8px] text-[0.9375rem] leading-snug font-medium text-(--sp-text)">Last logins</h2>
            {last.length === 0 ? <p className={NOTE}>Nobody logged in yet.</p> : null}
            <ul className="flex flex-col gap-[10px]">
              {last.map((u) => (
                <li key={u.id} className="flex items-center gap-[10px]">
                  <UserAvatar seed={seedOf(u)} size={30} />
                  <span className="min-w-0 flex-1 truncate text-[0.8125rem] text-(--sp-text)">{displayName(u)}</span>
                  <span className={cn(NOTE, "whitespace-nowrap")}>{dates.dateTime(u.lastLoginAt)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
