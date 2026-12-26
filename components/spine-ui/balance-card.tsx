import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { SpineLogo } from "./spine-logo";
import { SpMoney, type MoneyDirection } from "./sp-money";
import { GlassRims } from "./glass";
import { FitText } from "./fit-text";

export type BalanceCardProps = {
  /** Small text top-right, e.g. "Company". */
  tag?: ReactNode;
  /** Label over the big amount, e.g. "This month". */
  amountLabel: string;
  /** Already formatted, e.g. "$3,922.40". */
  amount: string;
  /**
   * Small block right of the amount, e.g. "Expenses" / "24". Set `direction`
   * when the value is money in / out: plain card text with its sign (no pill, no colour).
   */
  detail?: { label: string; value: ReactNode; direction?: MoneyDirection };
  /** Bottom-left block, e.g. "Name" / "Sam Tremblay". `direction` like detail. */
  footer?: { label: string; value: string; direction?: MoneyDirection };
  /** Sits in the cut-out bottom-right corner, e.g. <AddPill />. */
  action?: ReactNode;
  /**
   * Apple-style frosted glass: the card colour as a 72-88% tint + backdrop blur
   * and light rims (liquid-glass-react values). Text stays AA. Solid card with
   * "reduce transparency" or no backdrop-filter. Best in <SwapStack glass>.
   */
  glass?: boolean;
  className?: string;
};

// Inverse corner (glass card): paints the page color outside a 16px circle, so the card
// gets a round convex corner next to the cut-out.
const INVERSE_CORNER =
  "pointer-events-none absolute size-[16px] bg-[radial-gradient(circle_at_0_0,transparent_15.5px,var(--sp-bg)_16px)]";

/** The card's colour. The desktop hover of the back card changes it (desktop.css, .sp-card-fill). */
const FILL = "bg-(--sp-fill)";

/**
 * The solid card with the cut-out, `children` = what sits in it. Three pieces of one colour that lie
 * over each other (24 px, 1 px), and no page colour on top of the card: at a zoom like 110% or 125%
 * pieces that only touch, or a cover over the card, show a thin line at their edges.
 */
function CutCard({ children }: { children: ReactNode }) {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col">
      <span aria-hidden className={cn(FILL, "relative -z-10 flex-1 rounded-t-(--sp-radius) rounded-br-[16px]")} />
      <div className="flex">
        <span aria-hidden className={cn(FILL, "relative -z-10 -mt-[24px] flex-1 rounded-br-[16px] rounded-bl-(--sp-radius)")} />
        <div className="pointer-events-auto relative pt-[6px] pl-[6px]">
          {/* Under the card's pieces: hides the back card of the stack in the cut-out and its two corners. */}
          <span aria-hidden className="sp-cut-cover absolute -top-[17px] -right-px -bottom-px -left-[17px] -z-20 bg-(--sp-bg)" />
          <span
            aria-hidden
            className="absolute -top-px -left-px -z-10 size-[17px] bg-[radial-gradient(circle_at_100%_100%,transparent_15.5px,var(--sp-fill)_16px)]"
          />
          {children}
        </div>
      </div>
    </div>
  );
}

/**
 * Front card of the stack. All sizes measured from the reference (pt):
 * 180 tall (--sp-card-more makes it taller: the desktop home), full width (339 at 375), radius 22, text at fixed positions.
 * The bottom-right corner is cut out around `action` (6pt gap, radius 16),
 * like the reference "Add Card" notch. Needs a plain --sp-bg behind it.
 */
export function BalanceCard({ tag, amountLabel, amount, detail, footer, action, glass, className }: BalanceCardProps) {
  return (
    <section
      className={cn(
        "relative h-[calc(180px+var(--sp-card-more,0px))] rounded-(--sp-radius) leading-[1.5] text-(--sp-card-front-text)",
        glass ? "sp-glass-card" : "sp-card-fill isolate",
        !glass && !action && FILL,
        className
      )}
    >
      {glass ? <GlassRims /> : null}
      <SpineLogo className="absolute top-[17px] left-[16px]" />
      {tag ? <span className="absolute top-[21px] right-[18px] -my-[0.25em] text-[13px]">{tag}</span> : null}

      <p className="absolute top-[calc(60px+var(--sp-card-more,0px)*0.45)] left-[17px] -my-[0.25em] text-[12px] text-(--sp-card-front-muted)">{amountLabel}</p>
      {/* Amount and detail share one row: the amount gets smaller to fit, never under the detail. */}
      <div className="absolute top-[calc(68px+var(--sp-card-more,0px)*0.5)] right-[18px] left-[16px] flex h-[52px] items-center gap-[12px]">
        <FitText max={34} min={20} className="min-w-0 flex-1 font-semibold tabular-nums">
          {amount}
        </FitText>
        {detail ? (
          <div className="shrink-0 text-right">
            <p className="-my-[0.25em] text-[10px] text-(--sp-card-front-muted)">{detail.label}</p>
            <p className="mt-[calc(3.5px-0.25em)] -mb-[0.25em] text-[14.5px] font-medium tabular-nums">
              {detail.direction ? <SpMoney direction={detail.direction} on="card">{detail.value}</SpMoney> : detail.value}
            </p>
          </div>
        ) : null}
      </div>

      {footer ? (
        <div className={cn("absolute top-[calc(132px+var(--sp-card-more,0px))] left-[17px]", action ? "right-[150px]" : "right-[18px]")}>
          <p className="-my-[0.25em] text-[12px] text-(--sp-card-front-muted)">{footer.label}</p>
          <p className="mt-[calc(5px-0.25em)] -mb-[0.25em] truncate text-[14.5px] font-medium">
            {footer.direction ? <SpMoney direction={footer.direction} on="card">{footer.value}</SpMoney> : footer.value}
          </p>
        </div>
      ) : null}

      {action && !glass ? <CutCard>{action}</CutCard> : null}
      {action && glass ? (
        <div className="absolute right-0 bottom-0 rounded-tl-[16px] bg-(--sp-bg) pt-[6px] pl-[6px]">
          <span aria-hidden className={cn(INVERSE_CORNER, "right-0 bottom-full")} />
          <span aria-hidden className={cn(INVERSE_CORNER, "right-full bottom-0")} />
          {action}
        </div>
      ) : null}
    </section>
  );
}
