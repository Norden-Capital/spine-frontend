import Link from "next/link";

/** The last row of a short list on Home: the whole list, with the right filter. */
export function SeeMore({ href, label }: { href: string; label: string }) {
  return (
    <div className="px-[14px] pt-[6px] pb-[6px]">
      <Link
        href={href}
        aria-label={label}
        className="flex h-[36px] items-center justify-center rounded-full bg-(--sp-soft) text-[0.75rem] font-medium text-(--sp-text) outline-none transition-colors hover:bg-(--sp-divider) focus-visible:ring-3 focus-visible:ring-(--sp-ring)"
      >
        See more
      </Link>
    </div>
  );
}
