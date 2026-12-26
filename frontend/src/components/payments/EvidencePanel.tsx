"use client";

import { FileText, Trash2, Upload } from "lucide-react";
import { useRef, useState, type DragEvent } from "react";
import { Provenance } from "@/components/payments/Provenance";
import { Banner } from "@/components/ui";
import { api, describeError, evidenceUrl } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { formatBytes, formatDateTime } from "@/lib/format";
import { btnSecondary } from "@/lib/styles";
import type { Evidence, Page, Transaction } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const ACCEPT = "image/jpeg,image/png,image/webp,application/pdf";
const ALLOWED = ACCEPT.split(",");
const MAX_BYTES = 10 * 1024 * 1024;

function Thumb({ item }: { item: Evidence }) {
  if (!item.mime_type.startsWith("image/")) {
    return (
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-muted">
        <FileText className="h-5 w-5" aria-hidden="true" />
      </span>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={evidenceUrl(item.id)} alt={`Preview of ${item.original_name}`} loading="lazy" className="h-12 w-12 shrink-0 rounded-lg border border-line object-cover" />;
}

export function EvidencePanel({ tx, onChanged }: { tx: Transaction; onChanged: () => void }) {
  const { user } = useAuth();
  const timeZone = user?.timezone ?? "UTC";
  const list = useApi<Page<Evidence>>(`/transactions/${tx.id}/evidence`);
  const [attach, setAttach] = useState(true);
  const [busy, setBusy] = useState(false);
  const [problems, setProblems] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);

  const archived = tx.status === "archived";
  const payment = tx.payment;
  const canLink = Boolean(payment && payment.editable);
  const items = list.data?.data ?? [];

  async function upload(files: FileList | File[]) {
    setBusy(true);
    setProblems([]);
    const failures: string[] = [];

    for (const file of Array.from(files)) {
      if (!ALLOWED.includes(file.type)) {
        failures.push(`${file.name}: only JPEG, PNG, WebP and PDF files are accepted.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        failures.push(`${file.name}: files can be at most 10 MB.`);
        continue;
      }

      const form = new FormData();
      form.append("file", file);
      if (attach && canLink && payment) form.append("payment_id", payment.id);

      try {
        await api(`/transactions/${tx.id}/evidence`, { method: "POST", body: form });
      } catch (err) {
        const d = describeError(err);
        failures.push(
          `${file.name}: ${d.fieldErrors.file?.[0] ?? d.fieldErrors.payment_id?.[0] ?? d.message ?? "Upload failed."}`,
        );
      }
    }

    setProblems(failures);
    setBusy(false);
    if (input.current) input.current.value = "";
    list.reload();
    onChanged();
  }

  async function remove(id: string) {
    setProblems([]);
    try {
      await api(`/evidence/${id}`, { method: "DELETE" });
      setConfirmId(null);
      list.reload();
      onChanged();
    } catch (err) {
      setConfirmId(null);
      setProblems([describeError(err).message ?? "Could not remove this file."]);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    if (!archived && e.dataTransfer.files.length > 0) void upload(e.dataTransfer.files);
  }

  return (
    <section className="rounded-card border border-line bg-white p-5 shadow-card">
      <h2 className="font-semibold">Evidence</h2>
      <p className="mt-1 text-xs leading-relaxed text-muted">
        Files you upload support your account of events, such as a receipt or screenshot. They do not prove
        that a payment settled or who sent it. Never upload seed phrases, private keys, passwords, PINs or
        one-time codes.
      </p>

      {problems.length > 0 && (
        <div className="mt-4 space-y-2">
          {problems.map((p) => (
            <Banner key={p} kind="error">{p}</Banner>
          ))}
        </div>
      )}
      {list.error && <p className="mt-4 text-sm text-danger">{list.error}</p>}

      {!archived && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mt-4 flex flex-col items-center rounded-xl border border-dashed px-4 py-6 text-center ${
            dragging ? "border-brand bg-brand-50" : "border-line bg-canvas/60"
          }`}
        >
          <Upload className="h-5 w-5 text-brand" aria-hidden="true" />
          <p className="mt-2 text-sm font-medium">{busy ? "Uploading..." : "Drop files here"}</p>
          <p className="text-xs text-muted">JPEG, PNG, WebP or PDF, up to 10 MB each</p>
          <input
            ref={input}
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            id={`evidence-${tx.id}`}
            disabled={busy}
            onChange={(e) => e.target.files && void upload(e.target.files)}
          />
          <label htmlFor={`evidence-${tx.id}`} className={`${btnSecondary} mt-3 cursor-pointer`}>
            Choose files
          </label>
          {canLink && (
            <label className="mt-3 flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={attach} onChange={(e) => setAttach(e.target.checked)} />
              Link these files to the payment
            </label>
          )}
        </div>
      )}
      {archived && <p className="mt-4 text-xs text-muted">Archived records cannot be changed.</p>}

      {list.loading && <p className="mt-4 text-sm text-muted">Loading...</p>}
      {!list.loading && items.length === 0 && (
        <p className="mt-4 text-sm text-muted">No evidence attached yet.</p>
      )}

      {items.length > 0 && (
        <ul className="mt-4 divide-y divide-line">
          {items.map((e) => {
            const locked = e.payment_id !== null && payment !== null && !payment.editable;
            return (
              <li key={e.id} className="flex flex-wrap items-center gap-3 py-3">
                <Thumb item={e} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{e.original_name}</p>
                  <p className="flex flex-wrap items-center gap-x-2 text-xs text-muted">
                    <span>
                      {formatBytes(e.size_bytes)} - {formatDateTime(e.uploaded_at, timeZone)}
                    </span>
                    <Provenance kind="user_uploaded" />
                    {e.payment_id && <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] text-brand-600">Linked to payment</span>}
                  </p>
                  <p className="font-mono text-[11px] text-muted" title={e.sha256}>
                    SHA-256 {e.sha256.slice(0, 12)}...
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <a href={evidenceUrl(e.id)} target="_blank" rel="noopener noreferrer" className="font-medium text-brand hover:underline">
                    View
                  </a>
                  <a href={evidenceUrl(e.id, true)} className="font-medium text-brand hover:underline">
                    Download
                  </a>
                  {!archived && !locked &&
                    (confirmId === e.id ? (
                      <>
                        <button onClick={() => remove(e.id)} className="font-medium text-danger hover:underline">
                          Confirm remove
                        </button>
                        <button onClick={() => setConfirmId(null)} className="text-muted hover:underline">
                          Cancel
                        </button>
                      </>
                    ) : (
                      <button
                        onClick={() => setConfirmId(e.id)}
                        aria-label={`Remove ${e.original_name}`}
                        className="rounded-lg p-1.5 text-muted hover:bg-canvas hover:text-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    ))}
                  {locked && <span className="text-xs text-muted">Locked</span>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}