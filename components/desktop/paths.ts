// Which part of the app a path is, for the desktop frame (menu, tool pill, actions).

const under = (path: string, base: string) => path === base || path.startsWith(`${base}/`);

export const isWalletPath = (path: string) => under(path, "/wallet");

/** The expense lists and Admin > Users have their own search box (it searches while you type). */
export const hasOwnSearch = (path: string) => /^\/((wallet\/)?transactions|admin\/users)\/?$/.test(path);

/** This browser keeps "Coming up" open ("1"). A cookie, so the server draws it right at once. Closed by default. */
export const SIDE_COOKIE = "spine-coming-up";

/** Rows of "Recent" on the desktop home. */
export const RECENT_ROWS = 8;

/** Desktop: these two addresses show the same page (desk-home.tsx). */
export const isHomePath = (path: string) => path === "/" || under(path, "/dashboard");

/** How tall the page's tool pill is, for the loading page (0 = no pill). */
export function railHeight(path: string): number {
  const p = path.replace(/\/+$/, "") || "/";
  if (p === "/transactions" || p === "/wallet/transactions") return 124;
  if (/^\/(wallet\/)?transactions\/(new|[^/]+\/edit)$/.test(p)) return 84;
  if (/^\/balances\/(?!new$)[^/]+$/.test(p)) return 124;
  return 0;
}
