"use client";

import { catchError } from "next/error";
import { SectionCard } from "@/components/spine-ui";

/** One block with an error shows this; the rest of the page stays. */
export const SafeBlock = catchError(({ title }: { title: string }) => (
  <SectionCard title={title}>
    <p className="px-[14px] pt-[4px] pb-[12px] text-[0.75rem] leading-snug text-(--sp-text-muted)">
      This part could not be shown.
    </p>
  </SectionCard>
));
