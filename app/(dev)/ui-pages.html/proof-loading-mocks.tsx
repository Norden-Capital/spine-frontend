"use client";

// Proof image loading — DESIGN MOCK ONLY (dev). The real ProofGallery row look, with a photo that
// never arrives (skeleton) and one that is there (fades in).

import type { ReactNode } from "react";
import { PageHeader, SpPanel } from "@/components/spine-ui";
import { LoadingImage } from "@/components/transactions/loading-image";

/** Answers after 20 s: the image stays "loading" during the screenshot. */
const SLOW = "https://httpbin.org/delay/20";
const READY = "/icon-192.png";

function Row({ src, name }: { src: string; name: string }) {
  return (
    <div className="flex min-h-[64px] items-center gap-[12px] rounded-[16px] bg-(--sp-soft) py-[8px] pr-[10px] pl-[8px]">
      <span className="relative flex size-[48px] shrink-0 items-center justify-center overflow-hidden rounded-[10px] bg-(--sp-panel)">
        <LoadingImage src={src} alt="" className="size-full object-cover" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[0.8125rem] font-medium text-(--sp-text)">{name}</span>
        <span className="block text-[0.6875rem] text-(--sp-text-muted)">JPG · 929 KB</span>
      </span>
      <span className="text-[0.75rem] font-medium text-(--sp-text-muted)">Open</span>
    </div>
  );
}

function Proofs() {
  return (
    <div className="flex flex-col gap-[16px] pb-[24px]">
      <PageHeader title="Proof loading" subtitle="Top: still loading · Bottom: loaded" />
      <SpPanel title="Proof">
        <div className="flex flex-col gap-[8px]">
          <Row src={SLOW} name="17956330135197613639012412.jpg" />
          <Row src={READY} name="receipt-loaded.jpg" />
        </div>
      </SpPanel>
      <div className="relative flex h-[420px] items-center justify-center rounded-(--sp-radius) bg-black">
        <LoadingImage
          src={SLOW}
          alt=""
          className="max-h-full max-w-full object-contain"
          loader="spinner"
        />
        <span className="absolute top-[12px] left-[14px] text-[0.75rem] text-white/70">Full-screen viewer, loading</span>
      </div>
    </div>
  );
}

export const PROOF_LOADING_MOCKS: Record<string, () => ReactNode> = {
  "proof-loading": () => <Proofs />,
};
