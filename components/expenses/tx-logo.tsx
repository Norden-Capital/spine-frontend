"use client";

import { useState } from "react";
import { CategoryIcon } from "@/components/expenses/category-icon";
import { cn } from "@/lib/utils";

type Props = { logoUrls?: string[] | null; icon: string; onCard?: boolean };

/**
 * The shop's logo (from the API's `logoUrls`) in the round icon slot.
 * Tries each URL in order; when one fails (or is a tiny blank picture) it
 * moves to the next, and after the last one it shows the category icon.
 * While any URL of the list is still loading: a gray pulsing circle (skeleton),
 * white 30% on the purple card (`onCard`). No URLs: the category icon at once.
 * It fills the circle it is put in (rows 33, hero 44, picker 48).
 */
export function TxLogo({ logoUrls, icon, onCard }: Props) {
  const urls = logoUrls ?? [];
  // A new list starts again at the first URL.
  return <LogoChain key={urls.join("\n")} urls={urls} icon={icon} onCard={onCard} />;
}

/** Smaller than this (px) = a blank placeholder, not a real logo. */
const MIN_WIDTH = 8;

/**
 * The Google icon backup (`google.com/s2/favicons`, last in the list) answers 16px or less
 * with its gray globe when it has no icon: that counts as "no logo" too.
 */
const GOOGLE_S2 = /^https?:\/\/(www\.)?google\.com\/s2\/favicons/i;
function tooSmall(src: string, naturalWidth: number): boolean {
  return GOOGLE_S2.test(src) ? naturalWidth <= 16 : naturalWidth < MIN_WIDTH;
}

function LogoChain({ urls, icon, onCard }: { urls: string[]; icon: string; onCard?: boolean }) {
  const [index, setIndex] = useState(0);
  // The URL that has finished loading (a good logo), if any.
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const src = urls[index];

  if (!src) return <CategoryIcon name={icon} />;

  const done = loadedSrc === src;
  // Only move on once per URL (onError and the mount check can both fire).
  const next = () => setIndex((cur) => (cur === index ? cur + 1 : cur));
  const check = (img: HTMLImageElement) => {
    if (tooSmall(src, img.naturalWidth)) next();
    else setLoadedSrc(src);
  };

  return (
    <span className="relative block size-full">
      {/* Stays for the whole URL list: only the final logo (or category icon) replaces it. */}
      {!done && (
        <span
          aria-hidden
          className={cn(
            "absolute inset-0 animate-pulse rounded-full motion-reduce:animate-none",
            // On the purple card: white only (card rule).
            onCard ? "bg-white/30" : "bg-[color-mix(in_oklab,var(--sp-text)_14%,transparent)]"
          )}
        />
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- outside logo URLs in a list; next/image adds nothing here. */}
      <img
        key={src}
        src={src}
        alt=""
        referrerPolicy="no-referrer"
        loading="lazy"
        decoding="async"
        // White tile in light and dark, so dark or odd logos look clean.
        // Kept in the page at opacity 0 while loading, so lazy loading still starts.
        className={cn(
          "absolute inset-0 size-full rounded-full bg-white object-contain p-[18%] ring-1 ring-black/5 dark:ring-white/10",
          "transition-opacity duration-200 motion-reduce:transition-none",
          done ? "opacity-100" : "opacity-0"
        )}
        onError={next}
        onLoad={(e) => check(e.currentTarget)}
        // An image from the server HTML or the cache can finish before React listens: check once on mount.
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) check(img);
        }}
      />
    </span>
  );
}
