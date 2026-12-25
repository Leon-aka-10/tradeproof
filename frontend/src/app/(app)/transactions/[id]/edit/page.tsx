"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { TransactionForm } from "@/components/transactions/TransactionForm";
import { Banner } from "@/components/ui";
import type { Transaction } from "@/lib/types";
import { useApi, useReferenceData } from "@/lib/useApi";

export default function EditTransactionPage() {
  const { id } = useParams<{ id: string }>();
  const tx = useApi<{ data: Transaction }>(`/transactions/${id}`);
  const ref = useReferenceData();

  const existing = tx.data?.data;

  return (
    <section className="space-y-6">
      <div>
        <Link href={`/transactions/${id}`} className="text-sm text-muted hover:text-ink">← Back to record</Link>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Edit transaction</h1>
        <p className="mt-1 text-sm text-muted">
          Saving replaces the legs and fees and adds an entry to the history. Earlier versions are kept.
        </p>
      </div>
      {(tx.error || ref.error) && <Banner kind="error">{tx.status === 404 ? "Record not found." : (tx.error ?? ref.error)}</Banner>}
      {(tx.loading || ref.loading) && <p className="text-sm text-muted">Loading...</p>}
      {existing?.status === "archived" && (
        <Banner kind="error">Archived records cannot be edited.</Banner>
      )}
      {existing && existing.status === "recorded" && ref.data && (
        <TransactionForm key={existing.id} {...ref.data} existing={existing} />
      )}
    </section>
  );
}