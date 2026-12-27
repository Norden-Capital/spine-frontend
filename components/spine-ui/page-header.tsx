import type { ReactNode } from "react";
import Link from "next/link";
import { IconBack } from "./icons";
import { cn } from "@/lib/utils";

export type PageHeaderProps = {
  title: string;
  /** Small gray line under the title. */
  subtitle?: ReactNode;
  /** Round back button left of the title. With `deskBack` too: on a phone only. */
  back?: { href: string; label: string };
  /** Desktop only: an arrow on the title's line, no circle. (A phone has its own button in `action`.) */
  deskBack?: { href: string; label: string };
  /** Right side, e.g. an IconButton (close, more). */
  action?: ReactNode;
  className?: string;
};

/**
 * Title of an inner page, under the TopBar. Back = 44 round button (like
 * the top bar). Title 22 / Medium, subtitle 11 gray. Text in rem, so the
 * text-size preference applies.
 */
export function PageHeader({ title, subtitle, back, deskBack, action, className }: PageHeaderProps) {
  return (
    <div className={cn("sp-page-header flex min-h-[44px] items-center gap-[12px]", className)}>
      {back ? (
        <Link
          href={back.href}
          aria-label={back.label}
          className={cn(
            "flex size-[44px] shrink-0 items-center justify-center rounded-full bg-(--sp-icon-btn) text-(--sp-icon-btn-text) outline-none focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-95 [&_svg]:size-[24px]",
            deskBack && "lg:hidden",
          )}
        >
          <IconBack />
        </Link>
      ) : null}
      {deskBack ? (
        <Link
          href={deskBack.href}
          aria-label={deskBack.label}
          title={deskBack.label}
          // As high as one line of the title (2rem × 1.25) and starting with it: in its middle, not the header's.
          className="-mr-[4px] -ml-[8px] hidden h-[2.5rem] w-[36px] shrink-0 items-center justify-center self-start rounded-[12px] text-(--sp-text) outline-none hover:text-(--sp-text-muted) focus-visible:ring-3 focus-visible:ring-(--sp-ring) lg:-mt-[0.25rem] lg:flex [&_svg]:size-[26px]"
        >
          <IconBack />
        </Link>
      ) : null}
      <div className="min-w-0 flex-1">
        <h1 className="-my-[0.125em] line-clamp-2 text-[1.375rem] leading-[1.5] font-medium [overflow-wrap:anywhere] text-(--sp-text)">{title}</h1>
        {subtitle ? (
          <p className="mt-[calc(3px-0.125em)] -mb-[0.125em] truncate text-[0.6875rem] leading-[1.5] text-(--sp-text-muted)">{subtitle}</p>
        ) : null}
      </div>
      {action ? <div className={cn("shrink-0", deskBack && !back && "lg:hidden")}>{action}</div> : null}
    </div>
  );
}
