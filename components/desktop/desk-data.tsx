"use client";

import { createContext, use, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { useDates } from "@/components/prefs/prefs-provider";
import { RechargeSheet } from "@/components/balances/balance-actions";
import { api } from "@/lib/api";
import type { Balance, BalanceList } from "@/lib/balances-types";
import type { ComingItem, Dashboard } from "@/lib/dashboard-types";
import { todayIn } from "@/lib/prefs";
import type { Occurrence } from "@/lib/recurring-types";
import { CARDS_COOKIE, isHomePath, SIDE_COOKIE, type CardsList } from "./paths";
import { endBehind, openPanel, putBehind } from "./panels";
import { useDesktop } from "./use-desktop";

/** null = that part could not be loaded (the other parts still show). */
export type DeskData = {
  due: Occurrence[] | null;
  balances: BalanceList | null;
  coming: ComingItem[] | null;
  /** The dashboard of this month (Home shows it). null also when the page brought another period. */
  month: Dashboard | null;
};

/** One at a time: "Coming up" or your alerts. */
export type DeskSide = "coming" | "alerts" | null;
const sideBox = (side: DeskSide) => document.getElementById(side === "alerts" ? "desk-alerts" : "coming-up");

type DeskValue = {
  /** Of the person logged in; null = no name set. */
  firstName: string | null;
  /** null until the first answer. */
  data: DeskData | null;
  loading: boolean;
  today: string;
  reload: () => void;
  /** Data the page already has from the server, so it is not loaded a second time. */
  offer: (part: Partial<DeskData>) => void;
  recharge: (b: Balance) => void;
  /** What the right column shows; null = closed. */
  side: DeskSide;
  setSide: (side: DeskSide) => void;
  /** This list shows cards, not rows. */
  hasCards: (list: CardsList) => boolean;
  switchCards: (list: CardsList) => void;
};
const DeskContext = createContext<DeskValue | null>(null);

export function useDesk(): DeskValue {
  const v = use(DeskContext);
  if (!v) throw new Error("useDesk must be used inside <DeskProvider>");
  return v;
}

/** The title of the desktop Home (and of its loading page). */
export function useWelcome(): string {
  const name = use(DeskContext)?.firstName?.trim();
  return name ? `Welcome back, ${name}` : "Welcome back";
}

/** A page change loads it again only when the last answer is older than this. */
const FRESH_MS = 30_000;
/** Home and Dashboard bring their own data (`offer`): wait this long for it, then load all of it here. */
const WAIT_MS = 2_500;

/**
 * Company data of the desktop frame ("Coming up" and the Recharge menu). It loads in the
 * browser, after the page and only on a desktop window: it never holds a page back, and a
 * failure stays inside the column. It loads again when the server sends new page data
 * (after a save) and when you change page.
 */
export function DeskProvider({
  sideOpen,
  cards: savedCards,
  firstName,
  children,
}: {
  sideOpen: boolean;
  /** The cookie: "balances.dates". */
  cards: string;
  firstName: string | null;
  children: ReactNode;
}) {
  const [side, show] = useState<DeskSide>(sideOpen ? "coming" : null);
  const sideNow = useRef(side);
  const setSide = useCallback((next: DeskSide) => {
    if (next && sideNow.current && next !== sideNow.current) putBehind(sideBox(sideNow.current));
    if (next) endBehind(sideBox(next));
    sideNow.current = next;
    // Only "Coming up" is still open after a reload.
    document.cookie = `${SIDE_COOKIE}=${next === "coming" ? 1 : 0}; path=/; max-age=31536000; samesite=lax`;
    show(next);
  }, []);
  const [cards, setCards] = useState(() => savedCards.split("."));
  const hasCards = useCallback((list: CardsList) => cards.includes(list), [cards]);
  const switchCards = useCallback(
    (list: CardsList) => {
      const next = cards.includes(list) ? cards.filter((x) => x !== list) : [...cards.filter(Boolean), list];
      document.cookie = `${CARDS_COOKIE}=${next.join(".")}; path=/; max-age=31536000; samesite=lax`;
      setCards(next);
    },
    [cards],
  );
  const desktop = useDesktop();
  // One panel at a time, with the sheets (panels.ts).
  useLayoutEffect(() => {
    if (desktop && side) return openPanel({ el: () => sideBox(side), close: () => setSide(null) });
  }, [desktop, side, setSide]);
  const pathname = usePathname();
  const pathNow = useRef(pathname);
  useEffect(() => {
    pathNow.current = pathname;
  }, [pathname]);
  const dates = useDates();
  const today = todayIn(dates.settings.zone);
  const [data, setData] = useState<DeskData | null>(null);
  const [loading, setLoading] = useState(false);
  const [sheet, setSheet] = useState<{ b: Balance; open: boolean } | null>(null);
  // This sheet is not part of a page: it closes when you go to another one, like the others.
  const [sheetPath, setSheetPath] = useState(pathname);
  if (sheetPath !== pathname) {
    setSheetPath(pathname);
    if (sheet?.open) setSheet({ ...sheet, open: false });
  }
  const run = useRef(0);
  const loadedAt = useRef(0);
  const offered = useRef<{ part: Partial<DeskData>; at: number } | null>(null);
  /** The planned load, and if it waits for the page's data. */
  const plan = useRef({ timer: 0, waiting: false });

  const load = useCallback(async (has: Partial<DeskData>) => {
    const mine = ++run.current;
    setLoading(true);
    const [due, balances, coming] = await Promise.allSettled([
      has.due ?? api<Occurrence[]>("/recurring/due"),
      has.balances ?? api<BalanceList>("/balances"),
      has.coming ? null : api<Dashboard>("/reports/dashboard?period=MONTH"),
    ]);
    if (mine !== run.current) return; // a newer load is on its way
    loadedAt.current = Date.now();
    const got = coming.status === "fulfilled" ? coming.value : null;
    setData((old) => ({
      due: due.status === "fulfilled" ? due.value : (old?.due ?? null),
      balances: balances.status === "fulfilled" ? balances.value : (old?.balances ?? null),
      coming: has.coming ?? got?.coming.items ?? old?.coming ?? null,
      // Not the old one when the page brought another period: it can be out of date.
      month: has.coming ? (has.month ?? null) : (got ?? old?.month ?? null),
    }));
    setLoading(false);
  }, []);
  const reload = useCallback(() => load({}), [load]);

  const start = useCallback(
    (ms: number, waiting: boolean) => {
      window.clearTimeout(plan.current.timer);
      plan.current = {
        waiting,
        timer: window.setTimeout(() => {
          plan.current.waiting = false;
          const o = offered.current;
          void load(o && Date.now() - o.at < 1_000 ? o.part : {});
        }, ms),
      };
    },
    [load],
  );
  const offer = useCallback(
    (part: Partial<DeskData>) => {
      offered.current = { part, at: Date.now() };
      if (plan.current.waiting) start(0, false);
      else if (loadedAt.current) setData((old) => old && { ...old, ...part });
    },
    [start],
  );
  const loadSoon = useCallback(() => {
    const brought = offered.current && Date.now() - offered.current.at < 1_000;
    const wait = isHomePath(pathNow.current) && !brought;
    start(wait ? WAIT_MS : 50, wait);
    return () => window.clearTimeout(plan.current.timer);
  }, [start]);

  // New page data from the server (`children` changes on router.refresh): load now.
  useEffect(() => {
    if (desktop) return loadSoon();
  }, [desktop, children, loadSoon]);

  useEffect(() => {
    if (desktop && loadedAt.current && Date.now() - loadedAt.current > FRESH_MS) return loadSoon();
  }, [desktop, pathname, loadSoon]);

  const value = useMemo<DeskValue>(
    () => ({ firstName, data, loading, today, reload: () => void reload(), offer, recharge: (b) => setSheet({ b, open: true }), side, setSide, hasCards, switchCards }),
    [firstName, data, loading, today, reload, offer, side, setSide, hasCards, switchCards],
  );
  return (
    <DeskContext value={value}>
      {children}
      {sheet ? (
        <RechargeSheet
          key={`${sheet.b.id}-${sheet.b.guess}`}
          b={sheet.b}
          today={today}
          categoryText={sheet.b.category.name}
          open={sheet.open}
          onOpenChange={(open) => setSheet({ b: sheet.b, open })}
        />
      ) : null}
    </DeskContext>
  );
}
