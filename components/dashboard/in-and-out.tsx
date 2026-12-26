import { IconSend, SectionCard } from "@/components/spine-ui";
import {
  changeText,
  compactMoney,
  monthName,
  periodShortName,
  previousName,
  shortMonth,
  type Dashboard,
  type DashboardMonth,
} from "@/lib/dashboard-types";
import { formatMoney, signedMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { INK, INK_2, TILE_BG, TILE_SMALL, TileAmount, TileSpot, type TileTone } from "./tiles";

const MUTED = "text-(--sp-text-muted)";
const netOf = (x: { in: string; out: string }) => Math.round((Number(x.in) - Number(x.out)) * 100) / 100;

/** Did more come in or go out, by how much, and is that normal? Phone: hidden when nothing came in or went out. */
export function InAndOut({
  d,
  year,
  grow,
}: {
  d: Dashboard;
  /** Desktop: always 12 months, also the ones without money, and the card is there with $0 too. */
  year?: boolean;
  /** Desktop: this much taller (px), so the columns of Home end on the same line. */
  grow?: number;
}) {
  const now = { in: d.totals.in, out: d.totals.out };
  const nothing = !Number(now.in) && !Number(now.out);
  if (nothing && !year) return null;
  const net = netOf(now);
  const compare = Number(d.previous.in) > 0 || Number(d.previous.out) > 0;
  const versus = previousName(d);
  const late = lateIncome(d);
  const headline = nothing
    ? `No money came in or went out${d.current ? " yet" : ""}.`
    : !Number(now.in)
    ? `No income${d.current ? " yet" : ""}. All of it is spending.`
    : net < 0
      ? "More went out than came in."
      : net > 0
        ? "More came in than went out."
        : "In and out are the same.";
  const tiles: { tone: TileTone; name: string; now: string; before: string }[] = [
    { tone: "in", name: "In", now: now.in, before: d.previous.in },
    { tone: "out", name: "Out", now: now.out, before: d.previous.out },
  ];
  return (
    <SectionCard title="In and out">
      <div className="px-[14px] pt-[2px] pb-[8px]" data-testid="dashboard-in-out">
        <TileAmount max={36} min={18} className="leading-[1.2] text-(--sp-text)">
          {signedMoney(net, "net")}
        </TileAmount>
        <p className="mt-[2px] text-[0.8125rem] leading-snug text-(--sp-text)">{headline}</p>
        {compare ? <Normal d={d} net={net} /> : null}
        <dl className="mt-[14px] grid grid-cols-2 gap-[8px]">
          {tiles.map((t) => {
            const change = changeText(t.now, t.before);
            return (
              <div key={t.tone} className={cn("min-w-0 rounded-[20px] p-[12px]", INK, TILE_BG[t.tone])}>
                <dt className="flex items-center gap-[8px] text-[0.8125rem] font-medium">
                  <TileSpot size={30}>
                    <IconSend className={t.tone === "in" ? "rotate-180" : undefined} />
                  </TileSpot>
                  {t.name}
                </dt>
                <dd>
                  <TileAmount max={20} min={12} className="mt-[10px] leading-[1.3]">
                    {formatMoney(t.now)}
                  </TileAmount>
                  {compare ? (
                    <p className={cn("tabular-nums", TILE_SMALL, INK_2)}>
                      {change === "same" ? "Same as" : `${change} vs`} {versus}
                    </p>
                  ) : null}
                </dd>
              </div>
            );
          })}
        </dl>
        <Months d={d} year={year} grow={grow} />
        {late ? <p className={cn("mt-[12px]", TILE_SMALL, MUTED)}>{late}</p> : null}
      </div>
    </SectionCard>
  );
}

/** Against the time before (the same days when the period is not over): up to 15% apart = close. */
function Normal({ d, net }: { d: Dashboard; net: number }) {
  const before = netOf(d.previous);
  const unit = d.period === "MONTH" ? "month" : d.period === "QUARTER" ? "quarter" : "year";
  const name = d.current ? `last ${unit}` : d.period === "CUSTOM" ? `the days before (${previousName(d)})` : previousName(d);
  const word =
    net === before
      ? "The same as"
      : Math.abs(net - before) <= Math.abs(before) * 0.15
        ? "Close to"
        : net < before
          ? "Worse than"
          : "Better than";
  const { from, to } = d.previous;
  const when = !d.current
    ? "It"
    : from.slice(0, 7) === to.slice(0, 7)
      ? `On ${previousName(d)} it`
      : `In the same days (${previousName(d)}) it`;
  return (
    <p className={cn("mt-[2px]", TILE_SMALL, MUTED)}>
      <span className="font-medium text-(--sp-text)">
        {word} {name}.
      </span>{" "}
      {when} was <span className="whitespace-nowrap">{signedMoney(before, "net")}</span>.
    </p>
  );
}

/** "In November, $7,600.00 came in after day 25.": why a period that is not over can look bad. */
function lateIncome(d: Dashboard): string | null {
  if (!d.current || d.period === "CUSTOM") return null;
  const { from, to } = d.previous;
  const cents = d.daily.previous.filter((x) => x.date > to).reduce((t, x) => t + Math.round(Number(x.in) * 100), 0);
  if (cents <= 0) return null;
  const day = Number(to.slice(8));
  const after = d.period === "MONTH" ? `day ${day}` : `${shortMonth(to)} ${day}`;
  return `In ${periodShortName(d.period, from, d.today)}, ${formatMoney(cents / 100)} came in after ${after}.`;
}

/** Height of one side of the zero line. */
const BASE = 54;

/**
 * In above the line, out below it. The last 6 months, or the months of the year. Months before the
 * first one with money are left out (Spine was not used yet); under 2 months there is no chart.
 */
function Months({ d, year, grow }: { d: Dashboard; year?: boolean; grow?: number }) {
  // Two sides of the line.
  const H = BASE + (grow ?? 0) / 2;
  const first = d.months.findIndex((m) => Number(m.in) > 0 || Number(m.out) > 0);
  const inPeriod = (m: DashboardMonth) => m.month >= d.from.slice(0, 7) && m.month <= d.to.slice(0, 7);
  const used = first < 0 ? [] : d.months.slice(first);
  const months = year
    ? d.period === "YEAR"
      ? Array.from({ length: 12 }, (_, i) => {
          const month = `${d.from.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`;
          return d.months.find((m) => m.month === month) ?? { ...d.months[0], month, in: "0.00", out: "0.00" };
        })
      : d.months.slice(-12)
    : d.period === "YEAR"
      ? used.filter(inPeriod)
      : used.slice(-6);
  if (months.length < 2) return null;

  const max = Math.max(...months.flatMap((m) => [Number(m.in), Number(m.out)]));
  if (!(max > 0)) return null;
  const many = months.length > 6;
  const last = months.find((m) => m.month === d.today.slice(0, 7)) ?? months[months.length - 1];
  const open = last.month === d.today.slice(0, 7);
  const strong = (m: DashboardMonth) => (d.period === "YEAR" ? open && m === last : inPeriod(m));
  const px = (v: string) => (Number(v) > 0 ? Math.max(3, (Number(v) / max) * H) : 0);
  const text = (m: DashboardMonth) =>
    cn("block text-center text-[0.6875rem] leading-snug tabular-nums", strong(m) ? "font-semibold text-(--sp-text)" : MUTED);
  const short = (n: number) => (n ? `${n > 0 ? "+" : "−"}${compactMoney(Math.abs(n))}` : "$0");

  return (
    <div className="@container mt-[20px]" data-grow={grow}>
      <h3 className="flex flex-wrap items-baseline justify-between gap-x-[8px] text-[0.75rem] leading-snug font-medium text-(--sp-text)">
        <span>{d.period === "YEAR" ? `Months of ${d.from.slice(0, 4)}` : `Last ${months.length} months`}</span>
        {open ? <span className={cn("font-normal", TILE_SMALL, MUTED)}>{monthName(last.month)} is not over yet</span> : null}
      </h3>
      <ul className="sr-only">
        {months.map((m) => (
          <li key={m.month}>
            {monthName(m.month)} {m.month.slice(0, 4)}: in {formatMoney(m.in)}, out {formatMoney(m.out)}, result{" "}
            {signedMoney(netOf(m), "net")}
          </li>
        ))}
      </ul>
      <div aria-hidden className="mt-[10px] flex gap-[10px]">
        <span className={cn("w-[20px] shrink-0", TILE_SMALL, MUTED)}>
          <span className="flex items-center" style={{ height: H }}>
            In
          </span>
          <span className="mt-[3px] flex items-center" style={{ height: H }}>
            Out
          </span>
        </span>
        <span className="relative flex min-w-0 flex-1">
          <span className="absolute inset-x-0 h-px bg-(--sp-text) opacity-25" style={{ top: H + 1 }} />
          {months.map((m) => (
            <span key={m.month} className="min-w-0 flex-1">
              <span className="flex items-end justify-center" style={{ height: H }}>
                <span
                  className={cn("rounded-t-[7px] rounded-b-[2px] bg-[#fccf55] dark:bg-[#d9ab35]", many ? "w-[12px]" : "w-[18px]")}
                  style={{ height: px(m.in) }}
                />
              </span>
              <span className="mt-[3px] flex items-start justify-center" style={{ height: H }}>
                <span
                  className={cn("rounded-t-[2px] rounded-b-[7px] bg-(--sp-card-front)", many ? "w-[12px]" : "w-[18px]")}
                  style={{ height: px(m.out) }}
                />
              </span>
              <span className={cn("mt-[6px]", text(m))}>
                {many ? (
                  <>
                    <span className="@[540px]:hidden">{shortMonth(m.month)[0]}</span>
                    <span className="hidden @[540px]:inline">{shortMonth(m.month)}</span>
                  </>
                ) : (
                  shortMonth(m.month)
                )}
              </span>
              <span className={cn("mt-[1px] whitespace-nowrap", text(m), many && "hidden @[540px]:block")}>{short(netOf(m))}</span>
            </span>
          ))}
        </span>
      </div>
    </div>
  );
}
