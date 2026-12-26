"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { IconAdd } from "@/components/spine-ui";
import { Tip } from "@/components/ui/tip";
import { cn } from "@/lib/utils";

/**
 * Round black 44 "+" link for a list page header (right of the title), in
 * the kit IconButton "ink" look. Replaces the old floating "+" at the bottom.
 * A link, so the kit IconButton (a <button>) cannot be used here.
 */
export function HeaderAddLink({
  href,
  label,
  testId = "list-add",
  icon,
  plain,
}: {
  href: string;
  label: string;
  testId?: string;
  /** Another icon than "+". */
  icon?: ReactNode;
  /** White, for the second button. */
  plain?: boolean;
}) {
  return (
    <Tip label={label} side="bottom">
    <Link
      href={href}
      aria-label={label}
      data-testid={testId}
      className={cn(
        "flex size-[44px] shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-95 motion-reduce:active:scale-100 [&_svg]:size-[20px] [&_svg]:stroke-[1.6]",
        plain ? "bg-(--sp-icon-btn) text-(--sp-icon-btn-text) lg:hover:bg-(--dk-hover)" : "bg-(--sp-pill) text-(--sp-pill-text) hover:brightness-125",
      )}
    >
      {icon ?? <IconAdd aria-hidden />}
    </Link>
    </Tip>
  );
}
