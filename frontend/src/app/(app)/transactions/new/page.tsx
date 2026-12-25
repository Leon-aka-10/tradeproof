"use client";

import Link from "next/link";
import { TransactionForm } from "@/components/transactions/TransactionForm";
import { Banner } from "@/components/ui";
import { useReferenceData } from "@/lib/useApi";

export default function NewTransactionPage() {
  const ref = useReferenceData();

  return (
    <section className="space-y-6">
      <div>
        <Link href="/transactions" className="text-sm text-muted hover:text-ink">← Transactions</Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Add transaction</h1>
        <p className="mt-1 text-sm text-muted">
          What you enter here is recorded as your own statement. TradeProof does not check it against
          any exchange or bank.
        </p>
      </div>
      {ref.error && <Banner kind="error">{ref.error}</Banner>}
      {ref.loading && <p className="text-sm text-muted">Loading...</p>}
      {ref.data && <TransactionForm {...ref.data} />}
    </section>
  );
}