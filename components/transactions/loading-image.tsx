"use client";

import { useState } from "react";
import { IconFile } from "@/components/spine-ui";
import { cn } from "@/lib/utils";

/**
 * A private image (proof file) that stays hidden until it is fully downloaded and decoded, then
 * fades in whole: no half-drawn picture while a big photo comes in.
 * While it loads: `skeleton` = a pulsing gray block that fills the parent (small thumbnail),
 * `spinner` = a small turning ring in the middle (full-screen viewer).
 */
export function LoadingImage({
  src,
  alt,
  className,
  loader = "skeleton",
}: {
  src: string;
  alt: string;
  className?: string;
  loader?: "skeleton" | "spinner";
}) {
  const [done, setDone] = useState(false);
  const [failed, setFailed] = useState(false);
  // A broken or unreachable file: a plain file icon, not the browser's broken-picture look.
  if (failed)
    return (
      <span className="flex size-full items-center justify-center text-(--sp-text-muted) [&_svg]:size-[22px]">
        <IconFile aria-hidden />
      </span>
    );
  return (
    <>
      {!done &&
        (loader === "skeleton" ? (
          <span
            aria-hidden
            className="absolute inset-0 animate-pulse bg-[color-mix(in_oklab,var(--sp-text)_14%,transparent)] motion-reduce:animate-none"
          />
        ) : (
          <span role="status" aria-label="Loading" className="absolute inset-0 flex items-center justify-center">
            <span className="block size-[32px] animate-spin rounded-full border-[3px] border-white/25 border-t-white motion-reduce:animate-none" />
          </span>
        ))}
      {/* eslint-disable-next-line @next/next/no-img-element -- private file behind the session */}
      <img
        src={src}
        alt={alt}
        decoding="async"
        onLoad={() => setDone(true)}
        onError={() => setFailed(true)}
        // Already in the cache (back to the page): it can finish before React listens.
        ref={(img) => {
          if (img?.complete && img.naturalWidth > 0) setDone(true);
        }}
        className={cn(
          "transition-opacity duration-200 motion-reduce:transition-none",
          done ? "opacity-100" : "opacity-0",
          className
        )}
      />
    </>
  );
}
