"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Archive, Pencil, ShieldCheck } from "lucide-react";
import { useState, type ReactNode } from "react";
import { EvidencePanel } from "@/components/payments/EvidencePanel";
import { PaymentPanel } from "@/components/payments/PaymentPanel";
import { StatusBadge } from "@/components/transactions/TransactionRow";
import { TxIcon } from "@/components/transactions/TxIcon";
import { Banner } from "@/components/ui";
import { api, describeError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatDateTime, formatQuantity } from "@/lib/format";
import { PAYMENT_STATE_LABELS } from "@/lib/payment-meta";
import { btnPrimary, btnSecondary } from "@/lib/styles";
import { FEE_CATEGORIES, TYPE_LABELS, describe } from "@/lib/tx-meta";
import type { AuditEvent, PaymentState, Transaction } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const ACTION_LABELS: Record<string, string> = {
  created: "Recorded",
  updated: "Edited",
  archived: "Archived",
};

function eventLabel(e: AuditEvent): string {
  const c = (e.changes ?? {}) as {
    to?: string;
    after?: { original_name?: string };
    before?: { original_name?: string };
  };

  if (e.subject_type === "fiat_payment") {
    if (e.action === "created") return "Payment record created";
    if (e.action === "updated") return "Payment details edited";
    if (e.action === "state_changed" && c.to) {
      return `Payment: ${PAYMENT_STATE_LABELS[c.to as PaymentState] ?? c.to}`;
    }
  }

  if (e.subject_type === "evidence_file") {
    const name =
      c.after?.original_name ?? c.before?.original_name ?? "file";

    return e.action === "uploaded"
      ? `Evidence uploaded: ${name}`
      : `Evidence removed: ${name}`;
  }

  return ACTION_LABELS[e.action] ?? e.action;
}

function Card({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-card border border-line bg-white p-5 shadow-card">
      <h2 className="mb-4 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Detail({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="flex justify-between gap-4 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="break-all text-right font-medium">{value || "-"}</dd>
    </div>
  );
}

