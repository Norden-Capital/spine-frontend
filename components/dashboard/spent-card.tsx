import { BalanceCard } from "@/components/spine-ui";
import { changeWithPercent, periodPhrase, previousName, type Dashboard } from "@/lib/dashboard-types";
import { signedMoney } from "@/lib/transactions-types";

/** The purple card: white text only. The only file to change for the cut-out corner with its button. */
export function SpentCard({ d }: { d: Dashboard }) {
  return (
    <BalanceCard
      tag="Company"
      amountLabel={`Spent ${periodPhrase(d)}`}
      amount={signedMoney(d.totals.out, "out")}
      detail={{ label: `vs ${previousName(d)}`, value: changeWithPercent(d.totals.out, d.previous.out) }}
      footer={{ label: "In · Net", value: `${signedMoney(d.totals.in, "in")} · ${signedMoney(d.totals.net, "net")}` }}
    />
  );
}
