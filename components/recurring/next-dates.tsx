"use client";

import { useDesk } from "@/components/desktop/desk-data";
import { formatDay, type DateSettings } from "@/lib/prefs";
import { daysBetween, type UpcomingDate, type UpcomingStatus } from "@/lib/repeat-schedule";
import { TONE, type Tone } from "@/components/desktop/desk-parts";

const STATUS: Record<UpcomingStatus, { text: string; tone: Tone | null }> = {
  DUE: { text: "Waiting for you", tone: "out" },
  UPCOMING: { text: "Coming", tone: null },
  SKIPPED: { text: "Skipped", tone: null },
  PAUSED: { text: "Paused", tone: null },
  DONE: { text: "Added", tone: "in" },
};

/** Desktop only: the next dates of one repeat expense, as rows or as small cards (ViewSwitch). */
export function NextDates({ dates, today, settings }: { dates: UpcomingDate[]; today: string; settings: DateSettings }) {
  const cards = useDesk().hasCards("dates");
  return (
    <ul className={cards ? "grid grid-cols-[repeat(auto-fill,minmax(134px,1fr))] gap-[10px]" : "-mx-[8px]"}>
      {dates.map(({ date, status }) => {
        const days = daysBetween(today, date);
        const s = STATUS[status];
        const when =
          days < 0 ? `${-days} day${days === -1 ? "" : "s"} ago` : days === 0 ? "Today" : days === 1 ? "Tomorrow" : `In ${days} days`;
        if (!cards) {
          return (
            <li key={date} className="flex h-[44px] items-center gap-[12px] rounded-[14px] px-[8px] text-[0.8125rem] leading-snug text-(--sp-text)">
              <span className="min-w-0 flex-1 truncate font-medium">{formatDay(date, settings)}</span>
              <span className="w-[6.5rem] text-(--sp-text-muted)">{when}</span>
              <span className="flex w-[8rem] justify-end">
                <span className={`rounded-full px-[10px] py-[3px] text-[0.6875rem] font-medium ${s.tone ? TONE[s.tone] : "bg-(--sp-soft) text-(--sp-text)"}`}>
                  {s.text}
                </span>
              </span>
            </li>
          );
        }
        return (
          <li key={date} className={`rounded-[18px] px-[14px] py-[12px] ${s.tone ? TONE[s.tone] : "bg-(--sp-soft) text-(--sp-text)"}`}>
            <p className="truncate text-[0.8125rem] leading-snug font-medium">{formatDay(date, settings)}</p>
            <p className="mt-[2px] truncate text-[0.6875rem] leading-snug opacity-70">
              {status === "UPCOMING" ? when : `${s.text} · ${when.toLowerCase()}`}
            </p>
          </li>
        );
      })}
    </ul>
  );
}