export default function TransactionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();

  const tx = useApi<{ data: Transaction }>(`/transactions/${id}`);
  const timeline = useApi<{ data: AuditEvent[] }>(
    `/transactions/${id}/timeline`
  );

  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  const timeZone = user?.timezone ?? "UTC";
  const t = tx.data?.data;

  async function archive() {
    setBusy(true);
    setProblem(null);

    try {
      await api(`/transactions/${id}`, { method: "DELETE" });
      setConfirming(false);
      tx.reload();
      timeline.reload();
    } catch (err) {
      setProblem(
        describeError(err).message ?? "Could not archive this record."
      );
    } finally {
      setBusy(false);
    }
  }

  if (tx.loading) {
    return <p className="text-sm text-muted">Loading...</p>;
  }

  if (tx.error || !t) {
    return (
      <section className="space-y-4">
        <Link
          href="/transactions"
          className="text-sm text-muted hover:text-ink"
        >
          ← Transactions
        </Link>

        <Banner kind="error">
          {tx.status === 404
            ? "Record not found."
            : (tx.error ?? "Could not load this record.")}
        </Banner>
      </section>
    );
  }

  const feeLabel = (c: string) =>
    FEE_CATEGORIES.find((f) => f.value === c)?.label ?? c;

  const refresh = () => {
    tx.reload();
    timeline.reload();
  };

  return (
    <section className="space-y-6">
      <Link
        href="/transactions"
        className="text-sm text-muted hover:text-ink"
      >
        ← Transactions
      </Link>

      <div className="flex flex-wrap items-center gap-4 rounded-card border border-line bg-white p-5 shadow-card">
        <TxIcon type={t.type} size="h-12 w-12" />

        <div className="min-w-0 flex-1">
          <h1 className="text-xl font-semibold tracking-tight">
            {TYPE_LABELS[t.type]}{" "}
            <span className="text-muted">{describe(t)}</span>
          </h1>

          <p className="text-sm text-muted">
            {formatDateTime(t.occurred_at, timeZone)} ({timeZone})
          </p>
        </div>

        <StatusBadge status={t.status} />

        {t.status === "recorded" && (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`/transactions/${t.id}/edit`}
              className={btnSecondary}
            >
              <Pencil className="h-4 w-4" aria-hidden="true" />
              Edit
            </Link>

            {confirming ? (
              <>
                <button
                  onClick={archive}
                  disabled={busy}
                  className={btnPrimary}
                >
                  {busy ? "Archiving..." : "Confirm archive"}
                </button>

                <button
                  onClick={() => setConfirming(false)}
                  className={btnSecondary}
                >
                  Cancel
                </button>
              </>
            ) : (
              <button
                onClick={() => setConfirming(true)}
                className={btnSecondary}
              >
                <Archive className="h-4 w-4" aria-hidden="true" />
                Archive
              </button>
            )}
          </div>
        )}
      </div>

      {problem && <Banner kind="error">{problem}</Banner>}

      {confirming && (
        <Banner kind="error">
          Archiving hides this record from your lists and locks it. Its
          history stays on file.
        </Banner>
      )}

      <div className="grid gap-6 lg:grid-cols-[2fr_1fr]">
        <div className="space-y-6">
          <Card title="Legs">
            <ul className="divide-y divide-line">
              {t.legs.map((l) => (
                <li
                  key={l.id}
                  className="flex flex-wrap items-start justify-between gap-3 py-3 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      {l.direction === "in" ? "Received" : "Given"}
                    </p>

                    <p className="text-sm text-muted">
                      {[l.wallet?.label, l.network?.name]
                        .filter(Boolean)
                        .join(" - ") || "No wallet or network"}
                    </p>

                    {l.tx_hash && (
                      <p className="mt-1 break-all font-mono text-xs text-muted">
                        {l.tx_hash}
                      </p>
                    )}
                  </div>

                  <p
                    className={`text-lg font-semibold ${
                      l.direction === "in" ? "text-success" : "text-danger"
                    }`}
                  >
                    {l.direction === "in" ? "+" : "-"}
                    {formatQuantity(l.quantity)} {l.asset.symbol}
                  </p>
                </li>
              ))}
            </ul>
          </Card>

          {t.fees.length > 0 && (
            <Card title="Fees">
              <ul className="divide-y divide-line">
                {t.fees.map((f) => (
                  <li
                    key={f.id}
                    className="flex items-center justify-between py-2 text-sm first:pt-0 last:pb-0"
                  >
                    <span className="text-muted">
                      {feeLabel(f.category)}
                    </span>

                    <span className="font-semibold">
                      {formatQuantity(f.amount)} {f.asset.symbol}
                    </span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {t.notes && (
            <Card title="Notes">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {t.notes}
              </p>
            </Card>
          )}

          <PaymentPanel tx={t} onChanged={refresh} />
          <EvidencePanel tx={t} onChanged={refresh} />
        </div>

        <div className="space-y-6">
          <Card title="Details">
            <dl className="space-y-3">
              <Detail label="Platform" value={t.platform} />
              <Detail label="Counterparty" value={t.counterparty} />
              <Detail label="Reference" value={t.reference} />
              <Detail
                label="Recorded"
                value={formatDateTime(t.created_at, timeZone)}
              />
              <Detail
                label="Last edited"
                value={formatDateTime(t.updated_at, timeZone)}
              />
            </dl>
          </Card>

          <section className="bg-brand-gradient rounded-card p-5 text-white shadow-float">
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/15">
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            </span>

            <h2 className="mt-3 font-semibold">Entered by you</h2>

            <p className="mt-1 text-sm leading-relaxed text-white/85">
              Every value on this page, including uploaded files and
              payment amounts, is your own statement. None of it has
              been checked against an exchange or a bank.
            </p>
          </section>

          <Card title="History">
            {timeline.loading && (
              <p className="text-sm text-muted">Loading...</p>
            )}

            {timeline.error && (
              <p className="text-sm text-danger">{timeline.error}</p>
            )}

            <ol className="space-y-4">
              {timeline.data?.data.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full bg-brand" />

                  <div>
                    <p className="text-sm font-medium">{eventLabel(e)}</p>

                    <p className="text-xs text-muted">
                      {formatDateTime(e.created_at, timeZone)}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </section>
  );
}
