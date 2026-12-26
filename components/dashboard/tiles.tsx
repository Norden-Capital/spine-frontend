import type { ComponentProps, CSSProperties, ReactNode } from "react";
import Link from "next/link";
import { FitText } from "@/components/spine-ui/fit-text";
import { CategoryIcon } from "@/components/expenses/category-icon";
import { changeText, shareOf, shareText } from "@/lib/dashboard-types";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";

// Tiles shared by the dashboard cards: bigger tile = more money. Spine's own colors, like the two cards: purple = money out, yellow = money in.
// Sizes follow the card's own width, not the screen (phone, or a desktop column).

/** Text on a pastel tile. */
export const INK = "text-[#141414] dark:text-[#f3f3f3]";
export const INK_2 = "text-black/66 dark:text-white/74";
/** The round spot under an icon on a tile. */
const SPOT = "flex shrink-0 items-center justify-center rounded-full bg-white dark:bg-black/34";

export type TileTone = "out" | "in";
export const TILE_BG: Record<TileTone, string> = {
  out: "bg-[#ebdafa] dark:bg-[#34204a]",
  in: "bg-[#fdf0c4] dark:bg-[#3b3216]",
};
/** Darker for more money: 1st, 2nd, 3rd + 4th, the rest. */
const SHADES: Record<TileTone, [string, string, string, string]> = {
  out: ["bg-[#d3aef2] dark:bg-[#5d2d85]", "bg-[#dfc4f6] dark:bg-[#482667]", TILE_BG.out, "bg-[#f4ebfc] dark:bg-[#261a34]"],
  in: ["bg-[#ffd975] dark:bg-[#6b5217]", "bg-[#ffe59c] dark:bg-[#533f15]", TILE_BG.in, "bg-[#fdf6de] dark:bg-[#2b2613]"],
};

export const TILE_SMALL = "text-[0.6875rem] leading-snug";

/** Money that gets smaller to fit. No "…": a half-pixel difference must never hide the cents. */
export function TileAmount({ className, ...props }: ComponentProps<typeof FitText>) {
  return <FitText {...props} className={cn("overflow-hidden font-semibold text-clip tabular-nums", className)} />;
}

export function TileSpot({ size = 34, children }: { size?: 30 | 34 | 42; children: ReactNode }) {
  return (
    <span
      aria-hidden
      className={cn(
        SPOT,
        INK,
        size === 30 && "size-[30px] [&_svg]:size-[15px]",
        size === 34 && "size-[34px] [&_svg]:size-[16px]",
        size === 42 && "size-[42px] [&_svg]:size-[20px]"
      )}
    >
      {children}
    </span>
  );
}

export type Tile = {
  id: string;
  name: string;
  icon: string;
  now: number;
  /** null = nothing to compare with. */
  before: number | null;
  href?: string;
};

const change = (t: Tile) => (t.before === null ? "same" : changeText(t.now.toFixed(2), t.before.toFixed(2)));

/** Black tag with the change; nothing when it is the same. */
function ChangeTag({ t }: { t: Tile }) {
  const text = change(t);
  if (text === "same") return null;
  return (
    <span className="inline-flex h-[22px] shrink-0 items-center rounded-full bg-(--sp-text) px-[8px] text-[0.6875rem] leading-none font-medium text-(--sp-panel) tabular-nums">
      {text}
    </span>
  );
}

type Size = "big" | "mid" | "low";

function MoneyTile({ t, size, bg, share, style }: { t: Tile; size: Size; bg: string; share: string; style?: CSSProperties }) {
  const low = size === "low";
  // A low tile has the tag next to the money; when both are long it goes next to the name, so no cents are cut.
  const beside = low && formatMoney(t.now).length + change(t).length <= 15;
  const box = cn(
    "flex size-full min-w-0",
    INK,
    bg,
    low ? "items-center gap-[6px] rounded-[18px] px-[8px]" : "flex-col justify-between rounded-[22px] p-[12px]"
  );
  const body = (
    <>
      {low ? null : (
        <span className="flex items-center justify-between gap-[6px]">
          <TileSpot size={size === "big" ? 42 : 34}>
            <CategoryIcon name={t.icon} />
          </TileSpot>
          <ChangeTag t={t} />
        </span>
      )}
      <span className={cn("min-w-0", low && "flex-1")}>
        <span className="flex items-center justify-between gap-[6px]">
          <span className={cn("min-w-0 truncate font-medium", TILE_SMALL, INK_2)}>{t.name}</span>
          {low && !beside ? <ChangeTag t={t} /> : null}
        </span>
        <TileAmount max={size === "big" ? 22 : low ? 14 : 17} min={11} className="leading-[1.3]">
          {formatMoney(t.now)}
        </TileAmount>
        <span className={size === "big" ? cn("mt-[1px] block", TILE_SMALL, INK_2) : "sr-only"}>{share}</span>
      </span>
      {beside ? <ChangeTag t={t} /> : null}
    </>
  );
  return (
    <li className="min-w-0" style={style}>
      {t.href ? (
        <Link href={t.href} className={cn(box, "sp-press outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring)")}>
          {body}
        </Link>
      ) : (
        <div className={box}>{body}</div>
      )}
    </li>
  );
}

const GAP = 6;
/** The lowest tile (px) and the lowest one with its icon on top. */
const LOW = 56;
const MID = 104;

