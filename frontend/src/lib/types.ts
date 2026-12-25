export type AssetKind = "crypto" | "fiat";
export type Asset = { id: string; symbol: string; name: string; type: AssetKind; decimals: number };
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
  created_at: string;
  updated_at: string;
};

export type AuditEvent = { id: string; action: string; created_at: string; changes: unknown };

export type Page<T> = {
  data: T[];
  meta: { current_page: number; last_page: number; total: number; per_page: number };
};

export type DashboardSummary = {
  transactions_count: number;
  last_activity_at: string | null;
  recent: Transaction[];
};