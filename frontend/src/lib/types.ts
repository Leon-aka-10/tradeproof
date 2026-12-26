export type AssetKind = "crypto" | "fiat";

export type Asset = {
  id: string;
  symbol: string;
  name: string;
  type: AssetKind;
  decimals: number;
};

export type Network = { id: string; slug: string; name: string };

export type WalletType = "self_custody" | "exchange_account" | "other";

export type Wallet = {
  id: string;
  label: string;
  type: WalletType;
  address: string | null;
  network: { id: string; name: string } | null;
  archived_at: string | null;
};

export type TxType =
  | "purchase" | "sale" | "deposit" | "withdrawal" | "internal_transfer"
  | "swap" | "p2p_purchase" | "p2p_sale" | "other";

export type TxStatus = "recorded" | "archived";
export type Direction = "in" | "out";
export type FeeCategory = "network" | "exchange" | "platform" | "other";

export type Leg = {
  id: string;
  direction: Direction;
  asset: Asset;
  quantity: string;
  wallet: { id: string; label: string } | null;
  network: { id: string; name: string } | null;
  tx_hash: string | null;
  reference: string | null;
};

export type Fee = {
  id: string;
  asset: Asset;
  amount: string;
  category: FeeCategory;
  reference: string | null;
};

export type PaymentState =
  | "draft"
  | "awaiting_payment"
  | "payment_evidence_uploaded"
  | "awaiting_user_verification"
  | "confirmed_by_user"
  | "disputed"
  | "closed";

export type PaymentAction =
  | "submit"
  | "reconcile"
  | "confirm"
  | "dispute"
  | "close";

export type Payment = {
  id: string;
  transaction_id: string;
  state: PaymentState;
  state_label: string;
  actions: PaymentAction[];
  editable: boolean;
  currency: { id: string; symbol: string; decimals: number };
  expected_amount: string;
  actual_amount: string | null;
  variance: string | null;
  payment_method: string | null;
  reference: string | null;
  dispute_reason: string | null;
  confirmation_note: string | null;
  confirmed_at: string | null;
  disputed_at: string | null;
  closed_at: string | null;
  state_changed_at: string | null;
  created_at: string;
  updated_at: string;
  independently_verified: boolean;
  transaction?: {
    id: string;
    type: TxType;
    status: TxStatus;
    occurred_at: string;
    platform: string | null;
    legs: {
      direction: Direction;
      symbol: string;
      quantity: string;
    }[];
  };
};

export type Evidence = {
  id: string;
  transaction_id: string;
  payment_id: string | null;
  original_name: string;
  mime_type: string;
  size_bytes: number;
  sha256: string;
  provenance: "user_uploaded";
  uploaded_at: string;
};

export type Transaction = {
  id: string;
  type: TxType;
  status: TxStatus;
  occurred_at: string;
  platform: string | null;
  counterparty: string | null;
  reference: string | null;
  notes: string | null;
  legs: Leg[];
  fees: Fee[];
  evidence_count: number;
  payment: Payment | null;
  created_at: string;
  updated_at: string;
};

export type AuditEvent = {
  id: string;
  action: string;
  subject_type: string;
  created_at: string;
  changes: unknown;
};

export type Page<T> = {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    total: number;
    per_page: number;
  };
};

export type DashboardSummary = {
  transactions_count: number;
  last_activity_at: string | null;
  recent: Transaction[];
  transactions_with_evidence: number;
  evidence_attached_percent: number | null;
  outstanding_reconciliations: number;
};
