"use client";

import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Banner, SelectField, TextField } from "@/components/ui";
import { api, describeError } from "@/lib/api";
import { btnPrimary, btnSecondary } from "@/lib/styles";
import { WALLET_TYPE_LABELS } from "@/lib/tx-meta";
import type { Network, Wallet, WalletType } from "@/lib/types";
import { useApi } from "@/lib/useApi";

function WalletForm({
  networks,
  initial,
  onDone,
  onCancel,
}: {
  networks: Network[];
  initial?: Wallet;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [label, setLabel] = useState(initial?.label ?? "");
  const [type, setType] = useState<WalletType>(initial?.type ?? "self_custody");
  const [address, setAddress] = useState(initial?.address ?? "");
  const [networkId, setNetworkId] = useState(initial?.network?.id ?? "");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage(null);
    const body = { label, type, address: address || null, network_id: networkId || null };
    try {
      if (initial) await api(`/wallets/${initial.id}`, { method: "PATCH", body });
      else await api("/wallets", { method: "POST", body });
      onDone();
    } catch (err) {
      const d = describeError(err);
      setErrors(d.fieldErrors);
      setMessage(d.message);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4 rounded-card border border-line bg-white p-5 shadow-card">
      <h2 className="font-semibold">{initial ? "Edit wallet" : "Add wallet"}</h2>
      {message && <Banner kind="error">{message}</Banner>}
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Label"
          placeholder="For example Ledger Nano or Binance"
          required
          value={label}
          onChange={(e) => setLabel(e.target.value)}
          error={errors.label?.[0]}
        />
        <SelectField
          label="Type"
          value={type}
          onChange={(e) => setType(e.target.value as WalletType)}
          error={errors.type?.[0]}
        >
          {(Object.keys(WALLET_TYPE_LABELS) as WalletType[]).map((t) => (
            <option key={t} value={t}>{WALLET_TYPE_LABELS[t]}</option>
          ))}
        </SelectField>
        <TextField
          label="Address or account reference (optional)"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          error={errors.address?.[0]}
        />
        <SelectField label="Network (optional)" value={networkId} onChange={(e) => setNetworkId(e.target.value)}>
          <option value="">None</option>
          {networks.map((n) => (
            <option key={n.id} value={n.id}>{n.name}</option>
          ))}
        </SelectField>
      </div>
      <p className="text-xs text-muted">
        Never enter seed phrases, private keys or passwords. An address or account name is all we need.
      </p>
      <div className="flex gap-3">
        <button type="submit" disabled={busy} className={btnPrimary}>
          {busy ? "Saving..." : "Save wallet"}
        </button>
        <button type="button" onClick={onCancel} className={btnSecondary}>Cancel</button>
      </div>
    </form>
  );
}

export default function WalletsPage() {
  const wallets = useApi<{ data: Wallet[] }>("/wallets");
  const networks = useApi<{ data: Network[] }>("/networks");
  const [mode, setMode] = useState<"none" | "add" | string>("none");
  const [problem, setProblem] = useState<string | null>(null);

  function done() {
    setMode("none");
    wallets.reload();
  }

  async function archive(id: string) {
    setProblem(null);
    try {
      await api(`/wallets/${id}`, { method: "DELETE" });
      wallets.reload();
    } catch (err) {
      setProblem(describeError(err).message ?? "Could not archive this wallet.");
    }
  }

  const list = wallets.data?.data ?? [];
  const nets = networks.data?.data ?? [];

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Wallets</h1>
          <p className="mt-1 max-w-xl text-sm text-muted">
            The wallets and exchange accounts you record activity against. You state that you control
            them. TradeProof never connects to them or verifies ownership.
          </p>
        </div>
        {mode === "none" && (
          <button className={btnPrimary} onClick={() => setMode("add")}>
            <Plus className="h-4 w-4" aria-hidden="true" /> Add wallet
          </button>
        )}
      </div>

      {(wallets.error || problem) && <Banner kind="error">{wallets.error ?? problem}</Banner>}
      {mode === "add" && <WalletForm networks={nets} onDone={done} onCancel={() => setMode("none")} />}

      <div className="grid gap-4 sm:grid-cols-2">
        {wallets.loading && <p className="text-sm text-muted">Loading...</p>}
        {list.map((w) =>
          mode === w.id ? (
            <div key={w.id} className="sm:col-span-2">
              <WalletForm networks={nets} initial={w} onDone={done} onCancel={() => setMode("none")} />
            </div>
          ) : (
            <div key={w.id} className="rounded-card border border-line bg-white p-5 shadow-card">
              <p className="font-semibold">{w.label}</p>
              <p className="text-xs text-muted">
                {WALLET_TYPE_LABELS[w.type]}
                {w.network ? ` - ${w.network.name}` : ""}
              </p>
              {w.address && <p className="mt-2 break-all font-mono text-xs text-muted">{w.address}</p>}
              <div className="mt-4 flex gap-2">
                <button className={btnSecondary} onClick={() => setMode(w.id)}>Edit</button>
                <button className={btnSecondary} onClick={() => archive(w.id)}>Archive</button>
              </div>
            </div>
          ),
        )}
        {!wallets.loading && list.length === 0 && mode !== "add" && (
          <p className="text-sm text-muted sm:col-span-2">
            No wallets yet. Add the wallets and exchange accounts you use, so transfers can be recorded
            between them.
          </p>
        )}
      </div>
    </section>
  );
}