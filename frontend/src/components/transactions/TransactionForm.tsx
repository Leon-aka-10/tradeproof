"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { useState, type FormEvent, type ReactNode } from "react";
import { Banner, SelectField, TextAreaField, TextField } from "@/components/ui";
import { api, describeError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { toLocalInput } from "@/lib/format";
import { btnPrimary, btnSecondary } from "@/lib/styles";
import {
  FEE_CATEGORIES,
  MULTI_LEG,
  TEMPLATES,
  TYPE_HELP,
  TYPE_LABELS,
  TYPE_OPTIONS,
} from "@/lib/tx-meta";
import type {
  Asset,
  Direction,
  FeeCategory,
  Network,
  Transaction,
  TxType,
  Wallet,
} from "@/lib/types";

type LegDraft = {
  key: string;
  direction: Direction;
  asset_id: string;
  quantity: string;
  wallet_id: string;
  network_id: string;
  tx_hash: string;
};
type FeeDraft = { key: string; asset_id: string; amount: string; category: FeeCategory };

let seq = 0;
const nextKey = () => `k${++seq}`;

function blankLeg(direction: Direction, assetId = ""): LegDraft {
  return { key: nextKey(), direction, asset_id: assetId, quantity: "", wallet_id: "", network_id: "", tx_hash: "" };
}

function templateLegs(type: TxType, assets: Asset[], currency: string): LegDraft[] {
  const fiat = assets.find((a) => a.type === "fiat" && a.symbol === currency)?.id ?? "";
  const usdt = assets.find((a) => a.symbol === "USDT")?.id ?? "";
  return TEMPLATES[type].map((direction) => {
    let assetId = "";
    if (type === "p2p_purchase") assetId = direction === "out" ? fiat : usdt;
    if (type === "p2p_sale") assetId = direction === "out" ? usdt : fiat;
    return blankLeg(direction, assetId);
  });
}

function cleanAmount(value: string): string {
  const s = value.replace(/[^0-9.]/g, "");
  const i = s.indexOf(".");
  return i === -1 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, "");
}

function AssetOptions({ assets }: { assets: Asset[] }) {
  return (
    <>
      <option value="">Select asset</option>
      <optgroup label="Crypto">
        {assets.filter((a) => a.type === "crypto").map((a) => (
          <option key={a.id} value={a.id}>{a.symbol} - {a.name}</option>
        ))}
      </optgroup>
      <optgroup label="Fiat">
        {assets.filter((a) => a.type === "fiat").map((a) => (
          <option key={a.id} value={a.id}>{a.symbol} - {a.name}</option>
        ))}
      </optgroup>
    </>
  );
}

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="rounded-card border border-line bg-white p-5 shadow-card">
      <h2 className="font-semibold">{title}</h2>
      {hint && <p className="mt-1 text-xs text-muted">{hint}</p>}
      <div className="mt-4 space-y-4">{children}</div>
    </section>
  );
}

type Props = { assets: Asset[]; networks: Network[]; wallets: Wallet[]; existing?: Transaction };

