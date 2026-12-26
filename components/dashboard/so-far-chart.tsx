import { SectionCard } from "@/components/spine-ui";
import { axisTicks, changeText, compactMoney, periodPhrase, periodShortName, rangeName, type Dashboard } from "@/lib/dashboard-types";
import { daysBetween } from "@/lib/repeat-schedule";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { AlwaysThisMonth, AXIS, NOTE, Plot } from "./chart-parts";

const BASE = 170;
/** One letter of a name at the end of a line: about this wide (% of the plot at 360 px); a name's height (px). */
const LETTER_WIDTH = 2.25;
const NAME_HEIGHT = 12;

/** The total after each day, in dollars. */
function running(list: { out: string }[]): number[] {
  const totals: number[] = [];
  let cents = 0;
  for (const d of list) {
    cents += Math.round(Number(d.out) * 100);
    totals.push(cents / 100);
  }
  return totals;
}

/**
 * Month, quarter and picked days (up to 92): the spending added up day by day. This period = solid purple up to today,
 * the one before = gray dashes to its end, both named at their end.
 */
export function SoFarChart({
  d,
  grow,
  always,
}: {
  d: Dashboard;
  /** Desktop: this much taller (px), so the columns of Home end on the same line. */
  grow?: number;
  /** Desktop: `d` is always this month, and the card is there with $0 too. */
  always?: boolean;
}) {
  if (d.period === "YEAR" || !d.daily.current.length) return null;
  // Nothing in both periods: the page says "No expenses" already.
  if (!always && ![...d.daily.current, ...d.daily.previous].some((x) => Number(x.out) > 0)) return null;
  return (
    <SectionCard title={d.current ? "Spending so far" : "Spending day by day"} note={always ? "this month" : undefined}>
      <Chart d={d} grow={grow} always={always} />
    </SectionCard>
  );
}

