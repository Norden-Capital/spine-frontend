import Link from "next/link";
import type { ReactNode } from "react";
import { IconCalendar, IconClock, IconDelete, IconEdit, IconReceipt, IconRestore, SectionCard, SpMoney } from "@/components/spine-ui";
import { TxLogo } from "@/components/expenses/tx-logo";
import { inWords, type Balance, type BalanceCut, type BalanceHistoryItem } from "@/lib/balances-types";
import type { DateFormat } from "@/lib/prefs";
import { daysBetween, shortDay } from "@/lib/repeat-schedule";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";

type Fmt = { today: string; dateFormat?: DateFormat };

/** guessed = a cut from the plan (dashed circle, gray amount); logo = a real top-up with its expense. */
type Row = {
  key: string;
  kind: "next" | "guessed" | "logo" | "plain";
  icon?: ReactNode;
  title: string;
  meta: string;
  amount: ReactNode;
  /** The expense of a recharge or the first top-up. */
  href?: string;
};

/** The expense page (same route as the expense lists). */
const expensePath = (id: string) => `/transactions/${encodeURIComponent(id)}`;

/** The cut's label, or "Cut N" (N in the soonest-first order, like the edit form). */
export const cutName = (c: BalanceCut, i: number) => c.label?.trim() || `Cut ${i + 1}`;

/**
 * The cut a CUTS line is about: by the label or id the backend sends, else the one
 * cut with that amount (only when no other cut has the same amount).
 */
function cutOf(b: Balance, h: BalanceHistoryItem): BalanceCut | null {
  if (h.cutId) return b.cuts.find((c) => c.id === h.cutId) ?? null;
  if (h.each == null) return b.cuts.length === 1 ? b.cuts[0] : null;
  const same = b.cuts.filter((c) => Number(c.amount) === Number(h.each));
  return same.length === 1 ? same[0] : null;
}

/** "−$1.86" / "+$2.00" (black, not an expense or income). */
const signed = (n: number) => `${n < 0 ? "−" : "+"}${formatMoney(Math.abs(n))}`;

/** The faded top row: the soonest cut (the cuts panel lists all of them). */
function nextRow(b: Balance, fmt: Fmt): Row {
  const on = b.cuts.filter((c) => c.nextCut === b.nextCut);
  const label = on.length === 1 ? on[0].label?.trim() : "";
  const days = daysBetween(fmt.today, b.nextCut);
  const when = days <= 0 ? "today" : days === 1 ? "tomorrow" : `in ${inWords(days)}`;
  return {
    key: "next",
    kind: "next",
    icon: <IconCalendar aria-hidden />,
    title: label ? `Next · ${label}` : "Next cut",
    meta: [shortDay(b.nextCut, { ...fmt, weekday: true }), when, "guessed"].join(" · "),
    amount: `−${formatMoney(b.nextCutAmount)}`,
  };
}

/** The backend's history (newest first) as list rows. */
function historyRows(b: Balance, items: BalanceHistoryItem[], fmt: Fmt): Row[] {
  const day = (d: string | null) => (d ? shortDay(d, { ...fmt, weekday: true }) : "");
  return items.map((h, i): Row => {
    const key = `${h.type}-${h.date}-${i}`;
    const who = h.by?.name ?? "";
    const guessedBefore = h.guessBefore != null ? `Spine guessed ${formatMoney(h.guessBefore)}` : "";
    switch (h.type) {
      case "CUTS": {
        // One row per cut; when the backend still groups them: "3× Cut · label" and the dates.
        const n = h.count ?? 1;
        const cut = cutOf(b, h);
        const label = h.label?.trim() || cut?.label?.trim() || "";
        const range = h.from && h.to && h.from !== h.to ? `${day(h.from)} – ${day(h.to)}` : day(h.to ?? h.date);
        const each = h.each ?? cut?.amount ?? b.nextCutAmount;
        return {
          key,
          kind: "guessed",
          icon: <IconClock aria-hidden />,
          title: `${n > 1 ? `${n}× ` : ""}Cut${label ? ` · ${label}` : ""}`,
          meta: `${range} · guessed`,
          amount: `−${formatMoney(n > 1 ? (h.total ?? Number(each) * n) : each)}`,
        };
      }
      case "RECHARGE":
      case "CREATED":
        return {
          key,
          kind: "logo",
          title: h.type === "RECHARGE" ? "Recharge" : "Added · first top-up",
          meta: [day(h.date), who].filter(Boolean).join(" · "),
          amount: h.amount != null ? <SpMoney direction="in">+{formatMoney(h.amount)}</SpMoney> : "",
          href: h.transactionId ? expensePath(h.transactionId) : undefined,
        };
      case "FIX":
        return {
          key,
          kind: "plain",
          icon: <IconEdit aria-hidden />,
          title: `Fixed to ${formatMoney(h.amount ?? 0)}`,
          meta: [day(h.date), who, guessedBefore].filter(Boolean).join(" · "),
          amount: h.guessBefore != null ? signed(Number(h.amount ?? 0) - Number(h.guessBefore)) : "",
        };
      case "DELETED":
      case "RESTORED":
        return {
          key,
          kind: "plain",
          icon: h.type === "DELETED" ? <IconDelete aria-hidden /> : <IconRestore aria-hidden />,
          title: h.type === "DELETED" ? "Moved to trash" : "Restored",
          meta: [day(h.date), who, guessedBefore].filter(Boolean).join(" · "),
          amount: "",
        };
    }
  });
}