export function TransactionForm({ assets, networks, wallets, existing }: Props) {
  const router = useRouter();
  const { user } = useAuth();
  const timezone = user?.timezone ?? "Africa/Lagos";
  const currency = user?.display_currency ?? "NGN";
  const editingId = existing?.id;

  const [type, setType] = useState<TxType>(existing?.type ?? "purchase");
  const [occurredAt, setOccurredAt] = useState(() =>
    toLocalInput(existing?.occurred_at ?? new Date().toISOString(), timezone),
  );
  const [platform, setPlatform] = useState(existing?.platform ?? "");
  const [counterparty, setCounterparty] = useState(existing?.counterparty ?? "");
  const [reference, setReference] = useState(existing?.reference ?? "");
  const [notes, setNotes] = useState(existing?.notes ?? "");
  const [legs, setLegs] = useState<LegDraft[]>(() =>
    existing
      ? existing.legs.map((l) => ({
          key: nextKey(),
          direction: l.direction,
          asset_id: l.asset.id,
          quantity: l.quantity,
          wallet_id: l.wallet?.id ?? "",
          network_id: l.network?.id ?? "",
          tx_hash: l.tx_hash ?? "",
        }))
      : templateLegs("purchase", assets, currency),
  );
  const [fees, setFees] = useState<FeeDraft[]>(() =>
    (existing?.fees ?? []).map((f) => ({
      key: nextKey(),
      asset_id: f.asset.id,
      amount: f.amount,
      category: f.category,
    })),
  );
  const [idemKey] = useState(() => crypto.randomUUID());
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const multi = MULTI_LEG.includes(type);
  const assetById = (id: string) => assets.find((a) => a.id === id);

  function changeType(next: TxType) {
    setType(next);
    setLegs(templateLegs(next, assets, currency));
  }

  function updateLeg(key: string, patch: Partial<LegDraft>) {
    setLegs((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function updateFee(key: string, patch: Partial<FeeDraft>) {
    setFees((fs) => fs.map((f) => (f.key === key ? { ...f, ...patch } : f)));
  }

  function localProblems(): Record<string, string[]> {
    const p: Record<string, string[]> = {};
    legs.forEach((l, i) => {
      if (!l.asset_id) p[`legs.${i}.asset_id`] = ["Choose an asset."];
      if (!l.quantity) p[`legs.${i}.quantity`] = ["Enter a quantity."];
    });
    fees.forEach((f, i) => {
      if (!f.asset_id) p[`fees.${i}.asset_id`] = ["Choose an asset."];
      if (!f.amount) p[`fees.${i}.amount`] = ["Enter an amount."];
    });
    return p;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setMessage(null);

    const local = localProblems();
    if (Object.keys(local).length > 0) {
      setErrors(local);
      setMessage("Please complete the highlighted fields.");
      return;
    }

    setErrors({});
    setBusy(true);

    const body = {
      type,
      occurred_at: occurredAt,
      platform: platform || null,
      counterparty: counterparty || null,
      reference: reference || null,
      notes: notes || null,
      legs: legs.map((l) => ({
        direction: l.direction,
        asset_id: l.asset_id,
        quantity: l.quantity,
        wallet_id: l.wallet_id || null,
        network_id: l.network_id || null,
        tx_hash: l.tx_hash || null,
      })),
      fees: fees.map((f) => ({ asset_id: f.asset_id, amount: f.amount, category: f.category })),
    };

    try {
      const res = editingId
        ? await api<{ data: Transaction }>(`/transactions/${editingId}`, { method: "PATCH", body })
        : await api<{ data: Transaction }>("/transactions", {
            method: "POST",
            body,
            headers: { "Idempotency-Key": idemKey },
          });
      router.push(`/transactions/${res.data.id}`);
    } catch (err) {
      const d = describeError(err);
      setErrors(d.fieldErrors);
      setMessage(d.message ?? "Please fix the highlighted fields.");
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-6">
      {message && <Banner kind="error">{message}</Banner>}

      <Section title="Details" hint={TYPE_HELP[type]}>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label={editingId ? "Type (cannot be changed)" : "Type"}
            value={type}
            disabled={Boolean(editingId)}
            onChange={(e) => changeType(e.target.value as TxType)}
            error={errors.type?.[0]}
          >
            {TYPE_OPTIONS.map((t) => (
              <option key={t} value={t}>{TYPE_LABELS[t]}</option>
            ))}
          </SelectField>
          <TextField
            label={`Date and time (${timezone})`}
            type="datetime-local"
            required
            value={occurredAt}
            onChange={(e) => setOccurredAt(e.target.value)}
            error={errors.occurred_at?.[0]}
          />
          <TextField
            label="Platform or exchange (optional)"
            placeholder="For example Binance, Bybit, Luno"
            value={platform}
            onChange={(e) => setPlatform(e.target.value)}
            error={errors.platform?.[0]}
          />
          <TextField
            label="Counterparty (optional)"
            placeholder="Peer name or handle"
            value={counterparty}
            onChange={(e) => setCounterparty(e.target.value)}
            error={errors.counterparty?.[0]}
          />
          <div className="sm:col-span-2">
            <TextField
              label="Reference (optional)"
              placeholder="Order number or exchange reference"
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              error={errors.reference?.[0]}
            />
          </div>
        </div>
      </Section>

      <Section title="Legs" hint="Each leg is one movement of an asset out of or into a wallet or account.">
        {errors.legs?.[0] && <Banner kind="error">{errors.legs[0]}</Banner>}
        {legs.map((leg, i) => {
          const asset = assetById(leg.asset_id);
          return (
            <div key={leg.key} className="rounded-xl border border-line p-4">
              <div className="mb-3 flex items-center justify-between">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    leg.direction === "in" ? "bg-emerald-50 text-success" : "bg-orange-50 text-warn"
                  }`}
                >
                  {leg.direction === "in" ? "You receive" : "You give"}
                </span>
                {multi && legs.length > 1 && (
                  <button
                    type="button"
                    onClick={() => setLegs((ls) => ls.filter((l) => l.key !== leg.key))}
                    aria-label="Remove leg"
                    className="rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-danger"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )}
              </div>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {multi && (
                  <SelectField
                    label="Direction"
                    value={leg.direction}
                    onChange={(e) => updateLeg(leg.key, { direction: e.target.value as Direction })}
                  >
                    <option value="out">Out (you give)</option>
                    <option value="in">In (you receive)</option>
                  </SelectField>
                )}
                <SelectField
                  label="Asset"
                  value={leg.asset_id}
                  onChange={(e) => updateLeg(leg.key, { asset_id: e.target.value })}
                  error={errors[`legs.${i}.asset_id`]?.[0]}
                >
                  <AssetOptions assets={assets} />
                </SelectField>
                <TextField
                  label="Quantity"
                  inputMode="decimal"
                  placeholder={asset ? `Up to ${asset.decimals} decimals` : "0.00"}
                  value={leg.quantity}
                  onChange={(e) => updateLeg(leg.key, { quantity: cleanAmount(e.target.value) })}
                  error={errors[`legs.${i}.quantity`]?.[0]}
                />
                <SelectField
                  label="Wallet or account (optional)"
                  value={leg.wallet_id}
                  onChange={(e) => updateLeg(leg.key, { wallet_id: e.target.value })}
                  error={errors[`legs.${i}.wallet_id`]?.[0]}
                >
                  <option value="">None</option>
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>{w.label}</option>
                  ))}
                </SelectField>
                <SelectField
                  label="Network (optional)"
                  value={leg.network_id}
                  onChange={(e) => updateLeg(leg.key, { network_id: e.target.value })}
                >
                  <option value="">None</option>
                  {networks.map((n) => (
                    <option key={n.id} value={n.id}>{n.name}</option>
                  ))}
                </SelectField>
                <TextField
                  label="Transaction hash (optional)"
                  value={leg.tx_hash}
                  onChange={(e) => updateLeg(leg.key, { tx_hash: e.target.value })}
                  error={errors[`legs.${i}.tx_hash`]?.[0]}
                />
              </div>
            </div>
          );
        })}
        {multi && legs.length < 10 && (
          <button
            type="button"
            className={btnSecondary}
            onClick={() => setLegs((ls) => [...ls, blankLeg("in")])}
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Add leg
          </button>
        )}
        {type === "internal_transfer" && wallets.length < 2 && (
          <p className="text-xs text-warn">
            A transfer needs two wallets. <Link href="/wallets" className="underline">Add wallets first</Link>.
          </p>
        )}
      </Section>

      <Section
        title="Fees (optional)"
        hint="Record fees separately from the amounts above. Network fees on a transfer go here."
      >
        {fees.map((fee, i) => (
          <div
            key={fee.key}
            className="grid gap-4 rounded-xl border border-line p-4 sm:grid-cols-[1fr_1fr_1fr_auto] sm:items-start"
          >
            <SelectField
              label="Fee asset"
              value={fee.asset_id}
              onChange={(e) => updateFee(fee.key, { asset_id: e.target.value })}
              error={errors[`fees.${i}.asset_id`]?.[0]}
            >
              <AssetOptions assets={assets} />
            </SelectField>
            <TextField
              label="Amount"
              inputMode="decimal"
              value={fee.amount}
              onChange={(e) => updateFee(fee.key, { amount: cleanAmount(e.target.value) })}
              error={errors[`fees.${i}.amount`]?.[0]}
            />
            <SelectField
              label="Category"
              value={fee.category}
              onChange={(e) => updateFee(fee.key, { category: e.target.value as FeeCategory })}
            >
              {FEE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>{c.label}</option>
              ))}
            </SelectField>
            <button
              type="button"
              onClick={() => setFees((fs) => fs.filter((f) => f.key !== fee.key))}
              aria-label="Remove fee"
              className="mt-7 rounded-lg p-2 text-muted hover:bg-canvas hover:text-danger"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {fees.length < 10 && (
          <button
            type="button"
            className={btnSecondary}
            onClick={() =>
              setFees((fs) => [...fs, { key: nextKey(), asset_id: "", amount: "", category: "network" }])
            }
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Add fee
          </button>
        )}
      </Section>

      <Section title={type === "other" ? "Description (required)" : "Notes (optional)"}>
        <TextAreaField
          label={type === "other" ? "Describe what happened" : "Anything worth remembering"}
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          error={errors.notes?.[0]}
        />
        <p className="text-xs text-muted">
          Never enter seed phrases, private keys, passwords or one-time codes here.
        </p>
      </Section>

      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "Saving..." : editingId ? "Save changes" : "Record transaction"}
        </button>
        <Link href={editingId ? `/transactions/${editingId}` : "/transactions"} className={btnSecondary}>
          Cancel
        </Link>
      </div>
    </form>
  );
}