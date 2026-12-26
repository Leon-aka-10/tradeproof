import Link from "next/link";
import { Paperclip } from "lucide-react";
import { PaymentStateBadge } from "@/components/payments/PaymentStateBadge";
import { TxIcon } from "@/components/transactions/TxIcon";
import { formatDateTime, formatQuantity } from "@/lib/format";
import { TYPE_LABELS, describe } from "@/lib/tx-meta";
import type { Transaction, TxStatus } from "@/lib/types";

export function StatusBadge({ status }: { status: TxStatus }) {
  if (status === "recorded") {
    return (
      <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-success">
        Recorded
      </span>
    );
  }

  return (
    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-muted">
      Archived
    </span>
  );
}

export function TransactionRow({
  tx,
  timeZone,
}: {
  tx: Transaction;
  timeZone: string;
}) {
  return (
    <li>
      <Link
        href={`/transactions/${tx.id}`}
        className="flex items-center gap-3 rounded-xl px-2 py-3 transition hover:bg-canvas"
      >
        <TxIcon type={tx.type} />

        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {TYPE_LABELS[tx.type]}{" "}
            <span className="text-muted">{describe(tx)}</span>
          </p>

          <p className="truncate text-xs text-muted">
            {formatDateTime(tx.occurred_at, timeZone)}
            {tx.platform ? ` - ${tx.platform}` : ""}
          </p>
        </div>

        {tx.payment && (
          <PaymentStateBadge
            state={tx.payment.state}
            label={tx.payment.state_label}
          />
        )}

        {tx.evidence_count > 0 && (
          <span
            className="flex items-center gap-1 text-xs text-muted"
            title={`${tx.evidence_count} evidence file${
              tx.evidence_count === 1 ? "" : "s"
            } attached`}
          >
            <Paperclip
              className="h-3.5 w-3.5"
              aria-hidden="true"
            />
            {tx.evidence_count}
          </span>
        )}

        {tx.status === "archived" && (
          <StatusBadge status={tx.status} />
        )}

        <div className="text-right text-sm font-semibold">
          {tx.legs.map((l) => (
            <p
              key={l.id}
              className={
                l.direction === "in" ? "text-success" : "text-danger"
              }
            >
              {l.direction === "in" ? "+" : "-"}
              {formatQuantity(l.quantity)} {l.asset.symbol}
            </p>
          ))}
        </div>
      </Link>
    </li>
  );
}