/**
 * Up to 6 tiles sized by money, biggest first. Row heights and tile widths follow the amounts,
 * inside limits so the text always fits (very uneven amounts are not exactly to scale).
 */
export function TileMosaic({ tiles, total, what, tone, grow, testId }: { tiles: Tile[]; total: number; what: string; tone: TileTone; /** Desktop: this much taller (px), so the columns of Home end on the same line. */ grow?: number; testId?: string }) {
  const shades = SHADES[tone];
  const bg = (i: number) => shades[i < 2 ? i : i < 4 ? 2 : 3];
  const share = (t: Tile) => !total ? `No ${what}` : `${shareText(shareOf(t.now, total))} of ${what}`;

  if (tiles.length === 3) {
    // The biggest on the left, the two others on top of each other.
    const [first, second, third] = tiles;
    const right = second.now + third.now;
    const height = 196 + (grow ?? 0);
    const low = Math.min(height - GAP - MID, Math.max(LOW, (third.now / right) * height));
    return (
      <ul
        data-testid={testId}
        data-grow={grow}
        className="grid"
        style={{
          gap: GAP,
          height,
          gridTemplateColumns: `minmax(0, 1fr) ${Math.min(50, Math.max(40, (right / total) * 100))}%`,
          gridTemplateRows: `minmax(0, 1fr) ${low}px`,
        }}
      >
        <MoneyTile t={first} size="big" bg={shades[0]} share={share(first)} style={{ gridRow: "1 / 3" }} />
        <MoneyTile t={second} size="mid" bg={shades[2]} share={share(second)} />
        <MoneyTile t={third} size="low" bg={shades[3]} share={share(third)} />
      </ul>
    );
  }

  const shown = tiles.reduce((t, x) => t + x.now, 0);
  const whole = tiles.length > 2 ? 380 : 170;
  const rows = Array.from({ length: Math.ceil(tiles.length / 2) }, (_, i) => tiles.slice(i * 2, i * 2 + 2));
  const base = rows.map((row, r) =>
    Math.min(210, Math.max(r === 0 ? 150 : LOW, (row.reduce((t, x) => t + x.now, 0) / (shown || 1)) * whole)),
  );
  const tall = 1 + (grow ?? 0) / base.reduce((t, h) => t + h, 0);
  return (
    <div data-testid={testId} data-grow={grow} className="flex flex-col" style={{ gap: GAP }}>
      {rows.map((row, r) => {
        const sum = row.reduce((t, x) => t + x.now, 0);
        const height = base[r] * tall;
        return (
          <ul key={row[0].id} className="flex" style={{ gap: GAP, height }}>
            {row.map((t, i) => (
              <MoneyTile
                key={t.id}
                t={t}
                size={r === 0 ? "big" : height < MID ? "low" : "mid"}
                bg={bg(r * 2 + i)}
                share={share(t)}
                style={{ flex: `${(sum ? t.now / sum : 1) * 100} 1 0`, minWidth: row.length > 1 ? "45%" : undefined }}
              />
            ))}
          </ul>
        );
      })}
    </div>
  );
}

const TOP = 5;

/** The 5 biggest + "Other (N categories)". `all` is biggest first. */
export function topTiles(all: Tile[]): Tile[] {
  const rest = all.slice(TOP);
  if (rest.length < 2) return all;
  return [
    ...all.slice(0, TOP),
    {
      id: "other",
      name: `Other (${rest.length} categories)`,
      icon: "folder",
      now: rest.reduce((t, x) => t + x.now, 0),
      before: rest[0].before === null ? null : rest.reduce((t, x) => t + (x.before ?? 0), 0),
    },
  ];
}

/**
 * One sentence on what moved the most. `beforeTotal` = all the money of the time before: with a
 * category that is gone now (it is not in the list), we never say something that could be wrong.
 */
export function movedText(all: Tile[], beforeTotal: number, versus: string): string {
  const biggest = `The biggest is ${all[0].name}.`;
  if (all[0].before === null) return biggest;
  const diff = (t: Tile) => Math.round((t.now - (t.before ?? 0)) * 100) / 100;
  const gone = Math.round((beforeTotal - all.reduce((t, x) => t + (x.before ?? 0), 0)) * 100) / 100;
  const most = [...all].sort((a, b) => Math.abs(diff(b)) - Math.abs(diff(a)))[0];
  if (!diff(most)) {
    if (gone > 0) return biggest;
    return all.length > 1 ? `Every category is the same as ${versus}.` : `The same as ${versus}.`;
  }
  // U+2060 keeps the sign on the same line as its number.
  const by = change(most).replace(/^[+−]/, "$&\u2060");
  if (diff(most) > 0) return `${most.name} went up the most: ${by}.`;
  return gone > -diff(most) ? biggest : `${most.name} went down the most: ${by}.`;
}

/** Says what the black tags mean; null when there are none. */
export function tagNote(tiles: Tile[], versus: string): string | null {
  const tags = tiles.filter((t) => change(t) !== "same").length;
  if (!tags) return null;
  return `Tag = change vs ${versus}${tags < tiles.length ? ", no tag = same" : ""}.`;
}

/** On a phone the "All" link is a little bigger and darker than the kit's. */
export const EASY_LINK = "max-lg:[&>div:first-child>a]:text-[0.6875rem] max-lg:[&>div:first-child>a]:text-(--sp-text-muted)";
