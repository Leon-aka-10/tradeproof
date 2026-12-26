import { PAYMENT_STATE_LABELS, PAYMENT_STATE_STYLES } from "@/lib/payment-meta";
import type { PaymentState } from "@/lib/types";

export function PaymentStateBadge({ state, label }: { state: PaymentState; label?: string }) {
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${PAYMENT_STATE_STYLES[state]}`}>
      {label ?? PAYMENT_STATE_LABELS[state]}
    </span>
  );
}