"use client";

import { PageEmpty } from "@/components/nav/page-empty";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { BatteryEmpty, EmptyWalletTime } from "iconsax-react";
import { IconBell, IconCalendarRepeat, IconLock, IconOffice, IconRepeat, IconSuccess, IconWarning } from "@/components/spine-ui";
import { BulkIcon } from "@/components/balances/balance-parts";
import { api, errorMessage } from "@/lib/api";
import type { Alert } from "@/lib/alerts-server";
import { useDates } from "@/components/prefs/prefs-provider";
import { AlertRow, DueBadge, SectionCard, SpButton, type AlertTone } from "@/components/spine-ui";
import { todayIn, type DateFormat } from "@/lib/prefs";
import { dueState } from "@/lib/repeat-schedule";

export const ALERT_ICONS: Record<string, React.ReactNode> = {
  BUDGET_80: <IconWarning aria-hidden />,
  BUDGET_100: <IconWarning aria-hidden />,
  RECURRING_CREATED: <IconRepeat aria-hidden />,
  RECURRING_DUE_TOMORROW: <IconCalendarRepeat aria-hidden />,
  // Company repeat expense due: link "/recurring/due/<occurrenceId>".
  COMPANY_RECURRING_DUE: <IconCalendarRepeat aria-hidden />,
  // Company balances: link "/balances/<id>".
  BALANCE_EMPTY: <BulkIcon icon={BatteryEmpty} />,
  BALANCE_LOW: <IconWarning aria-hidden />,
  BALANCE_SOON: <BulkIcon icon={EmptyWalletTime} />,
};

export const ALERT_TONES: Record<string, AlertTone> = {
  BUDGET_80: "warning",
  BUDGET_100: "danger",
  RECURRING_CREATED: "success",
  RECURRING_DUE_TOMORROW: "info",
  COMPANY_RECURRING_DUE: "warning",
  BALANCE_EMPTY: "danger",
  BALANCE_LOW: "danger",
  BALANCE_SOON: "warning",
};

/** Company or private: the backend's `scope`, else guessed from the kind (older alerts). */
export const scopeOf = (a: Alert): "COMPANY" | "PRIVATE" =>
  a.scope ?? (a.kind.startsWith("COMPANY_") || a.kind.startsWith("BALANCE_") ? "COMPANY" : "PRIVATE");

/** COMPANY_RECURRING_DUE body: "USD 1200.00 · due 2026-11-12. Tap to add it…" → "2026-11-12". */
const dueDateOf = (a: Alert) =>
  a.kind === "COMPANY_RECURRING_DUE" ? (/\bdue (\d{4}-\d{2}-\d{2})\b/.exec(a.body ?? "")?.[1] ?? null) : null;

/** Unread repeat-expense reminder: how urgent it is (read = done, skipped or seen). */
export function alertDue(a: Alert, today: string, dateFormat: DateFormat) {
  const date = a.read ? null : dueDateOf(a);
  return date ? dueState(date, today, { dateFormat }) : null;
}

/** Only links inside the app (the backend sends a path hint). */
export const safeLink = (link: string | null) => (link && link.startsWith("/") && !link.startsWith("//") ? link : null);

/** Alerts, newest first. Tap = mark read + open the item. "Mark all read". */
export function AlertsList({ items, unread }: { items: Alert[]; unread: number }) {
  const router = useRouter();
  const dates = useDates();
  const [list, setList] = useState(items);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const count = list.filter((a) => !a.read).length;
  const today = todayIn(dates.settings.zone);

  /** The row is a link; tapping it also marks the alert read. */
  async function markRead(a: Alert) {
    if (a.read) return;
    setList((l) => l.map((x) => (x.id === a.id ? { ...x, read: true } : x)));
    try {
      await api(`/alerts/${encodeURIComponent(a.id)}/read`, { method: "POST" });
      router.refresh();
    } catch {
      // Not important enough to stop the user.
    }
  }

  async function readAll() {
    setBusy(true);
    setError(null);
    try {
      await api("/alerts/read-all", { method: "POST" });
      setList((l) => l.map((x) => ({ ...x, read: true })));
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="dk-narrow flex flex-col gap-4">
      <div className="sp-page-header flex items-center justify-between gap-[12px]">
        <h1 className="text-[1.375rem] leading-snug font-medium text-(--sp-text)">Alerts</h1>
        {(count > 0 || unread > 0) && (
          <SpButton
            variant="secondary"
            size="md"
            icon={<IconSuccess aria-hidden />}
            onClick={() => void readAll()}
            disabled={busy}
          >
            Mark all read
          </SpButton>
        )}
      </div>
      {error && (
        <p role="alert" className="px-[4px] text-[0.8125rem] leading-snug text-(--sp-danger)">
          {error}
        </p>
      )}
      {list.length === 0 ? (
        <PageEmpty icon={<IconBell />} title="No alerts" text="Company and private alerts show here: balances, repeat expenses and budgets." />
      ) : (
        <SectionCard title="Latest">
          <ul className="flex flex-col">
            {list.map((a) => {
              const due = alertDue(a, today, dates.settings.dateFormat);
              return (
              <li key={a.id} onClick={() => void markRead(a)}>
                <AlertRow
                  icon={ALERT_ICONS[a.kind] ?? <IconBell aria-hidden />}
                  tone={ALERT_TONES[a.kind] ?? "info"}
                  title={a.title}
                  titleIcon={<ScopeIcon scope={scopeOf(a)} />}
                  // The backend writes days as 2026-11-14: show them in the user's date format.
                  message={a.body ? a.body.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (d) => dates.day(d)) : undefined}
                  time={dates.dateTime(a.createdAt)}
                  unread={!a.read}
                  href={safeLink(a.link) ?? "/alerts"}
                />
                {/* Under the row: the scope for screen readers (the icon is decorative), then how urgent. */}
                <div className={due ? "-mt-[2px] flex items-center pb-[8px] pl-[57.8px]" : undefined}>
                  <span className="sr-only">{scopeOf(a) === "COMPANY" ? "Company alert" : "Private alert"}</span>
                  {due && (
                    <span data-testid="alert-due-badge">
                      <DueBadge state={due.state} label={due.label} />
                    </span>
                  )}
                </div>
              </li>
              );
            })}
          </ul>
        </SectionCard>
      )}
    </div>
  );
}

/** Company (building) or Private (lock): a small gray icon before the title. */
export function ScopeIcon({ scope }: { scope: "COMPANY" | "PRIVATE" }) {
  return (
    <span data-testid="alert-scope" data-scope={scope} className="inline-flex">
      {scope === "COMPANY" ? <IconOffice aria-hidden /> : <IconLock aria-hidden />}
    </span>
  );
}
