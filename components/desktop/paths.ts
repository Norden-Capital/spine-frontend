// Which part of the app a path is, for the desktop frame (menu, tool pill, actions).

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export const isWalletPath = (path: string) => under(path, "/wallet");

/** The expense lists have their own search box (it searches while you type). */
export const hasOwnSearch = (path: string) => /^\/(wallet\/)?transactions\/?$/.test(path);

/** Rows of "Recent" on the desktop home. */
export const RECENT_ROWS = 8;

/** Desktop: these two addresses show the same page (desk-home.tsx). */
export const isHomePath = (path: string) => path === "/" || under(path, "/dashboard");

/** How tall the page's tool pill is, so the bell sits under it (0 = no pill). */
export function railHeight(path: string): number {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/wallet") return 98;
  if (isHomePath(p) || p === "/transactions" || p === "/wallet/transactions") return 126;
  if (/^\/(wallet\/)?transactions\/(new|[^/]+\/edit)$/.test(p)) return 86;
  if (/^\/balances\/(?!new$)[^/]+$/.test(p)) return 126;
  return 0;
}
