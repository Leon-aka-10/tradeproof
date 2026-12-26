"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { PaymentStateBadge } from "@/components/payments/PaymentStateBadge";
import { Provenance } from "@/components/payments/Provenance";
import { Banner, TextAreaField, TextField } from "@/components/ui";
import { api, describeError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { cleanAmount, formatDateTime, formatQuantity } from "@/lib/format";
import type { ProvenanceKind } from "@/lib/payment-meta";
import { btnPrimary, btnSecondary } from "@/lib/styles";
import type { PaymentAction, Transaction, TxType } from "@/lib/types";

type Mode = "none" | "create" | "edit" | "reconcile" | "confirm" | "dispute" | "close";

function actionLabel(action: PaymentAction, type: TxType): string {
  switch (action) {
    case "reconcile":
      return type === "p2p_sale" ? "Record amount received" : "Record amount paid";
    case "confirm":
      return "Confirm";
    case "dispute":
      return "Dispute";
    case "close":
      return "Close";
    case "submit":
      return "Submit";
  }
}

function Figure({ label, value, kind }: { label: string; value: string; kind: ProvenanceKind }) {
  return (
    <div className="rounded-xl bg-canvas p-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-1 text-lg font-semibold">{value}</dd>
      <div className="mt-1.5">
        <Provenance kind={kind} />
      </div>
    </div>
  );
}

function InlineForm({
  title,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
  children,
}: {
  title: string;
  submitLabel: string;
  busy: boolean;
  onSubmit: (e: FormEvent) => void;
  onCancel: () => void;
  children?: ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} className="mt-4 space-y-4 rounded-xl border border-line p-4">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "Saving..." : submitLabel}
        </button>
        <button type="button" onClick={onCancel} className={btnSecondary}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function PaymentPanel({ tx, onChanged }: { tx: Transaction; onChanged: () => void }) {
  const { user } = useAuth();
  const timeZone = user?.timezone ?? "UTC";
  const payment = tx.payment;
  const fiatLeg = tx.legs.find((l) => l.asset.type === "fiat");

  const [mode, setMode] = useState<Mode>("none");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [expected, setExpected] = useState("");
  const [method, setMethod] = useState("");
  const [reference, setReference] = useState("");
  const [actual, setActual] = useState("");
  const [note, setNote] = useState("");
  const [reason, setReason] = useState("");

  function open(next: Mode) {
    setMode(next);
    setMessage(null);
    setErrors({});
    setExpected(payment?.expected_amount ?? fiatLeg?.quantity ?? "");
    setMethod(payment?.payment_method ?? "");
    setReference(payment?.reference ?? "");
    setActual(payment?.actual_amount ?? payment?.expected_amount ?? "");
    setNote("");
    setReason("");
  }

  async function run(path: string, method: "POST" | "PATCH", body?: unknown) {
    setBusy(true);
    setMessage(null);
    setErrors({});
    try {
      await api(path, { method, body });
      setMode("none");
      onChanged();
    } catch (err) {
      const d = describeError(err);
      setErrors(d.fieldErrors);
      setMessage(d.message ?? "Please fix the highlighted fields.");
    } finally {
      setBusy(false);
    }
  }

  if (tx.type !== "p2p_sale" && tx.type !== "p2p_purchase") return null;

  const archived = tx.status === "archived";
  const sale = tx.type === "p2p_sale";
  const p = payment;

  const submit = (fn: () => void) => (e: FormEvent) => {
    e.preventDefault();
    fn();
  };

  return (
    <section className="rounded-card border border-line bg-white p-5 shadow-card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Payment reconciliation</h2>
        {p && <PaymentStateBadge state={p.state} label={p.state_label} />}
      </div>

      {message && (
        <div className="mb-4">
          <Banner kind="error">{message}</Banner>
        </div>
      )}

      {!p && mode !== "create" && (
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-muted">
            Compare the fiat amount you expected with what you report {sale ? "receiving" : "paying"}. You
            enter both amounts yourself, and TradeProof calculates the difference.
          </p>
          {archived ? (
            <p className="text-xs text-muted">Archived records cannot be changed.</p>
          ) : fiatLeg ? (
            <button className={btnPrimary} onClick={() => open("create")}>
              Record expected payment
            </button>
          ) : null}
        </div>
      )}

      {!p && mode === "create" && fiatLeg && (
        <InlineForm
          title="Expected payment"
          submitLabel="Save payment record"
          busy={busy}
          onCancel={() => setMode("none")}
          onSubmit={submit(() =>
            run(`/transactions/${tx.id}/payments`, "POST", {
              expected_amount: expected,
              currency_asset_id: fiatLeg.asset.id,
              payment_method: method || null,
              reference: reference || null,
            }),
          )}
        >
          <TextField
            label={`Expected amount (${fiatLeg.asset.symbol})`}
            inputMode="decimal"
            value={expected}
            onChange={(e) => setExpected(cleanAmount(e.target.value))}
            error={errors.expected_amount?.[0]}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Payment method (optional)"
              placeholder="For example bank transfer"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              error={errors.payment_method?.[0]}
            />
            <TextField
              label="Payment reference (optional)"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              error={errors.reference?.[0]}
            />
          </div>
          <p className="text-xs text-muted">
            Never enter bank passwords, PINs, card details or one-time codes.
          </p>
        </InlineForm>
      )}

      {p && (
        <>
          <dl className="grid gap-3 sm:grid-cols-3">
            <Figure
              label="Expected"
              value={`${formatQuantity(p.expected_amount)} ${p.currency.symbol}`}
              kind="user_entered"
            />
            <Figure
              label={sale ? "Reported received" : "Reported paid"}
              value={
                p.actual_amount === null
                  ? "Not recorded yet"
                  : `${formatQuantity(p.actual_amount)} ${p.currency.symbol}`
              }
              kind="user_entered"
            />
            <Figure
              label="Difference"
              value={
                p.variance === null
                  ? "-"
                  : `${p.variance === "0" || p.variance.startsWith("-") ? "" : "+"}${formatQuantity(p.variance)} ${p.currency.symbol}`
              }
              kind="calculated"
            />
          </dl>

          {p.variance === "0" && (
            <p className="mt-3 text-xs text-muted">
              The reported amount matches the expected amount. That is a numerical match only. It does not
              prove that a transfer settled.
            </p>
          )}
          {p.variance !== null && p.variance !== "0" && (
            <p className="mt-3 text-xs text-muted">The reported amount differs from the expected amount.</p>
          )}

          <dl className="mt-4 space-y-2 text-sm">
            {p.payment_method && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Method</dt>
                <dd className="text-right font-medium">{p.payment_method}</dd>
              </div>
            )}
            {p.reference && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Reference</dt>
                <dd className="break-all text-right font-medium">{p.reference}</dd>
              </div>
            )}
            {p.confirmation_note && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Your note</dt>
                <dd className="text-right font-medium">{p.confirmation_note}</dd>
              </div>
            )}
            {p.dispute_reason && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Dispute reason</dt>
                <dd className="text-right font-medium text-danger">{p.dispute_reason}</dd>
              </div>
            )}
            {p.state_changed_at && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted">Status changed</dt>
                <dd className="text-right">
                  {formatDateTime(p.state_changed_at, timeZone)} <Provenance kind="user_stated" />
                </dd>
              </div>
            )}
          </dl>

          {archived && <p className="mt-4 text-xs text-muted">Archived records cannot be changed.</p>}
          {!archived && !p.editable && (
            <p className="mt-4 text-xs text-muted">
              This payment is locked. A confirmed payment can be disputed to reopen it. A closed payment is final.
            </p>
          )}

          {!archived && mode === "none" && (
            <div className="mt-4 flex flex-wrap gap-2">
              {p.actions.map((a) =>
                a === "submit" ? (
                  <button key={a} className={btnPrimary} disabled={busy} onClick={() => run(`/payments/${p.id}/submit`, "POST")}>
                    {actionLabel(a, tx.type)}
                  </button>
                ) : (
                  <button key={a} className={a === "reconcile" ? btnPrimary : btnSecondary} onClick={() => open(a)}>
                    {actionLabel(a, tx.type)}
                  </button>
                ),
              )}
              {p.editable && (
                <button className={btnSecondary} onClick={() => open("edit")}>
                  Edit details
                </button>
              )}
            </div>
          )}

          {mode === "edit" && (
            <InlineForm
              title="Edit payment details"
              submitLabel="Save changes"
              busy={busy}
              onCancel={() => setMode("none")}
              onSubmit={submit(() =>
                run(`/payments/${p.id}`, "PATCH", {
                  expected_amount: expected,
                  payment_method: method || null,
                  reference: reference || null,
                }),
              )}
            >
              <TextField
                label={`Expected amount (${p.currency.symbol})`}
                inputMode="decimal"
                value={expected}
                onChange={(e) => setExpected(cleanAmount(e.target.value))}
                error={errors.expected_amount?.[0]}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <TextField label="Payment method (optional)" value={method} onChange={(e) => setMethod(e.target.value)} />
                <TextField label="Payment reference (optional)" value={reference} onChange={(e) => setReference(e.target.value)} />
              </div>
            </InlineForm>
          )}

          {mode === "reconcile" && (
            <InlineForm
              title={sale ? "Amount you actually received" : "Amount you actually paid"}
              submitLabel="Save amount"
              busy={busy}
              onCancel={() => setMode("none")}
              onSubmit={submit(() => run(`/payments/${p.id}/reconcile`, "POST", { actual_amount: actual }))}
            >
              <TextField
                label={`Reported amount (${p.currency.symbol})`}
                inputMode="decimal"
                value={actual}
                onChange={(e) => setActual(cleanAmount(e.target.value))}
                error={errors.actual_amount?.[0]}
              />
              <p className="text-xs text-muted">
                This is your own statement. Check your bank app or statement before you enter it.
              </p>
            </InlineForm>
          )}

          {mode === "confirm" && (
            <InlineForm
              title="Confirm this payment"
              submitLabel="Confirm"
              busy={busy}
              onCancel={() => setMode("none")}
              onSubmit={submit(() => run(`/payments/${p.id}/confirm`, "POST", { note: note || null }))}
            >
              <p className="text-sm text-muted">
                Confirming records that you state the payment was {sale ? "received" : "sent"} as reported. It is
                not a bank verification.
                {p.variance !== null && p.variance !== "0" && " The amounts differ, so please explain why."}
              </p>
              <TextAreaField
                label={p.variance !== null && p.variance !== "0" ? "Note (required)" : "Note (optional)"}
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                error={errors.note?.[0] ?? errors.actual_amount?.[0]}
              />
            </InlineForm>
          )}

          {mode === "dispute" && (
            <InlineForm
              title="Dispute this payment"
              submitLabel="Mark as disputed"
              busy={busy}
              onCancel={() => setMode("none")}
              onSubmit={submit(() => run(`/payments/${p.id}/dispute`, "POST", { reason }))}
            >
              <TextAreaField
                label="What is wrong?"
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                error={errors.reason?.[0]}
              />
            </InlineForm>
          )}

          {mode === "close" && (
            <InlineForm
              title="Close this payment"
              submitLabel="Close payment"
              busy={busy}
              onCancel={() => setMode("none")}
              onSubmit={submit(() => run(`/payments/${p.id}/close`, "POST"))}
            >
              <p className="text-sm text-muted">
                Closing is final. The record and its history stay available, but this payment can no longer
                change.
              </p>
            </InlineForm>
          )}
        </>
      )}
    </section>
  );
}