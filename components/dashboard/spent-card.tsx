import { BalanceCard } from "@/components/spine-ui";
import { changeWithPercent, periodPhrase, previousName, type Dashboard } from "@/lib/dashboard-types";
import { signedMoney } from "@/lib/transactions-types";

/** The purple card: white text only. */
export function SpentCard({ d }: { d: Dashboard }) {
  return (
    <BalanceCard
      tag="Company"
      amountLabel={`Spent ${periodPhrase(d)}`}
      amount={signedMoney(d.totals.out, "out")}
      // A year has a short label, so the big amount keeps its room on a narrow phone. The footer says the exact days.
      detail={{ label: `vs ${d.period === "YEAR" ? d.previous.from.slice(0, 4) : previousName(d)}`, value: changeWithPercent(d.totals.out, d.previous.out) }}
      footer={{ label: `Spent ${previousName(d)}`, value: signedMoney(d.previous.out, "out") }}
    />
  );
}