/** Same grid as the kit ListItem (33 circle, title 12/500, meta 10 gray, amount 13/600). */
function ActivityRow({ row, b }: { row: Row; b: Balance }) {
  const guessed = row.kind === "guessed" || row.kind === "next";
  const icon =
    row.kind === "logo" ? (
      <span className="flex size-[33px] shrink-0 items-center justify-center overflow-hidden rounded-full bg-(--sp-soft) text-(--sp-text) [&_svg]:size-[15px]">
        <TxLogo logoUrls={b.logoUrls} icon={b.category.icon} />
      </span>
    ) : (
      <span
        className={cn(
          "flex size-[33px] shrink-0 items-center justify-center rounded-full text-(--sp-text-muted) [&_svg]:size-[15px]",
          // Guessed = dashed ring, no fill: not a real money move.
          guessed ? "border-[1.5px] border-dashed border-(--sp-text-faint)" : "bg-(--sp-soft) text-(--sp-text)"
        )}
      >
        {row.icon}
      </span>
    );
  const body = (
    <>
      <span className="mt-[7.5px]">{icon}</span>
      <span className="mt-[10.5px] ml-[10.8px] min-w-0 flex-1">
        <span className="-my-[0.25em] block truncate text-[12px] font-medium text-(--sp-text)">{row.title}</span>
        <span className="mt-[calc(3.9px-0.075em)] block text-[10px] text-(--sp-text-faint)">{row.meta}</span>
        {row.href ? (
          <span className="mt-[3px] flex items-center gap-[4px] text-[10px] font-medium text-(--sp-card-front) [&_svg]:size-[12px]">
            <IconReceipt aria-hidden />
            Expense with proof
          </span>
        ) : null}
      </span>
      <span
        className={cn(
          "mt-[9px] ml-3 shrink-0 text-[13px] font-semibold whitespace-nowrap tabular-nums",
          guessed ? "text-(--sp-text-muted)" : "text-(--sp-text)"
        )}
      >
        {row.amount}
      </span>
    </>
  );
  const base = cn("flex min-h-[48px] items-start rounded-2xl pr-[12px] pb-[7.5px] pl-[14px] leading-[1.5]", row.kind === "next" && "opacity-80");
  if (row.href) {
    return (
      <Link
        href={row.href}
        className={cn(
          base,
          "transition outline-none hover:bg-(--sp-soft) focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:bg-(--sp-soft) motion-reduce:transition-none"
        )}
        data-testid="balance-activity-link"
      >
        {body}
      </Link>
    );
  }
  return <div className={base}>{body}</div>;
}

/**
 * "Activity": the next cut (faded), then the history newest first, as list rows.
 * A new balance shows "Next" + "Added · first top-up", so it is never empty.
 */
export function BalanceActivity({
  b,
  history,
  fmt,
  showNext,
}: {
  b: Balance;
  history: BalanceHistoryItem[];
  fmt: Fmt;
  /** Off in the trash (no more cuts). */
  showNext: boolean;
}) {
  const rows = [...(showNext && b.nextCut ? [nextRow(b, fmt)] : []), ...historyRows(b, history, fmt)];
  return (
    <SectionCard title="Activity" className="dk-bal-activity max-lg:order-4">
      <div className="pb-[4px]" data-testid="balance-activity">
        {rows.map((row) => (
          <div key={row.key} data-activity={row.kind === "guessed" || row.kind === "next" ? "cuts" : "real"}>
            <ActivityRow row={row} b={b} />
          </div>
        ))}
      </div>
      <p className="px-[14px] pt-[2px] pb-[12px] text-[10px] leading-snug text-(--sp-text-faint)">
        Newest first. Cuts are guessed from the plan; recharges and fixes are real. Tap a recharge to see its expense and proof.
      </p>
    </SectionCard>
  );
}
