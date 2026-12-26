"use client";

import { usePathname } from "next/navigation";
import { Rail } from "@/components/desktop/rail";
import { IconCategories, IconDelete, IconUsers, PageHeader, Segmented } from "@/components/spine-ui";

const TABS = [
  { value: "/admin/users", label: "Users", icon: <IconUsers /> },
  { value: "/admin/categories", label: "Categories", icon: <IconCategories /> },
  { value: "/admin/trash", label: "Trash", icon: <IconDelete /> },
];

const tabOf = (path: string) => TABS.find((t) => path === t.value || path.startsWith(`${t.value}/`))?.value ?? "";

/** Desktop: the same tabs as icons, on the left edge. Also on the loading page, so they never blink. */
export function AdminRail({ path }: { path: string }) {
  return <Rail label="Admin" value={tabOf(path)} items={TABS.map((t) => ({ ...t, href: t.value }))} />;
}

/**
 * "Admin" title + page tabs (Segmented links) at the top of the owner
 * pages. Hidden on one user's page: it has its own header with a back button.
 */
export function AdminTabs() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin/users/")) return null;
  return (
    <>
      <PageHeader title="Admin" />
      <AdminRail path={pathname} />
      <Segmented
        className="lg:hidden"
        label="Admin"
        value={tabOf(pathname)}
        items={TABS.map(({ value, label }) => ({ value, label, href: value }))}
      />
    </>
  );
}
