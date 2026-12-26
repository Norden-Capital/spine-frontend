import { SpSkeleton } from "@/components/spine-ui";

/** settings-side.tsx while it loads. */
export function SettingsSideSk() {
  return (
    <>
      <div className="h-[205px] shrink-0 rounded-(--sp-radius) bg-(--sp-card-front) opacity-40" />
      <div className="dk-rep-fill flex flex-col gap-[6px] rounded-[24px] bg-(--sp-panel) p-[14px]">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="flex h-[36px] items-center gap-[12px]">
            <SpSkeleton className="size-[33px] shrink-0 rounded-[10px]" />
            <SpSkeleton className="h-[10px] w-[45%]" />
          </div>
        ))}
      </div>
    </>
  );
}
