"use client";

import { useEffect, useEffectEvent, useRef, type ReactNode } from "react";
import Link from "next/link";
import { IconCloseGlyph, SpSkeleton } from "@/components/spine-ui";
import { Tip } from "@/components/ui/tip";
import { isDesktopNow } from "./use-desktop";

/**
 * Desktop: an item open beside its list, see open-beside.tsx (the page's address holds which one, so a reload, a shared
 * link and Back work). × or Esc closes it. On a phone the same address shows only the item.
 */
export function SidePanel({
  closeHref,
  label,
  onClose,
  children,
}: {
  closeHref: string;
  label: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const close = useEffectEvent(onClose);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || !isDesktopNow()) return;
      // Hidden page (Next keeps it), or an open sheet / menu / text box: Esc is theirs.
      if (!ref.current?.getClientRects().length) return;
      if (document.querySelector("[role=dialog], [role=alertdialog], [role=menu]")) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select")) return;
      close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <section ref={ref} aria-label={label} data-testid="side-panel" className="dk-side-panel min-w-0">
      <div className="dk-side-head hidden shrink-0 items-center justify-between py-[12px] pr-[12px] pl-[18px] lg:flex">
        <h2 className="text-[1.0625rem] leading-snug font-medium text-(--sp-text)">{label}</h2>
        <Tip label={"Close (Esc)"} side="bottom">
<Link
          href={closeHref}
          scroll={false}
          aria-label="Close"
          onClick={(e) => {
            if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            e.preventDefault();
            e.stopPropagation();
            onClose();
          }}
          className="flex size-[36px] items-center justify-center rounded-full bg-(--sp-soft) text-(--sp-text) outline-none hover:bg-(--dk-hover) focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&_svg]:size-[13px]"
        >
          <IconCloseGlyph aria-hidden />
        </Link>
</Tip>
      </div>
      <div className="dk-side-body">{children}</div>
    </section>
  );
}

/** While the item loads. */
export function TransactionPanelSk() {
  return (
    <div role="status" aria-label="Loading" className="flex flex-col gap-[16px]">
      {[196, 96, 140, 120].map((height, i) => (
        <SpSkeleton key={i} className="w-full rounded-(--sp-radius)" style={{ height }} />
      ))}
    </div>
  );
}
