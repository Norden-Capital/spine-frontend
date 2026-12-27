import type { ReactNode } from "react";
import { PageHeader, SpSkeleton } from "@/components/spine-ui";
import { AdminRail } from "@/components/nav/admin-tabs";
import { SettingsTop } from "@/components/nav/settings-top";
import { SettingsSideSk } from "@/components/settings/settings-side-sk";
import { useDesk, useWelcome } from "./desk-data";
import { HOME_COLUMN, HOME_GRID } from "./desk-parts";
import { WalletRail } from "@/components/nav/wallet-rail";
import { hasWalletRail, isHomePath, railHeight } from "./paths";
import { LEAST_ROWS } from "./use-balanced";

// Loading blocks of the desktop view: gray boxes only, never data. They use the same header and the
// same boxes (dk-… classes) as the real pages, so everything is already in its place.

const PANEL = "rounded-[24px] bg-(--sp-panel)";

/** A card. `fill`: it takes the free height of its column. */
const Box = ({ h, fill, className = "" }: { h: number; fill?: boolean; className?: string }) => (
  <div className={`${PANEL} p-[18px] ${fill ? "grow" : ""} ${className}`} style={fill ? { minHeight: h } : { height: h }}>
    <SpSkeleton className="h-[14px] w-[120px]" />
  </div>
);

/** Balances: as rows or as cards, like the page. */
function BalanceRows() {
  return useDesk().hasCards("balances") ? (
    <div className="dk-bal-cards">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} className="h-[246px] rounded-[22px] bg-(--sp-soft)" />
      ))}
    </div>
  ) : (
    <>
      <div className="h-[40px]" />
      <Rows n={24} h={60} icon={38} />
    </>
  );
}

/** The purple card. */
const Front = ({ h, sun }: { h: number; /** The wallet's yellow. */ sun?: boolean }) => (
  <div className={`rounded-[22px] p-[18px] opacity-40 ${sun ? "bg-(--sp-card-back)" : "bg-(--sp-card-front)"}`} style={{ height: h }} />
);

function Rows({ n, h = 46, icon = 30, more = true }: { n: number; h?: number; icon?: number; more?: boolean }) {
  return Array.from({ length: n }, (_, i) => (
    <div key={i} className="flex shrink-0 items-center gap-[12px] px-[10px]" style={{ height: h }}>
      <SpSkeleton className="shrink-0" style={{ width: icon, height: icon }} />
      <SpSkeleton className="h-[10px] w-[34%]" />
      {more ? <SpSkeleton className="h-[10px] w-[18%]" /> : null}
      <SpSkeleton className="ml-auto h-[10px] w-[72px]" />
    </div>
  ));
}

/** A card with a title and lines. */
const Table = ({ rows, className = "" }: { rows: number; className?: string }) => (
  <div className={`${PANEL} min-w-0 px-[8px] py-[14px] ${className}`}>
    <SpSkeleton className="mb-[14px] ml-[10px] h-[14px] w-[120px]" />
    <Rows n={rows} />
  </div>
);

/** Repeat, Balances, Admin: the wide panel and the narrow column. */
function Two({ children, side, wide, left }: { children: ReactNode; side: ReactNode; wide?: boolean; left?: boolean }) {
  return (
    <div className={`dk-rep-box ${wide ? "dk-rep-wide" : ""} ${left ? "dk-rep-left" : ""}`}>
      <div className="dk-rep-grid">
        <div className="dk-table dk-rep-table dk-sk-cut">{children}</div>
        <div className="dk-rep-side flex flex-col gap-[14px]">{side}</div>
      </div>
    </div>
  );
}
/** One thing's page: the narrow column at the left, cards at the right. */
const Split = ({ children, side }: { children: ReactNode; side: ReactNode }) => (
  <div className="dk-rep-box dk-rep-left">
    <div className="dk-rep-grid">
      <div className="dk-rep-side flex flex-col gap-[14px]">{side}</div>
      <div className="dk-rep-main">{children}</div>
    </div>
  </div>
);
const PanelTitle = () => <SpSkeleton className="mt-[20px] mb-[14px] ml-[10px] h-[14px] w-[130px]" />;
const Fill = () => (
  <div className={`dk-rep-fill ${PANEL} p-[18px]`}>
    <SpSkeleton className="h-[14px] w-[120px]" />
  </div>
);

