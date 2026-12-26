import { PROVENANCE_LABELS, type ProvenanceKind } from "@/lib/payment-meta";

/** Where a fact came from. Nothing in TradeProof is independently verified. */
export function Provenance({ kind }: { kind: ProvenanceKind }) {
  return (
    <span className="rounded-full bg-canvas px-2 py-0.5 text-[11px] font-medium text-muted">
      {PROVENANCE_LABELS[kind]}
    </span>
  );
}