function Chart({ d, grow, always }: { d: Dashboard; grow?: number; always?: boolean }) {
  const H = BASE + (grow ?? 0);
  const now = running(d.daily.current);
  const old = running(d.daily.previous);
  const end = now[now.length - 1] ?? 0;
  const oldEnd = old[old.length - 1] ?? 0;
  const max = Math.max(end, oldEnd);

  const nowName = d.period === "CUSTOM" ? rangeName(d.from, d.to, d.today) : periodShortName(d.period, d.from, d.today);
  const oldName =
    d.period === "CUSTOM"
      ? rangeName(d.previous.from, d.previous.to, d.today)
      : periodShortName(d.period, d.previous.from, d.today);
  // Nothing spent before: no flat line at $0, the sentence says it.
  const showOld = oldEnd > 0;

  const days = Math.max(daysBetween(d.from, d.to) + 1, old.length);
  const ticks = axisTicks(max);
  const top = ticks[ticks.length - 1];
  const x = (day: number) => ((day - 1) / Math.max(1, days - 1)) * 100;
  const y = (v: number) => (v / top) * H;
  const path = (list: number[]) => list.map((v, i) => `${i ? "L" : "M"}${x(i + 1)} ${100 - (v / top) * 100}`).join("");
  const step = days > 45 ? 15 : 5;
  const dayTicks = [1, ...Array.from({ length: Math.floor(days / step) }, (_, i) => (i + 1) * step)];

  // Each name sits at the end of its line, at the nearest height where it touches no line and not
  // the other name (the higher end looks up first, the lower one down first).
  const lines = showOld ? [now, old] : [now];
  const taken: { from: number; to: number; bottom: number }[] = [];
  const place = (words: string, day: number, v: number, up: boolean) => {
    const width = words.length * LETTER_WIDTH;
    const at = x(day);
    const from = at > 75 ? at - width : at < 25 ? at : at - width / 2;
    const to = from + width;
    const free = (bottom: number) =>
      bottom >= 3 &&
      bottom <= H + 12 &&
      taken.every((t) => t.to < from || t.from > to || Math.abs(t.bottom - bottom) >= NAME_HEIGHT + 2) &&
      lines.every((list) =>
        list.every((_, i) => {
          const next = Math.min(i + 1, list.length - 1);
          if (x(i + 1) < from || x(next + 1) > to) return true;
          const ends = [y(list[i]), y(list[next])];
          return Math.max(...ends) < bottom - 3 || Math.min(...ends) > bottom + NAME_HEIGHT + 2;
        })
      );
    const start = up ? y(v) + 8 : y(v) - 20;
    const tries = Array.from({ length: H }, (_, i) => i * 2).flatMap((n) =>
      up ? [start + n, start - n] : [start - n, start + n]
    );
    const bottom = tries.find(free) ?? Math.max(3, start);
    taken.push({ from, to, bottom });
    if (at > 75) return { right: `${100 - at}%`, bottom };
    return at < 25 ? { left: `${at}%`, bottom } : { left: `${at}%`, bottom, transform: "translateX(-50%)" };
  };
  const nowWords = `${nowName} ${compactMoney(end)}`;
  const oldWords = `${oldName} ${compactMoney(oldEnd)}`;
  const nowPlace = place(nowWords, now.length, end, end >= oldEnd);
  const oldPlace = showOld ? place(oldWords, old.length, oldEnd, end < oldEnd) : undefined;

  const dot = "absolute size-[9px] -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-(--sp-panel)";
  const text = "absolute text-[10px] leading-[12px] whitespace-nowrap tabular-nums";

  // While the period runs: the same number of days. Finished: all of both.
  const oldNow = d.current ? (old[Math.min(now.length, old.length) - 1] ?? 0) : oldEnd;
  const change = changeText(end.toFixed(2), oldNow.toFixed(2));
  const versus = change === "same" ? "the same as" : `${change.slice(1)} ${end > oldNow ? "more" : "less"} than`;
  const when = d.current ? `By day ${now.length}` : d.period === "CUSTOM" ? "In these days" : `In ${nowName}`;

  return (
    <div className="px-[14px] pt-[14px] pb-[14px]" data-testid="dashboard-so-far" data-grow={grow}>
      <p className="sr-only">
        {nowName}: {formatMoney(end)} after {now.length} {now.length === 1 ? "day" : "days"}.
        {showOld ? ` ${oldName}: ${formatMoney(oldEnd)} after ${old.length} days.` : ""}
      </p>
      <div aria-hidden>
        <Plot ticks={ticks} height={H}>
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            fill="none"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {showOld ? (
              <path
                d={path(old)}
                className="stroke-(--sp-text-muted)"
                strokeWidth={1.75}
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />
            ) : null}
            <path d={path(now)} className="stroke-(--sp-card-front)" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
          </svg>
          {showOld ? (
            <>
              <span className={cn(dot, "bg-(--sp-text-muted)")} style={{ left: `${x(old.length)}%`, bottom: y(oldEnd) }} />
              <span className={cn(text, "font-medium text-(--sp-text-muted)")} style={oldPlace}>
                {oldWords}
              </span>
            </>
          ) : null}
          <span className={cn(dot, "bg-(--sp-card-front)")} style={{ left: `${x(now.length)}%`, bottom: y(end) }} />
          <span className={cn(text, "font-semibold text-(--sp-text)")} style={nowPlace}>
            {nowWords}
          </span>
        </Plot>
        <div className="mt-[8px] flex gap-[8px]">
          <span className={cn("w-[30px] shrink-0 text-right", AXIS)}>Day</span>
          <div className="relative h-[10px] flex-1">
            {dayTicks.map((n) => (
              <span key={n} className={cn("absolute -translate-x-1/2", AXIS)} style={{ left: `${x(n)}%` }}>
                {n}
              </span>
            ))}
          </div>
        </div>
      </div>
      <p className={cn("mt-[12px]", NOTE)}>
        {showOld
          ? `${when} you spent ${versus} in ${oldName}.`
          : `You spent ${formatMoney(end)} ${periodPhrase(d)}. Nothing in ${oldName}.`}
      </p>
      {always ? <AlwaysThisMonth /> : null}
    </div>
  );
}
