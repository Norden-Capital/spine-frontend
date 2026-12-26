"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DueBadge, IconBell, IconCloseGlyph, IconSuccess } from "@/components/spine-ui";
import { ALERT_ICONS, ALERT_TONES, alertDue, safeLink, scopeOf, ScopeIcon } from "@/components/alerts/alerts-list";
import { useDates } from "@/components/prefs/prefs-provider";
import { AlertsGate } from "@/components/push/alerts-gate";
import { api, errorMessage } from "@/lib/api";
import type { Alert, AlertList } from "@/lib/alerts-server";
import { todayIn } from "@/lib/prefs";
import { cn } from "@/lib/utils";
import { Tip } from "@/components/ui/tip";
import { useDesk } from "./desk-data";
import { useDesktop } from "./use-desktop";

const SPOT = {
  info: "bg-(--sp-soft) text-(--sp-text)",
  success: "bg-(--sp-soft) text-(--sp-text)",
  warning: "bg-(--dk-in) text-(--dk-ink)",
  danger: "bg-(--dk-out) text-(--dk-ink)",
} as const;

/** Desktop only: your alerts in the right column, like "Coming up". The bell in the top bar opens and closes it. */
export function DeskAlerts({ unread }: { unread: number }) {
  const { side, setSide } = useDesk();
  const open = side === "alerts";
  return (
    <aside
      id="desk-alerts"
      aria-label="Alerts"
      data-testid="desk-alerts"
      data-open={open ? "" : undefined}
      inert={!open}
      className="dk-chrome dk-coming hidden shrink-0 overflow-hidden bg-(--dk-side) lg:block"
    >
      <div className="dk-side-scroll flex h-full w-(--dk-side-open) flex-col gap-[12px] pt-[22px] pb-[22px] pl-[18px]">
        {/* Only while it is open: it asks the server each time, so the list is never old. */}
        {open ? <Sheet unread={unread} close={() => setSide(null)} /> : null}
      </div>
    </aside>
  );
}

