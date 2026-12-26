"use client";

import { createContext, use, useEffect, useMemo, useOptimistic, useState, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { closePanels } from "./panels";
import { SidePanel } from "./side-panel";
import { isDesktopNow } from "./use-desktop";

type Beside = {
  /** The open item; the clicked one at once, before the server answers. */
  open: string | null;
  opening: boolean;
  show: (id: string) => void;
};

const BesideContext = createContext<Beside | null>(null);

/** The list's side: null when the list has no panel (wallet). */
export const useBeside = () => use(BesideContext);

/** As long as --dk-move in desktop.css. */
const OUT_MS = 340;

/**
 * Desktop: a list with one item open beside it (?open=<id>). On the click the panel comes in with `skeleton`
 * while the list gets narrower, the server fills it, and on close it goes the same way. On a phone the address shows only the item.
 */
export function OpenBeside({
  open,
  closeHref,
  label,
  skeleton,
  item,
  children,
}: {
  open: string | null;
  closeHref: string;
  label: string;
  skeleton: ReactNode;
  /** The open item, from the server. */
  item: ReactNode;
  /** The list. */
  children: ReactNode;
}) {
  const router = useRouter();
  const [opening, start] = useTransition();
  const [want, setWant] = useOptimistic(open);

  // What the panel showed last: it stays in it while the panel slides out.
  const [last, setLast] = useState(item);
  if (open && want === open && last !== item) setLast(item);

  const [before, setBefore] = useState(want);
  const [leaving, setLeaving] = useState(false);
  if (before !== want) {
    setBefore(want);
    setLeaving(!want && isDesktopNow());
  }
  useEffect(() => {
    if (!leaving) return;
    const t = setTimeout(() => setLeaving(false), OUT_MS);
    return () => clearTimeout(t);
  }, [leaving]);

  // A small window has no room for the list, the item and a panel: the newest stays.
  useEffect(() => {
    if (want && window.matchMedia("(min-width: 64rem) and (max-width: 79.999rem)").matches) closePanels();
  }, [want]);

  const value = useMemo<Beside>(
    () => ({
      open: want,
      opening,
      show(id) {
        if (id === want) return;
        const q = new URLSearchParams(window.location.search);
        q.set("open", id);
        start(() => {
          setWant(id);
          router.push(`${window.location.pathname}?${q}`, { scroll: false });
        });
      },
    }),
    [want, opening, router, setWant],
  );
  const close = () =>
    start(() => {
      setWant(null);
      router.push(closeHref, { scroll: false });
    });

  return (
    <BesideContext value={value}>
      <div className="dk-split dk-fit">
        <div className={cn("dk-fit-col flex min-w-0 flex-col gap-4", open && "max-lg:hidden")}>{children}</div>
        {want || leaving ? (
          <div className="dk-side-slot" data-leaving={want ? undefined : ""}>
            <SidePanel closeHref={closeHref} label={label} onClose={close}>
              {want && want !== open ? skeleton : (last ?? skeleton)}
            </SidePanel>
          </div>
        ) : null}
      </div>
    </BesideContext>
  );
}
