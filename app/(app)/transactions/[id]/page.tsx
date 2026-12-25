import type { Metadata } from "next";
import { TransactionDetail } from "@/components/transactions/transaction-detail";

export const metadata: Metadata = { title: "Transaction" };

// Blocks on the server on purpose (session + URL data), so nothing flashes.
export const instant = false;

export default async function TransactionPage({ params }: PageProps<"/transactions/[id]">) {
  const { id } = await params;
  return <TransactionDetail id={id} />;
}
