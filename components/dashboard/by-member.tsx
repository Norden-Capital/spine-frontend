import { SectionCard } from "@/components/spine-ui";
import { UserAvatar } from "@/components/nav/user-avatar";
import { seedOf } from "@/lib/avatar";
import { shareOf, shareText, type Dashboard } from "@/lib/dashboard-types";
import { expensesHref, ShareRow } from "./rows";

/** Spend per person: the owner only (the server sends null to members). */
export function ByMember({ d }: { d: Dashboard }) {
  const people = d.members?.filter((m) => Number(m.out) > 0) ?? [];
  if (people.length === 0) return null;
  return (
    <SectionCard title="By member">
      <div className="px-[14px] pb-[14px]" data-testid="dashboard-members">
        <ul className="space-y-[14px]">
          {people.map((m) => (
            <li key={m.user.id}>
              <ShareRow
                icon={<UserAvatar seed={seedOf(m.user)} />}
                name={m.user.name}
                amount={m.out}
                share={shareOf(m.out, d.totals.out)}
                note={`${shareText(shareOf(m.out, d.totals.out))} of spending`}
                tone="bg-(--sp-text)"
                href={expensesHref(d, { createdBy: m.user.id })}
              />
            </li>
          ))}
        </ul>
        <p className="mt-[12px] text-[0.625rem] leading-snug text-(--sp-text-faint)">Only the owner sees this block.</p>
      </div>
    </SectionCard>
  );
}
