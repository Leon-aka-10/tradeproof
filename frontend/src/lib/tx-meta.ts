import type { Direction, FeeCategory, Transaction, TxType, WalletType } from "@/lib/types";

export const TYPE_LABELS: Record<TxType, string> = {
  purchase: "Purchase",
  sale: "Sale",
  deposit: "Deposit",
  withdrawal: "Withdrawal",
  internal_transfer: "Transfer",
  swap: "Swap",
  p2p_purchase: "P2P purchase",
  p2p_sale: "P2P sale",
  other: "Other",
};

export const TYPE_OPTIONS: TxType[] = [
  "purchase", "sale", "p2p_purchase", "p2p_sale", "swap",
  "deposit", "withdrawal", "internal_transfer", "other",
];

export const TYPE_HELP: Record<TxType, string> = {
  purchase: "You paid with one asset and received another.",
  sale: "You sold one asset and received another.",
  p2p_purchase: "You paid fiat to a peer and received crypto.",
  p2p_sale: "You sent crypto to a peer and received fiat.",
  swap: "You exchanged one or more assets for others.",
  deposit: "Crypto arrived in one of your wallets or accounts.",
  withdrawal: "Crypto left one of your wallets or accounts.",
  internal_transfer:
    "You moved the same amount between two wallets you control. Record the network fee separately.",
  other: "Anything else. A description is required.",
};

/** Which legs each type starts with. */
export const TEMPLATES: Record<TxType, Direction[]> = {
  purchase: ["out", "in"],
  sale: ["out", "in"],
  p2p_purchase: ["out", "in"],
  p2p_sale: ["out", "in"],
  deposit: ["in"],
  withdrawal: ["out"],
  internal_transfer: ["out", "in"],
  swap: ["out", "in"],
  other: ["in"],
};

/** Types where the user may add, remove and re-direct legs. */
export const MULTI_LEG: TxType[] = ["swap", "other"];

export const FEE_CATEGORIES: { value: FeeCategory; label: string }[] = [
  { value: "network", label: "Network fee" },
  { value: "exchange", label: "Exchange fee" },
  { value: "platform", label: "Platform fee" },
  { value: "other", label: "Other" },
];

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  self_custody: "Self-custody wallet",
  exchange_account: "Exchange account",
  other: "Other",
};

/** "USDT -> ETH" style summary of what moved. */
export function describe(tx: Transaction): string {
  const symbols = (dir: Direction) =>
    Array.from(new Set(tx.legs.filter((l) => l.direction === dir).map((l) => l.asset.symbol))).join(" + ");
  const out = symbols("out");
  const inn = symbols("in");
  if (out && inn) return `${out} → ${inn}`;
  return out || inn;
}