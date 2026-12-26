"use client";

import Link from "next/link";
import { Scale } from "lucide-react";
import { useState } from "react";
import { PaymentStateBadge } from "@/components/payments/PaymentStateBadge";
import { TxIcon } from "@/components/transactions/TxIcon";
import { Banner } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { formatDateTime, formatQuantity } from "@/lib/format";
import { btnSecondary } from "@/lib/styles";
import { TYPE_LABELS } from "@/lib/tx-meta";
import type { Page, Payment } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const FILTERS = [
  { value: "outstanding", label: "Needs attention" },
  { value: "drafts", label: "Drafts" },
  { value: "confirmed", label: "Confirmed by you" },
  { value: "closed", label: "Closed" },
  { value: "all", label: "All" },
];

function legsSummary(p: Payment): string {
  const legs = p.transaction?.legs ?? [];
  const out = legs.filter((l) => l.direction === "out").map((l) => l.symbol).join(" + ");
  const inn = legs.filter((l) => l.direction === "in").map((l) => l.symbol).join(" + ");
  return out && inn ? `${out} → ${inn}` : out || inn;
}

export default function ReconciliationPage() {
  const { user } = useAuth();
  const [filter, setFilter] = useState("outstanding");
  const [page, setPage] = useState(1);
  const { data, error, loading } = useApi<Page<Payment>>(`/payments?filter=${filter}&page=${page}`);
  const timeZone = user?.timezone ?? "UTC";

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Reconciliation</h1>
        <p className="mt-1 max-w-2xl text-sm text-muted">
          P2P payments where you compare the amount you expected with the amount you report. Every figure
          is your own statement. Nothing here is verified by a bank.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter payments">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            aria-pressed={filter === f.value}
            onClick={() => {
              setFilter(f.value);
              setPage(1);
            }}
            className={`rounded-full px-4 py-2 text-sm font-medium transition ${
              filter === f.value ? "bg-brand text-white shadow-float" : "border border-line bg-white text-ink hover:bg-brand-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="rounded-card border border-line bg-white p-3 shadow-card">
        {error && <Banner kind="error">{error}</Banner>}
        {loading && <p className="p-4 text-sm text-muted">Loading...</p>}

        {data && data.data.length === 0 && (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand">
              <Scale className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-semibold">
              {filter === "outstanding" ? "Nothing needs your attention" : "No payments here"}
            </p>
            <p className="mt-1 max-w-sm text-sm text-muted">
              Add a payment record from a P2P transaction to start reconciling.
            </p>
            <Link href="/transactions" className={`${btnSecondary} mt-5`}>Go to transactions</Link>
          </div>
        )}

        {data && data.data.length > 0 && (
          <>
            <ul className="divide-y divide-line">
              {data.data.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/transactions/${p.transaction_id}`}
                    className="flex flex-wrap items-center gap-3 rounded-xl px-2 py-3 hover:bg-canvas"
                  >
                    {p.transaction && <TxIcon type={p.transaction.type} />}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {p.transaction ? TYPE_LABELS[p.transaction.type] : "Payment"}{" "}
                        <span className="text-muted">{legsSummary(p)}</span>
                      </p>
                      <p className="truncate text-xs text-muted">
                        {p.transaction ? formatDateTime(p.transaction.occurred_at, timeZone) : ""}
                        {p.transaction?.platform ? ` - ${p.transaction.platform}` : ""}
                      </p>
                    </div>
                    <div className="text-right text-xs text-muted">
                      <p>
                        Expected <span className="font-semibold text-ink">{formatQuantity(p.expected_amount)} {p.currency.symbol}</span>
                      </p>
                      <p>
                        Reported{" "}
                        <span className="font-semibold text-ink">
                          {p.actual_amount === null ? "-" : `${formatQuantity(p.actual_amount)} ${p.currency.symbol}`}
                        </span>
                      </p>
                    </div>
                    <PaymentStateBadge state={p.state} label={p.state_label} />
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line px-2 pt-3 text-sm text-muted">
              <span>
                Page {data.meta.current_page} of {data.meta.last_page} - {data.meta.total} payments
              </span>
              <div className="flex gap-2">
                <button className={btnSecondary} disabled={data.meta.current_page <= 1} onClick={() => setPage((n) => n - 1)}>
                  Previous
                </button>
                <button
                  className={btnSecondary}
                  disabled={data.meta.current_page >= data.meta.last_page}
                  onClick={() => setPage((n) => n + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}