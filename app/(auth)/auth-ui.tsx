import type { ReactNode } from "react";
import Link from "next/link";
import { IconBack } from "@/components/spine-ui";
import { cn } from "@/lib/utils";

// Small parts shared by the login / password pages (not routes).

/** Pass to the kit AuthHeader: logo, title and subtitle in the middle of the page. */
export const AUTH_HEADER_CENTER = "flex flex-col items-center text-center";

/** Same look as SpButton (size lg), for a <Link>: the kit button is a <button> only. */
const LINK_BUTTON =
  "inline-flex h-[52px] items-center justify-center gap-[8px] rounded-full px-[24px] text-[14px] leading-snug font-medium whitespace-nowrap transition outline-none select-none " +
  "focus-visible:ring-3 focus-visible:ring-(--sp-ring) active:scale-[0.98] lg:h-[44px] lg:text-[13px] [&_svg]:size-[18px] [&_svg]:shrink-0 [&_svg]:stroke-[1.8]";

export function linkButton(variant: "primary" | "secondary" = "primary", className?: string) {
  return cn(
    LINK_BUTTON,
    variant === "primary"
      ? "bg-(--sp-chip-active) text-(--sp-chip-active-text) hover:opacity-90"
      : "bg-[color-mix(in_oklab,var(--sp-text)_7%,transparent)] text-(--sp-text) hover:bg-[color-mix(in_oklab,var(--sp-text)_11%,transparent)]",
    className
  );
}

/** To the login page. Phone: "Back to log in". Desktop: a chevron and "Back". */
export function BackToLogin({ className }: { className?: string }) {
  return (
    <Link href="/login" aria-label="Back to log in" className={linkButton("secondary", className)}>
      <span className="lg:hidden">Back to log in</span>
      <span className="hidden items-center gap-[6px] lg:inline-flex">
        <IconBack aria-hidden className="-ml-[4px]" />
        Back
      </span>
    </Link>
  );
}

/** Send / save and Back. Phone: under each other. Desktop: one row, a small Back at the left, the main button takes the rest. */
export const AUTH_ACTIONS = "space-y-[16px] lg:flex lg:flex-row-reverse lg:gap-[10px] lg:space-y-0 lg:pt-[8px]";
export const AUTH_MAIN = "mt-[8px] w-full lg:mt-0 lg:w-auto lg:flex-1";
export const AUTH_BACK = "flex w-full lg:w-[104px] lg:shrink-0";

/** Message box above a form: red for errors, green for good news. */
export function Notice({ tone, children }: { tone: "danger" | "success"; children: ReactNode }) {
  return (
    <p
      role={tone === "danger" ? "alert" : "status"}
      className={cn(
        "rounded-[16px] px-[16px] py-[14px] text-[0.8125rem] leading-snug",
        tone === "danger"
          ? "bg-[color-mix(in_oklab,var(--sp-danger)_12%,var(--sp-panel))] text-(--sp-danger)"
          : "bg-[color-mix(in_oklab,var(--sp-success)_12%,var(--sp-panel))] text-(--sp-success)"
      )}
    >
      {children}
    </p>
  );
}