/** The desktop home before its numbers. By CSS only; the cards and "Recent" are already in their final place. */
export function HomeWaiting({ cards, recent }: { cards: ReactNode; recent: ReactNode }) {
  return (
    <div className={HOME_GRID}>
      <div className={HOME_COLUMN}>
        {cards}
        <div className="dk-home-2 grow flex-col gap-[18px]">
          <Box h={345} />
          <Box h={447} />
          <Box h={292} fill />
        </div>
      </div>
      <div className={HOME_COLUMN}>
        <Box h={455} />
        {/* Two columns: these are here; three: in the last one. */}
        <div className="dk-home-less flex-col gap-[18px]">
          <Box h={333} />
        </div>
        <Box h={482} />
        {recent}
      </div>
      <div className="dk-home-3 flex-col gap-[18px]">
        <Box h={394} />
        <Box h={437} />
        <Box h={249} />
        <Box h={273} fill />
      </div>
    </div>
  );
}

const TITLES: [RegExp, string, string?][] = [
  [/^\/$/, "Welcome back", "Norden Capital · your team's expenses"],
  [/^\/dashboard/, "Welcome back", "Norden Capital · your team's expenses"],
  [/^\/transactions$/, "Expenses", "Company"],
  [/^\/recurring$/, "Repeat expenses", "A reminder on each date. Nothing is added by itself."],
  [/^\/balances$/, "Balances", "Company · accounts you top up"],
  [/^\/wallet$/, "Wallet", "Personal · only you"],
  [/^\/wallet\/transactions$/, "Wallet transactions", "\u00a0"],
  [/^\/balances\/new$/, "New balance", "Company"],
  [/^\/wallet\/budgets$/, "Budgets", "Monthly limits. Tap one to see its details."],
  [/^\/wallet\/goals$/, "Goals", "Money you put aside. It leaves your balance until you take it out."],
  [/^\/wallet\/recurring$/, "Recurring", "Added for you on each date. You get an alert the day before."],
  [/^\/wallet\/categories$/, "Categories", "Only for your wallet."],
  [/^\/admin/, "Admin"],
];

const isList = (p: string) => /^\/(wallet\/)?transactions$/.test(p);
/** The pages as high as the window (.dk-fit). */
const isFitPath = (p: string) =>
  isList(p) || /^\/(recurring(\/due\/[^/]+)?|admin\/users\/[^/]+|balances(\/(?!new$)[^/]+)?|wallet(\/(goals|recurring|budgets(\/[^/]+)?|transactions\/(?!new$)[^/]+))?)$/.test(p);
const isSettings = (p: string) => /^\/settings/.test(p);
const isAdmin = (p: string) => /^\/admin/.test(p) && !/^\/admin\/users\/./.test(p);

/** The page's own round buttons, at the right of the header. */
function buttons(p: string): ReactNode {
  const n = isList(p) ? 2 : p === "/balances" ? 2 : p === "/recurring" ? 1 : 0;
  return n ? (
    <div className="flex gap-[8px]">
      {Array.from({ length: n }, (_, i) => (
        <SpSkeleton key={i} className="size-[44px]" />
      ))}
    </div>
  ) : undefined;
}

/** The settings as rows: a name at the left, a box at the right. */
function SettingsRows({ path }: { path: string }) {
  const rows = path.endsWith("/preferences") ? [160, 140, 124, 250] : path.endsWith("/security") ? [44, 116] : path.endsWith("/notifications") ? [44, 128] : [214, 250];
  return (
    <div className="px-[14px]">
      {rows.map((h, i) => (
        <div key={i} className="flex gap-[32px] border-b border-(--sp-divider) py-[24px] last:border-0">
          <div className="w-[clamp(190px,30cqw,270px)] shrink-0">
            <SpSkeleton className="h-[12px] w-[110px]" />
            <SpSkeleton className="mt-[10px] h-[9px] w-[80%]" />
          </div>
          <SpSkeleton className="max-w-[620px] flex-1 rounded-[18px]" style={{ height: h }} />
        </div>
      ))}
    </div>
  );
}

