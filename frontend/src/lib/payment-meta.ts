import type { PaymentState } from "@/lib/types";

export const PAYMENT_STATE_LABELS: Record<PaymentState, string> = {
  draft: "Draft",
  awaiting_payment: "Awaiting payment",
  payment_evidence_uploaded: "Payment evidence uploaded",
  awaiting_user_verification: "Awaiting your verification",
  confirmed_by_user: "Confirmed by you",
  disputed: "Disputed",
  closed: "Closed",
};

export const PAYMENT_STATE_STYLES: Record<PaymentState, string> = {
  draft: "bg-slate-100 text-muted",
  awaiting_payment: "bg-amber-50 text-amber-800",
  payment_evidence_uploaded: "bg-blue-50 text-[#2F6BFF]",
  awaiting_user_verification: "bg-brand-50 text-brand-600",
  confirmed_by_user: "bg-emerald-50 text-success",
  disputed: "bg-red-50 text-danger",
  closed: "bg-slate-100 text-muted",
};

export const PROVENANCE_LABELS = {
  user_entered: "Entered by you",
  user_uploaded: "Uploaded by you",
  calculated: "Calculated by TradeProof",
  user_stated: "Stated by you",
} as const;

export type ProvenanceKind = keyof typeof PROVENANCE_LABELS;