"use client";

import Link from "next/link";
import { Plus, Receipt, Search } from "lucide-react";
import { useState, type FormEvent } from "react";
import { TransactionRow } from "@/components/transactions/TransactionRow";
import { Banner } from "@/components/ui";
import { useAuth } from "@/lib/auth";
import { inputBase } from "@/components/ui";
import { btnPrimary, btnSecondary } from "@/lib/styles";
import { TYPE_LABELS, TYPE_OPTIONS } from "@/lib/tx-meta";
import type { Page, Transaction } from "@/lib/types";
import { useApi } from "@/lib/useApi";

export default function TransactionsPage() {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [type, setType] = useState("");
  const [status, setStatus] = useState("recorded");
  const [draftQ, setDraftQ] = useState("");
  const [q, setQ] = useState("");

  const params = new URLSearchParams({ page: String(page), status });
  if (type) params.set("type", type);
  if (q) params.set("q", q);

  const { data, error, loading } = useApi<Page<Transaction>>(`/transactions?${params.toString()}`);
  const timeZone = user?.timezone ?? "UTC";
  const filtered = Boolean(type || q || status !== "recorded");

  function applySearch(e: FormEvent) {
    e.preventDefault();
    setQ(draftQ.trim());
    setPage(1);
  }

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Transactions</h1>
          <p className="mt-1 text-sm text-muted">Everything you have recorded, newest first.</p>
        </div>
        <Link href="/transactions/new" className={btnPrimary}>
          <Plus className="h-4 w-4" aria-hidden="true" /> Add transaction
        </Link>
      </div>

      <form
        onSubmit={applySearch}
        className="flex flex-wrap items-center gap-3 rounded-card border border-line bg-white p-4 shadow-card"
      >
        <div className="relative min-w-52 flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input
            aria-label="Search transactions"
            placeholder="Search reference, platform, notes or hash"
            value={draftQ}
            onChange={(e) => setDraftQ(e.target.value)}
            className={`${inputBase} pl-10 pr-3`}
          />
        </div>
        <select
          aria-label="Filter by type"
          value={type}
          onChange={(e) => {
            setType(e.target.value);
            setPage(1);
          }}
          className={`${inputBase} w-auto px-3`}
        >
          <option value="">All types</option>
          {TYPE_OPTIONS.map((t) => (
            <option key={t} value={t}>{TYPE_LABELS[t]}</option>
          ))}
        </select>
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => {
            setStatus(e.target.value);
            setPage(1);
          }}
          className={`${inputBase} w-auto px-3`}
        >
          <option value="recorded">Recorded</option>
          <option value="archived">Archived</option>
          <option value="all">All</option>
        </select>
        <button type="submit" className={btnSecondary}>Search</button>
      </form>

      <div className="rounded-card border border-line bg-white p-3 shadow-card">
        {error && <Banner kind="error">{error}</Banner>}

        {loading && (
          <ul className="divide-y divide-line" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <li key={i} className="flex items-center gap-3 px-2 py-4">
                <span className="h-10 w-10 animate-pulse rounded-full bg-canvas" />
                <span className="h-4 flex-1 animate-pulse rounded bg-canvas" />
                <span className="h-4 w-20 animate-pulse rounded bg-canvas" />
              </li>
            ))}
          </ul>
        )}

        {data && data.data.length === 0 && (
          <div className="flex flex-col items-center px-6 py-14 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-50 text-brand">
              <Receipt className="h-5 w-5" aria-hidden="true" />
            </span>
            <p className="mt-3 font-semibold">{filtered ? "No matching transactions" : "No transactions yet"}</p>
            <p className="mt-1 max-w-sm text-sm text-muted">
              {filtered
                ? "Try a different search or clear the filters."
                : "Record your first transaction to start building a history you can stand behind."}
            </p>
            {!filtered && (
              <Link href="/transactions/new" className={`${btnPrimary} mt-5`}>
                <Plus className="h-4 w-4" aria-hidden="true" /> Add transaction
              </Link>
            )}
          </div>
        )}

        {data && data.data.length > 0 && (
          <>
            <ul className="divide-y divide-line">
              {data.data.map((tx) => (
                <TransactionRow key={tx.id} tx={tx} timeZone={timeZone} />
              ))}
            </ul>
            <div className="flex items-center justify-between border-t border-line px-2 pt-3 text-sm text-muted">
              <span>
                Page {data.meta.current_page} of {data.meta.last_page} - {data.meta.total} records
              </span>
              <div className="flex gap-2">
                <button
                  className={btnSecondary}
                  disabled={data.meta.current_page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  Previous
                </button>
                <button
                  className={btnSecondary}
                  disabled={data.meta.current_page >= data.meta.last_page}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}