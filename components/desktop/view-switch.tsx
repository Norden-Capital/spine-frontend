"use client";

import { Element3, RowVertical } from "iconsax-react";
import { BulkIcon } from "@/components/balances/balance-parts";
import { Tip } from "@/components/ui/tip";
import { useDesk } from "./desk-data";
import type { CardsList } from "./paths";

/** Desktop only: the round button after the search. It shows the list as cards or as rows (this browser keeps it). */
export function ViewSwitch({ list }: { list: CardsList }) {
  const { hasCards, switchCards } = useDesk();
  const cards = hasCards(list);
  const label = cards ? "Show as rows" : "Show as cards";
  return (
    <Tip label={label} side="bottom">
      <button
        type="button"
        aria-label={label}
        data-testid="view-switch"
        onClick={() => switchCards(list)}
        className="hidden size-[44px] shrink-0 items-center justify-center rounded-full bg-(--sp-icon-btn) text-(--sp-icon-btn-text) outline-none hover:bg-(--dk-hover) focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-95 motion-reduce:active:scale-100 lg:flex"
      >
        <BulkIcon icon={cards ? RowVertical : Element3} />
      </button>
    </Tip>
  );
}