function shape(path: string): ReactNode {
  if (isHomePath(path)) {
    return (
      <>
        <span aria-hidden className="dk-dates size-[44px] rounded-full bg-(--sp-panel)" />
        <HomeWaiting cards={<Front h={275} />} recent={<Table rows={LEAST_ROWS.recent} className="h-[321px]" />} />
      </>
    );
  }
  if (isList(path)) {
    return (
      <>
        <div className="dk-no-chips-sk">
          <div className="sp-search-bar flex gap-[8px]">
            <SpSkeleton className="h-[44px] flex-1" />
            <SpSkeleton className="size-[44px]" />
          </div>
        </div>
        <div className={`dk-sk-fit ${PANEL} px-[8px] py-[12px]`}>
          <div className="h-[30px]" />
          <Rows n={24} />
        </div>
      </>
    );
  }
  if (path === "/recurring" || path === "/wallet/recurring") {
    return (
      <Two side={<><Front h={187} sun={path !== "/recurring"} /><Fill /></>}>
        <div className="h-[28px]" />
        <PanelTitle />
        <Rows n={24} h={60} icon={38} />
      </Two>
    );
  }
  if (path === "/wallet/budgets" || path === "/wallet/goals") {
    return (
      <Two side={<><Front h={187} sun /><Fill /></>}>
        <PanelTitle />
        <div className="dk-wcards">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={`rounded-[22px] bg-(--sp-soft) ${path === "/wallet/goals" ? "h-[118px]" : "h-[174px]"}`} />
          ))}
        </div>
      </Two>
    );
  }
  if (path === "/balances") {
    return (
      <Two side={<><Front h={187} /><Fill /></>}>
        <PanelTitle />
        <BalanceRows />
      </Two>
    );
  }
  if (path === "/admin/categories" || path === "/wallet/categories") {
    return (
      <>
        <span aria-hidden className="dk-cat-add size-[44px] rounded-full bg-(--sp-panel)" />
      <div className="dk-cat-grid">
        {[0, 1].map((n) => (
          <div key={n} className={`${PANEL} dk-sk-cut p-[8px]`}>
            <div className="flex h-[44px] items-center pl-[12px]">
              <SpSkeleton className="h-[14px] w-[90px]" />
            </div>
            <Rows n={24} h={60} icon={33} more={false} />
          </div>
        ))}
      </div>
      </>
    );
  }
  if (isAdmin(path)) {
    const users = path === "/admin/users";
    return (
      <Two
        wide={users}
        side={
          <>
            {users ? (
              <div className="dk-user-cards">
                <Front h={152} />
                <div className="h-[152px] rounded-[26px] bg-(--dk-in) opacity-60" />
              </div>
            ) : (
              <Front h={187} />
            )}
            <Fill />
          </>
        }
      >
        <div className="h-[40px]" />
        <Rows n={24} h={60} icon={38} />
      </Two>
    );
  }
  if (path === "/wallet") {
    return (
      <Split side={<><Front h={275} sun /><Fill /></>}>
        <div className="grid grid-cols-2 gap-[14px]">
          <Box h={187} />
          <Box h={187} />
        </div>
        <Table rows={24} className="dk-rep-fill dk-sk-cut" />
      </Split>
    );
  }
  if (/^\/balances\/(?!new$)[^/]+$/.test(path)) {
    return (
      <Split side={<><Front h={261} /><div className="h-[52px] rounded-full bg-(--sp-soft)" /><Fill /></>}>
        <div className="grid grid-cols-3 gap-[8px]">
          {[0, 1, 2].map((n) => (
            <div key={n} className="h-[101px] rounded-[18px] bg-(--sp-panel)" />
          ))}
        </div>
        <Table rows={24} className="dk-rep-fill dk-sk-cut" />
      </Split>
    );
  }
  if (/^\/(recurring\/due|admin\/users|wallet\/transactions|wallet\/budgets)\/(?!new$)[^/]+$/.test(path)) {
    return (
      <Split side={<><Front h={path.startsWith("/admin") ? 208 : 187} sun={path.startsWith("/wallet")} /><Fill /></>}>
        <Table rows={6} className="dk-rep-fill dk-sk-cut" />
      </Split>
    );
  }
  if (/^\/balances\/(new|[^/]+\/edit)$/.test(path)) {
    const edit = path !== "/balances/new";
    return (
      <div className="@container">
        <div className="dk-bf" data-edit={edit ? "" : undefined}>
          {["a", "b", "q", "l"].map((n) => (
            <div key={n} className={`dk-bf-${n}`}>
              <div className={`${PANEL} grow p-[18px] ${n === "a" ? "" : "h-full min-h-[200px]"}`}>
                <SpSkeleton className="h-[14px] w-[90px]" />
              </div>
            </div>
          ))}
          <div className="dk-bf-p">
            <Front h={187} />
            <div className="h-[64px]" />
          </div>
        </div>
      </div>
    );
  }
  if (/\/transactions\/(new|[^/]+\/edit)$/.test(path)) {
    const wallet = path.startsWith("/wallet");
    return (
      <div className="@container">
        <div className="dk-form" data-two={wallet ? "" : undefined}>
          {(wallet ? [0, 1] : [0, 1, 2]).map((n) => (
            <div key={n} className={`${PANEL} min-h-[460px] p-[18px]`}>
              <SpSkeleton className="h-[14px] w-[90px]" />
            </div>
          ))}
        </div>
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
  if (isSettings(path)) {
    return (
      <Two left side={<SettingsSideSk />}>
        <SettingsRows path={path} />
      </Two>
    );
  }
  return (
    <div className="grid max-w-[1100px] items-start gap-[18px] xl:grid-cols-2">
      <Box h={220} />
      <Box h={220} />
      <Box h={160} />
      <Box h={160} />
    </div>
  );
}

export function DeskSkeleton({ path, noTitle, inside }: { path: string; noTitle?: boolean; /** In the settings layout: only the panel is new. */ inside?: boolean }) {
  const welcome = useWelcome();
  const p = path.replace(/\/+$/, "") || "/";
  const known = TITLES.find(([re]) => re.test(p) && (re.source !== "^\\/admin" || isAdmin(p)));
  const rail = railHeight(p);
  // One user: inside the Admin layout, but with its own title.
  const oneUser = /^\/admin\/users\/[^/]+$/.test(p);
  if (isSettings(p) && inside) {
    return (
      <div className="hidden lg:block">
        <SettingsRows path={p} />
      </div>
    );
  }
  const fit =
    isSettings(p) || p === "/wallet/categories"
      ? "dk-adm"
      : isAdmin(p) && !oneUser
        ? noTitle
          ? "dk-grow"
          : "dk-adm"
        : isFitPath(p)
          ? "dk-fit dk-fit-col"
          : "";
  return (
    <div className={`hidden flex-col gap-[16px] lg:flex ${fit}`}>
      {rail ? (
        <span
          aria-hidden
          className="fixed top-[calc(50svh+28px)] left-[20px] w-[44px] -translate-y-1/2 rounded-full bg-(--sp-panel)"
          style={{ height: rail }}
        />
      ) : null}
      {hasWalletRail(p) ? (
        <WalletRail
          path={p}
          below={isList(p) ? <span aria-hidden className="h-[124px] w-[44px] rounded-full bg-(--sp-panel)" /> : undefined}
        />
      ) : null}
      {isSettings(p) ? (
        <SettingsTop path={p} />
      ) : noTitle && !oneUser ? null : known ? (
        <PageHeader title={isHomePath(p) ? welcome : known[1]} subtitle={known[2]} action={buttons(p)} />
      ) : (
        <div className="sp-page-header flex min-h-[50px] items-center gap-[12px]">
          <SpSkeleton className="h-[26px] w-[220px]" />
        </div>
      )}
      {/* The real one: going from one Admin page to the next, only the cards change. */}
      {isAdmin(p) && !noTitle ? <AdminRail path={p} /> : null}
      {shape(p)}
    </div>
  );
}
