"use client";

import { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { Drawer } from "@base-ui/react/drawer";
import { openPanel, panelRemoved } from "@/components/desktop/panels";
import { useDesktop } from "@/components/desktop/use-desktop";
import { cn } from "@/lib/utils";
import { IconCloseGlyph } from "./icons";

export type BottomSheetProps = {
  /** Controlled open state (leave out for uncontrolled with `trigger`). */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Element that opens the sheet, e.g. <SpButton>Filter</SpButton>. */
  trigger?: React.ReactElement;
  title: string;
  description?: string;
  children: ReactNode;
  /** Fixed bottom area, e.g. the main SpButton (full width). */
  footer?: ReactNode;
  /** Where to render (default: <body>). Set it to keep a .light/.dark wrapper. */
  container?: HTMLElement | null;
  className?: string;
  /**
   * Desktop: a small window in the middle, for a yes / no question or picking a day. Without it the
   * sheet is a section at the right, beside the page, which you can still use. No difference on a phone.
   */
  small?: boolean;
};

const EASE = "ease-[cubic-bezier(0.32,0.72,0,1)]";

/**
 * Bottom sheet (Base UI Drawer): panel color, top radius 22, handle
 * 36 × 5, title 16 / Medium, 18 side padding like the page. Swipe down
 * or tap outside to close. Stays above the iPhone home bar.
 */
export function BottomSheet({
  open,
  onOpenChange,
  trigger,
  title,
  description,
  children,
  footer,
  container,
  className,
  small,
}: BottomSheetProps) {
  const side = useDesktop() && !small;
  // The page stays usable beside the section, so you can leave it: then the section closes too.
  const close = useRef<() => void>(undefined);
  useEffect(() => {
    close.current = side && open ? () => onOpenChange?.(false) : undefined;
  });
  useEffect(() => {
    const path = window.location.pathname;
    return () => {
      const shut = close.current;
      // The address changes just after the page is hidden.
      if (shut) setTimeout(() => window.location.pathname !== path && shut(), 0);
    };
  }, []);
  // One panel at a time (panels.ts): this one closes the one before, and the page makes room.
  const box = useRef<HTMLDivElement>(null);
  /** The same box, also just after React removed it. */
  const lastBox = useRef<HTMLDivElement>(null);
  const shown = Boolean(side && open);
  useLayoutEffect(() => {
    if (shown) return openPanel({ el: () => (lastBox.current = box.current), close: () => close.current?.(), sheet: true });
  }, [shown]);
  const isShown = useRef(false);
  useLayoutEffect(() => {
    isShown.current = shown;
  });
  useLayoutEffect(() => {
    const at = box;
    return () => {
      if (isShown.current) panelRemoved(at.current);
    };
  }, []);
  return (
    <Drawer.Root
      open={open}
      onOpenChange={onOpenChange ? (o) => onOpenChange(o) : undefined}
      modal={!side}
      disablePointerDismissal={side}
      swipeDirection={side ? "right" : "down"}
    >
      {trigger ? <Drawer.Trigger render={trigger} /> : null}
      <Drawer.Portal container={container ?? undefined}>
        <Drawer.Backdrop
          className={cn(
            "fixed inset-0 z-40 min-h-dvh bg-(--sp-backdrop) opacity-[calc(1-var(--drawer-swipe-progress))] transition-opacity duration-[400ms]",
            EASE,
            "data-ending-style:opacity-0 data-starting-style:opacity-0 data-swiping:duration-0 motion-reduce:transition-none",
            side && "hidden",
          )}
        />
        <Drawer.Viewport
          ref={box}
          data-side-sheet={side ? "" : undefined}
          className="sp-sheet-viewport fixed inset-0 z-50 flex items-end justify-center">
          <Drawer.Popup
            // Closed behind a new panel: the keyboard stays in the new one.
            finalFocus={side ? () => !lastBox.current?.hasAttribute("data-behind") : undefined}
            className={cn(
              "sp sp-sheet flex max-h-[85dvh] w-full max-w-[430px] flex-col rounded-t-(--sp-radius) bg-(--sp-sheet) text-(--sp-text) outline-none",
              "[transform:translateY(var(--drawer-swipe-movement-y))] transition-transform duration-[400ms]",
              EASE,
              "data-ending-style:[transform:translateY(100%)] data-starting-style:[transform:translateY(100%)] data-swiping:select-none motion-reduce:transition-none",
              className
            )}
          >
            <div aria-hidden className="sp-sheet-handle mx-auto mt-[8px] h-[5px] w-[36px] shrink-0 rounded-full bg-(--sp-sheet-handle)" />
            <div className="sp-sheet-head shrink-0 px-(--sp-gutter) pt-[16px] pb-[12px] leading-[1.5]">
              {side ? (
                <Drawer.Close
                  aria-label="Close"
                  className="float-right -mt-[8px] ml-[10px] flex size-[36px] items-center justify-center rounded-full bg-(--sp-soft) outline-none hover:bg-(--sp-soft-hover) focus-visible:ring-3 focus-visible:ring-(--sp-ring) [&_svg]:size-[13px]"
                >
                  <IconCloseGlyph aria-hidden />
                </Drawer.Close>
              ) : null}
              <Drawer.Title className="-my-[0.25em] text-[16px] font-medium">{title}</Drawer.Title>
              {description ? (
                <Drawer.Description className="mt-[8px] text-[11px] leading-[1.5] text-(--sp-text-muted)">
                  {description}
                </Drawer.Description>
              ) : null}
            </div>
            <Drawer.Content className="sp-sheet-body min-h-0 flex-1 overflow-y-auto overscroll-contain px-(--sp-gutter) pb-[12px]">
              {children}
            </Drawer.Content>
            {footer ? (
              <div className="sp-sheet-foot shrink-0 px-(--sp-gutter) pt-[8px] pb-[calc(env(safe-area-inset-bottom)+16px)]">
                {footer}
              </div>
            ) : (
              <div aria-hidden className="h-[calc(env(safe-area-inset-bottom)+8px)] shrink-0" />
            )}
          </Drawer.Popup>
        </Drawer.Viewport>
      </Drawer.Portal>
    </Drawer.Root>
  );
}

/** Close button for inside a BottomSheet: wraps any element, e.g. <SpButton>. */
export function BottomSheetClose({ children }: { children: React.ReactElement }) {
  return <Drawer.Close render={children} />;
}
