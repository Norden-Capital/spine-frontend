import type { ReactNode } from "react";
import Link from "next/link";
import { SectionCard } from "@/components/spine-ui";
import { UserAvatar } from "@/components/nav/user-avatar";
import { seedOf } from "@/lib/avatar";
import { shareOf, shareText, type Dashboard } from "@/lib/dashboard-types";
import { formatMoney } from "@/lib/transactions-types";
import { cn } from "@/lib/utils";
import { expensesHref } from "./rows";
import { INK, INK_2, TILE_BG, TILE_SMALL, TileAmount } from "./tiles";

const MUTED = "text-(--sp-text-muted)";
/** More people than this: the smallest ones go together in "Other". */
const MOST = 8;

/**
 * Spend per person, for everyone. The biggest one on top.
 * `canOpen`: a tile opens that person's expenses. Owner only, like the "By" filter on the list.
 */
export function ByMember({ d, canOpen }: { d: Dashboard; canOpen: boolean }) {
  const people = d.members?.filter((m) => Number(m.out) > 0) ?? [];
  if (people.length === 0) return null;
  const [first, ...others] = people;
  const shown = people.length > MOST ? others.slice(0, MOST - 2) : others;
  const rest = others.slice(shown.length);
  const share = (out: string) => shareText(shareOf(out, d.totals.out));
  const tiles: { id: string; name: string; seed?: string; out: string; href?: string }[] = shown.map((m) => ({
    id: m.user.id,
    name: m.user.name,
    seed: seedOf(m.user),
    out: m.out,
    href: canOpen ? expensesHref(d, { createdBy: m.user.id }) : undefined,
  }));
  if (rest.length)
    tiles.push({
      id: "other",
      name: `Other (${rest.length} people)`,
      out: rest.reduce((t, m) => t + Number(m.out), 0).toFixed(2),
    });
  const rows = Array.from({ length: Math.ceil(tiles.length / 2) }, (_, i) => tiles.slice(i * 2, i * 2 + 2));
  const tie = others.length > 0 && Number(others[0].out) === Number(first.out);
  return (
    <SectionCard title="By member">
      <div className="px-[14px] pt-[2px] pb-[8px]" data-testid="dashboard-members">
        <p className="text-[0.8125rem] leading-snug wrap-anywhere text-(--sp-text)">
          {others.length === 0
            ? `Only ${first.user.name} spent money.`
            : tie
              ? `${first.user.name} and ${others[0].user.name} spent the most.`
              : `${first.user.name} spent the most.`}
        </p>
        <ul className="mt-[12px] flex flex-col gap-[6px]">
          <li>
            <Box
              href={canOpen ? expensesHref(d, { createdBy: first.user.id }) : undefined}
              className={cn("gap-[12px] rounded-[22px] p-[14px]", INK, TILE_BG.out)}
            >
              <UserAvatar seed={seedOf(first.user)} size={72} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[0.8125rem] leading-snug font-medium">{first.user.name}</span>
                <TileAmount max={26} min={14} className="leading-[1.25]">
                  {formatMoney(first.out)}
                </TileAmount>
                <span className={cn("block", TILE_SMALL, INK_2)}>{share(first.out)} of spending</span>
              </span>
            </Box>
          </li>
          {rows.map((row) => {
            const sum = row.reduce((t, m) => t + Number(m.out), 0);
            return (
              <li key={row[0].id}>
                <ul className="flex gap-[6px]">
                  {row.map((m) => (
                    <li
                      key={m.id}
                      className={cn("flex", row.length > 1 && "min-w-[48%]")}
                      style={{ flex: `${(Number(m.out) / sum) * 100} 1 0` }}
                    >
                      <Box href={m.href} className="gap-[8px] rounded-[18px] bg-(--sp-soft) p-[10px] text-(--sp-text)">
                        {m.seed ? <UserAvatar seed={m.seed} size={34} /> : null}
                        <span className="min-w-0 flex-1">
                          <span className={cn("block truncate font-medium", TILE_SMALL)}>{m.name}</span>
                          <TileAmount max={15} min={11} className="leading-[1.3]">
                            {formatMoney(m.out)}
                          </TileAmount>
                          <span className={cn("block", TILE_SMALL, MUTED)}>{share(m.out)}</span>
                        </span>
                      </Box>
                    </li>
                  ))}
                </ul>
              </li>
            );
          })}
        </ul>
      </div>
    </SectionCard>
  );
}

/** With `href` a tile is a link; without ("Other", or a member looking) it is plain. */
function Box({ href, className, children }: { href?: string; className: string; children: ReactNode }) {
  const box = cn("flex w-full min-w-0 items-center", className);
  return href ? (
    <Link href={href} className={cn(box, "sp-press outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring)")}>
      {children}
    </Link>
  ) : (
    <div className={box}>{children}</div>
  );
}
