import { previousName, type Dashboard } from "@/lib/dashboard-types";
import type { Filters } from "@/lib/filters";
import { cn } from "@/lib/utils";
import { expensesHref } from "./rows";
import { movedText, tagNote, TILE_SMALL, TileMosaic, topTiles, type Tile, type TileTone } from "./tiles";

export type CategoryAmount = { id: string; name: string; icon: string; parentName: string | null; now: string; before: string };

/** One sentence and the tiles: the body of "Top categories" and "Where money comes in". */
export function CategoryTiles({
  d,
  items,
  total,
  beforeTotal,
  what,
  tone,
  filter,
  grow,
}: {
  d: Dashboard;
  /** Biggest first, none empty, at least one. */
  items: CategoryAmount[];
  total: string;
  /** All the money of the time before; "0.00" = nothing to compare with. */
  beforeTotal: string;
  /** "% of spending" / "% of income". */
  what: "spending" | "income";
  tone: TileTone;
  /** More filters for the list a tile opens. */
  filter?: Filters;
  /** Desktop: this much taller (px), so the columns of Home end on the same line. */
  grow?: number;
}) {
  const compare = Number(beforeTotal) > 0;
  const versus = previousName(d);
  // The list's filter on a main category also takes its subcategories: when those have money
  // too, the list would show more than this tile, so the tile is not a link.
  const exact = (c: CategoryAmount) => c.parentName !== null || !items.some((x) => x.parentName === c.name);
  const all = items.map((c): Tile => ({
    id: c.id,
    name: c.parentName ? `${c.parentName} › ${c.name}` : c.name,
    icon: c.icon,
    now: Number(c.now),
    before: compare ? Number(c.before) : null,
    href: exact(c) ? expensesHref(d, { ...filter, categoryIds: [c.id] }) : undefined,
  }));
  const tiles = topTiles(all);
  const note = tagNote(tiles, versus);
  return (
    <div className="px-[14px] pt-[2px] pb-[8px]">
      <p className="mb-[12px] text-[0.8125rem] leading-snug wrap-anywhere text-(--sp-text)">
        {movedText(all, Number(beforeTotal), versus)}
      </p>
      <TileMosaic tiles={tiles} total={Number(total)} what={what} tone={tone} grow={grow} testId={`dashboard-${what}-categories`} />
      {note ? <p className={cn("mt-[10px] text-(--sp-text-muted)", TILE_SMALL)}>{note}</p> : null}
    </div>
  );
}
