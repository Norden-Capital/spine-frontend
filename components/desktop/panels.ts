"use client";

import { useSyncExternalStore } from "react";

/**
 * Desktop: the panels at the right (every side sheet, "Coming up", Alerts). They have one size and one place, and
 * only one is open: a new one slides in above, and the one before closes behind it (`data-behind`, desktop.css),
 * so the page does not move. A second click on the button that opened a panel closes it.
 */
export type Panel = {
  /** The box around it. */
  el: () => HTMLElement | null;
  close: () => void;
  /** A sheet (it is not inside .dk-shell): the shell gets `data-panel`, and the page makes room. */
  sheet?: boolean;
};
type Entry = Panel & { opener: Element | null; parent: Entry | null };

let top: Entry | null = null;
let clicked: { button: Element | null; at: number } = { button: null, at: 0 };
/** A copy of a panel that was removed in this very moment (another item: a new sheet takes its place). */
let removed: HTMLElement | null = null;
const listeners = new Set<() => void>();
const waiting = new WeakMap<HTMLElement, number>();

/** Longer than dk-stay in desktop.css: the new one covers it by then, and the closed sheet has asked where the keyboard goes. */
const BEHIND_MS = 600;
/** A panel that opens later than this after a click was not opened by that button. */
const OPENED_BY_MS = 1_000;

function changed() {
  document.querySelector(".dk-shell")?.toggleAttribute("data-panel", sheetOpen());
  listeners.forEach((tell) => tell());
}
function sheetOpen() {
  for (let p = top; p; p = p.parent) if (p.sheet) return true;
  return false;
}

/** It stays where it is, under the new one, until that covers it. */
export function putBehind(el: HTMLElement | null) {
  if (!el) return;
  clearTimeout(waiting.get(el));
  el.setAttribute("data-behind", "");
  waiting.set(el, window.setTimeout(() => endBehind(el), BEHIND_MS));
}

/** It is covered (or it opens again): no longer behind. It goes at once, not with the closing movement. */
export function endBehind(el: HTMLElement | null) {
  if (!el?.hasAttribute("data-behind")) return;
  clearTimeout(waiting.get(el));
  el.setAttribute("data-gone", "");
  el.removeAttribute("data-behind");
  void el.offsetWidth; // the browser takes the new place now, without a transition
  el.removeAttribute("data-gone");
}

/** Call it when a panel opens; call the answer when it closes. */
export function openPanel(panel: Panel): () => void {
  const now = clicked.button;
  const entry: Entry = { ...panel, opener: now && Date.now() - clicked.at < OPENED_BY_MS ? now : null, parent: null };
  const before = top;
  if (before?.sheet && now && before.el()?.contains(now)) {
    // Opened from inside a sheet (a step of it): that one must stay.
    entry.parent = before;
    top = entry;
  } else {
    top = entry;
    for (let p = before; p; p = p.parent) {
      putBehind(p.el());
      p.close();
    }
  }
  if (removed) {
    const ghost = removed;
    removed = null;
    document.body.append(ghost);
    setTimeout(() => ghost.remove(), BEHIND_MS);
  }
  changed();
  return () => {
    if (top === entry) top = entry.parent;
    else for (let p = top; p; p = p.parent) if (p.parent === entry) p.parent = entry.parent;
    changed();
  };
}

/** An open sheet leaves the page at once (React removes it). If a new one comes in the same moment, it slides over a copy. */
export function panelRemoved(el: HTMLElement | null) {
  if (!el?.isConnected) return;
  const copy = el.cloneNode(true) as HTMLElement;
  copy.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
  copy.inert = true;
  copy.setAttribute("aria-hidden", "true");
  copy.setAttribute("data-behind", "");
  removed = copy;
  setTimeout(() => {
    if (removed === copy) removed = null;
  }, 0);
}

export function closePanels() {
  for (let p = top; p; p = p.parent) p.close();
}

/** Is a sheet open at the right? (The desktop Home has fewer columns then.) */
export const useSheetOpen = () =>
  useSyncExternalStore(
    (tell) => {
      listeners.add(tell);
      return () => listeners.delete(tell);
    },
    sheetOpen,
    () => false,
  );

if (typeof window !== "undefined") {
  // Before React sees the click.
  window.addEventListener(
    "click",
    (e) => {
      const button = e.target instanceof Element ? e.target.closest("button, [role=button]") : null;
      if (button && top?.sheet && top.opener === button) {
        e.preventDefault();
        e.stopImmediatePropagation();
        top.close();
        return;
      }
      clicked = { button, at: Date.now() };
    },
    true,
  );
}
