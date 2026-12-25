import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  FileText,
  Shuffle,
  type LucideIcon,
} from "lucide-react";
import type { TxType } from "@/lib/types";

const IN = { icon: ArrowDownLeft, tone: "bg-emerald-50 text-success" };
const OUT = { icon: ArrowUpRight, tone: "bg-orange-50 text-warn" };

const META: Record<TxType, { icon: LucideIcon; tone: string }> = {
  purchase: IN,
  p2p_purchase: IN,
  deposit: IN,
  sale: OUT,
  p2p_sale: OUT,
  withdrawal: OUT,
  swap: { icon: ArrowLeftRight, tone: "bg-blue-50 text-[#2F6BFF]" },
  internal_transfer: { icon: Shuffle, tone: "bg-brand-50 text-brand" },
  other: { icon: FileText, tone: "bg-slate-100 text-muted" },
};

export function TxIcon({ type, size = "h-10 w-10" }: { type: TxType; size?: string }) {
  const { icon: Icon, tone } = META[type];
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${size} ${tone}`}>
      <Icon className="h-5 w-5" aria-hidden="true" />
    </span>
  );
}