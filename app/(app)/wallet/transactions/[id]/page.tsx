import type { Metadata } from "next";
import { WalletTxDetail } from "@/components/wallet/wallet-tx-detail";

export const metadata: Metadata = { title: "Wallet transaction" };

// Blocks on the server on purpose (session + URL data), so nothing flashes.
export const instant = false;

export default async function WalletTxPage({ params }: PageProps<"/wallet/transactions/[id]">) {
  const { id } = await params;
  return <WalletTxDetail id={id} />;
}
