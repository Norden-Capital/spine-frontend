import type { ReactNode } from "react";
import { SpSkeleton } from "@/components/spine-ui";
import { HOME_COLUMN, HOME_GRID } from "./desk-parts";
import { isHomePath, railHeight, RECENT_ROWS } from "./paths";

// Loading blocks of the desktop view: gray boxes only, never data. One of a few shapes per page.

const Box = ({ h, className = "" }: { h: number; className?: string }) => (
  <div className={`rounded-[24px] bg-(--sp-panel) p-[18px] ${className}`} style={{ height: h }}>
    <SpSkeleton className="h-[14px] w-[120px]" />
  </div>
);

function Table({ rows, title, fit }: { rows: number; title?: boolean; fit?: boolean }) {
  return (
    <div className={`min-w-0 rounded-[24px] bg-(--sp-panel) px-[18px] py-[14px] ${fit ? "dk-sk-fit" : ""}`}>
      {title ? <SpSkeleton className="mb-[14px] h-[14px] w-[120px]" /> : null}
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex h-[46px] items-center gap-[12px]">
          <SpSkeleton className="size-[30px] shrink-0" />
          <SpSkeleton className="h-[10px] w-[34%]" />
          <SpSkeleton className="h-[10px] w-[18%]" />
          <SpSkeleton className="ml-auto h-[10px] w-[72px]" />
        </div>
      ))}
    </div>
  );
}

/** Boxes for the blocks of the desktop home that wait for the numbers. */
export const HomeBoxes = ({ heights }: { heights: number[] }) => heights.map((h, i) => <Box key={i} h={h} />);

/** The desktop home before its numbers. By CSS only, and the cards and "Recent" are already in their final place. */
export function HomeWaiting({ cards, recent }: { cards: ReactNode; recent: ReactNode }) {
  return (
    <div className={HOME_GRID}>
      <div className={HOME_COLUMN}>
        {cards}
        <div className="dk-home-2 flex-col gap-[18px]">
          <HomeBoxes heights={[640, 480]} />
        </div>
      </div>
      <div className={HOME_COLUMN}>
        {recent}
        <HomeBoxes heights={[300, 400]} />
      </div>
      <div className="dk-home-3 flex-col gap-[18px]">
        <HomeBoxes heights={[290, 440, 290]} />
      </div>
    </div>
  );
}

const TITLES: [RegExp, string][] = [
  [/^\/$/, "Company"],
  [/^\/dashboard/, "Company"],
  [/^\/transactions$/, "Expenses"],
  [/^\/recurring$/, "Repeat expenses"],
  [/^\/balances$/, "Balances"],
  [/^\/wallet$/, "Wallet"],
  [/^\/settings$/, "Settings"],
];

function shape(path: string): ReactNode {
  if (isHomePath(path)) {
    return (
      <>
        <div className="dk-period flex h-[44px] w-[280px] items-center justify-between">
          <SpSkeleton className="size-[44px]" />
          <SpSkeleton className="h-[12px] w-[120px]" />
          <SpSkeleton className="size-[44px]" />
        </div>
        <HomeWaiting cards={<Box h={231} />} recent={<Table rows={RECENT_ROWS} title />} />
      </>
    );
  }
  if (path === "/wallet") {
    return (
      <div className="grid items-start gap-[18px] xl:grid-cols-[340px_minmax(0,1fr)]">
        <Box h={231} />
        <Table rows={8} title />
      </div>
    );
  }
  if (/^\/(wallet\/)?transactions$/.test(path)) return <Table rows={24} fit />;
  if (path === "/recurring") {
    return (
      <div className="grid grid-cols-[320px_minmax(0,1fr)] items-start gap-[18px]">
        <div className="flex flex-col gap-[16px]">
          <Box h={168} />
          <Box h={300} />
        </div>
        <Table rows={24} fit />
      </div>
    );
  }
  if (/\/(new|edit)$/.test(path)) {
    return (
      <div className="grid items-start gap-[18px] xl:grid-cols-[minmax(0,1fr)_360px]">
        <Box h={440} />
        <Box h={220} />
      </div>
    );
  }
  if (/^\/admin/.test(path) && !/^\/admin\/users\/./.test(path)) {
    return (
      <div className="dk-narrow">
        <Table rows={7} />
      </div>
    );
  }
  return (
    <div className="grid gap-[18px] xl:grid-cols-2">
      <Box h={220} />
      <Box h={220} />
      <Box h={160} />
      <Box h={160} />
    </div>
  );
}

export function DeskSkeleton({ path, noTitle }: { path: string; noTitle?: boolean }) {
  const p = path.replace(/\/+$/, "") || "/";
  const title = TITLES.find(([re]) => re.test(p))?.[1];
  const rail = railHeight(p);
  return (
    <div className="hidden flex-col gap-[16px] lg:flex">
      {rail ? (
        <span
          aria-hidden
          className="fixed top-[86px] left-[39px] w-[44px] rounded-full bg-(--sp-panel)"
          style={{ height: rail }}
        />
      ) : null}
      {noTitle ? null : (
        <div className="flex min-h-[44px] items-center">
          {title ? (
            <p className="text-[2rem] leading-tight font-medium tracking-tight text-(--sp-text)">{title}</p>
          ) : (
            <SpSkeleton className="h-[26px] w-[220px]" />
          )}
        </div>
      )}
      {shape(p)}
    </div>
  );
}