function Sheet({ unread, close }: { unread: number; close: () => void }) {
  const router = useRouter();
  const [list, setList] = useState<Alert[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      api<AlertList>("/alerts").then(
        (res) => {
          setList(res.items);
          setError(null);
        },
        (err) => setError(errorMessage(err)),
      ),
    [],
  );
  // `unread` changes when the server has new alerts.
  useEffect(() => {
    void load();
  }, [load, unread]);

  function markRead(a: Alert) {
    if (a.read) return;
    setList((l) => l && l.map((x) => (x.id === a.id ? { ...x, read: true } : x)));
    api(`/alerts/${encodeURIComponent(a.id)}/read`, { method: "POST" }).then(
      () => router.refresh(),
      () => undefined, // not important enough to stop the user
    );
  }

  async function readAll() {
    setBusy(true);
    try {
      await api("/alerts/read-all", { method: "POST" });
      setList((l) => l && l.map((x) => ({ ...x, read: true })));
      setError(null);
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="flex min-h-[44px] items-center gap-[8px]">
        <h2 className="mr-auto text-[1.5rem] leading-snug font-medium text-(--sp-text)">Alerts</h2>
        {list?.some((a) => !a.read) ? (
          <button
            type="button"
            onClick={() => void readAll()}
            disabled={busy}
            className="flex h-[36px] items-center gap-[6px] rounded-full bg-(--sp-panel) px-[12px] text-[0.75rem] font-medium text-(--sp-text) outline-none hover:bg-(--dk-hover) focus-visible:ring-3 focus-visible:ring-(--sp-ring) disabled:opacity-60 [&_svg]:size-[14px]"
          >
            <IconSuccess aria-hidden />
            Read all
          </button>
        ) : null}
        <Tip label={"Close"} side="bottom">
<button
          type="button"
          aria-label="Close Alerts"
          
          onClick={() => {
            close();
            document.getElementById("desk-bell")?.focus();
          }}
          className="flex size-[36px] shrink-0 items-center justify-center rounded-full bg-(--sp-panel) text-(--sp-text) outline-none hover:bg-(--dk-hover) focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&_svg]:size-[12px]"
        >
          <IconCloseGlyph aria-hidden />
        </button>
</Tip>
      </div>

      {/* The same rule as on the phone: with notifications off on this device, only the "turn on" screen. */}
      <AlertsGate unread={unread} title={null}>
        {error ? (
          <div role="alert" className="rounded-[18px] bg-(--sp-panel) px-[14px] py-[12px] text-[0.75rem] leading-snug">
            <p className="text-(--sp-danger)">{error}</p>
            <button
              type="button"
              onClick={() => void load()}
              className="mt-[4px] min-h-[32px] rounded-full font-medium text-(--sp-text) underline underline-offset-3 outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
            >
              Try again
            </button>
          </div>
        ) : null}
        {list ? (
          list.length ? (
            <ul className="flex flex-col gap-[8px]">
              {list.map((a) => (
                <li key={a.id}>
                  <Card a={a} onOpen={() => markRead(a)} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="rounded-[18px] bg-(--sp-panel) px-[14px] py-[14px] text-[0.75rem] leading-snug text-(--sp-text-muted)">
              No alerts. Balances, repeat expenses and budgets show here.
            </p>
          )
        ) : error ? null : (
          <div role="status" aria-label="Loading" className="flex flex-col gap-[8px]">
            {[78, 78, 78, 78].map((h, i) => (
              <span
                key={i}
                className="block animate-pulse rounded-[18px] bg-(--sp-text)/6 motion-reduce:animate-none"
                style={{ height: h }}
              />
            ))}
          </div>
        )}
      </AlertsGate>
    </>
  );
}

const CARD =
  "flex w-full items-start gap-[10px] rounded-[18px] bg-(--sp-panel) p-[12px] text-left text-(--sp-text) outline-none transition-colors hover:bg-(--dk-hover-card) focus-visible:ring-3 focus-visible:ring-(--sp-ring)";

function Card({ a, onOpen }: { a: Alert; onOpen: () => void }) {
  const dates = useDates();
  const due = alertDue(a, todayIn(dates.settings.zone), dates.settings.dateFormat);
  const link = safeLink(a.link);
  const body: ReactNode = (
    <>
      <span
        aria-hidden
        className={cn(
          "flex size-[34px] shrink-0 items-center justify-center rounded-full [&_svg]:size-[16px]",
          SPOT[ALERT_TONES[a.kind] ?? "info"],
        )}
      >
        {ALERT_ICONS[a.kind] ?? <IconBell />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start gap-[8px] text-[0.8125rem] leading-snug font-medium">
          <span className="min-w-0 flex-1">{a.title}</span>
          {a.read ? null : (
            <span role="img" aria-label="Unread" className="mt-[5px] size-[8px] shrink-0 rounded-full bg-(--sp-card-front)" />
          )}
        </span>
        {a.body ? (
          <span className="mt-[2px] block text-[0.6875rem] leading-snug text-(--sp-text-muted)">
            {a.body.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (d) => dates.day(d))}
          </span>
        ) : null}
        <span className="mt-[6px] flex flex-wrap items-center gap-x-[8px] gap-y-[2px] text-[0.6875rem] leading-snug text-(--sp-text-muted) [&_svg]:size-[12px]!">
          <ScopeIcon scope={scopeOf(a)} />
          <span className="sr-only">{scopeOf(a) === "COMPANY" ? "Company alert" : "Private alert"}</span>
          {dates.dateTime(a.createdAt)}
          {due ? <DueBadge state={due.state} label={due.label} /> : null}
        </span>
      </span>
    </>
  );
  return link ? (
    <Link href={link} onClick={onOpen} className={CARD}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onOpen} className={CARD}>
      {body}
    </button>
  );
}

/** The address /alerts on desktop (an old link, a typed address): alerts are not a page there, so Home with the sheet open. */
export function AlertsAddress() {
  const desktop = useDesktop();
  const router = useRouter();
  const { setSide } = useDesk();
  useEffect(() => {
    if (!desktop) return;
    setSide("alerts");
    router.replace("/");
  }, [desktop, router, setSide]);
  return null;
}
