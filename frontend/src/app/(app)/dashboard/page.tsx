"use client";

import Link from "next/link";
import {
  Banknote,
  Clock,
  Paperclip,
  Plus,
  Receipt,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { AreaChart, Sparkline } from "@/components/charts";
import { TransactionRow } from "@/components/transactions/TransactionRow";
import { useAuth } from "@/lib/auth";
import { demo } from "@/lib/demo-data";
import { relativeTime } from "@/lib/format";
import { btnPrimary } from "@/lib/styles";
import type { DashboardSummary } from "@/lib/types";
import { useApi } from "@/lib/useApi";

const DEMO = process.env.NEXT_PUBLIC_UI_DEMO === "true";

const TONES = {
  blue: {
    card: "from-[#EAF1FF] to-[#DCE8FF]",
    icon: "bg-[#2F6BFF]",
    stroke: "#2F6BFF",
  },
  green: {
    card: "from-[#E8FAF2] to-[#D6F5E7]",
    icon: "bg-[#17B26A]",
    stroke: "#17B26A",
  },
  purple: {
    card: "from-[#F1EDFF] to-[#E6DEFF]",
    icon: "bg-brand",
    stroke: "#5935F5",
  },
  amber: {
    card: "from-[#FFF3E6] to-[#FFE6CC]",
    icon: "bg-[#F79009]",
    stroke: "#F79009",
  },
} as const;

function StatCard({
  tone,
  icon: Icon,
  label,
  value,
  note,
  spark,
}: {
  tone: keyof typeof TONES;
  icon: LucideIcon;
  label: string;
  value: string;
  note: string;
  spark?: readonly number[];
}) {
  const t = TONES[tone];

  return (
    <div
      className={`rounded-card border border-white/70 bg-gradient-to-br p-4 shadow-card ${t.card}`}
    >
      <div className="flex items-center gap-3">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${t.icon}`}
        >
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>

        <div className="min-w-0">
          <p className="text-sm text-muted">{label}</p>
          <p className="truncate text-2xl font-semibold tracking-tight text-navy">
            {value}
          </p>
        </div>
      </div>

      <div className="mt-3 flex items-end justify-between gap-3">
        <p className="text-xs font-medium text-muted">{note}</p>

        {spark && <Sparkline values={spark} stroke={t.stroke} />}
      </div>
    </div>
  );
}

function Panel({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="rounded-card border border-line bg-white p-5 shadow-card">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-semibold text-navy">{title}</h2>
        {action}
      </div>

      {children}
    </section>
  );
}

function Empty({
  icon: Icon,
  title,
  body,
  action,
}: {
  icon: LucideIcon;
  title: string;
  body: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-dashed border-line bg-canvas/60 px-6 py-8 text-center">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 text-brand">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>

      <p className="mt-3 text-sm font-semibold">{title}</p>

      <p className="mt-1 max-w-xs text-xs leading-relaxed text-muted">
        {body}
      </p>

      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export default function DashboardPage() {
  const { user } = useAuth();

  const summary = useApi<{ data: DashboardSummary }>(
    "/dashboard/summary"
  );

  if (!user) return null;

  const s = summary.data?.data;
  const firstName = user.name.split(" ")[0];

  // Historical valuations are not available yet.
  // Never calculate real financial totals using JavaScript floats.
  const fmt = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: user.display_currency,
    maximumFractionDigits: 0,
  });

  return (
    <div className="space-y-6">
      {/* Welcome and dashboard actions */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Welcome back, {firstName}!
          </h1>

          <p className="mt-1 max-w-xl text-sm text-muted">
            Here is what you have recorded in TradeProof. Figures
            reflect only the records you enter, not live exchange
            balances.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {DEMO && (
            <span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-600">
              Sample volume and chart data
            </span>
          )}

          {s && s.outstanding_reconciliations > 0 && (
            <Link
              href="/reconciliation"
              className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-600 hover:bg-brand-100"
            >
              {s.outstanding_reconciliations} reconciliation
              {s.outstanding_reconciliations === 1 ? "" : "s"} need
              attention
            </Link>
          )}

          <span className="rounded-full border border-line bg-white px-3 py-1.5 text-xs text-muted">
            Reporting in {user.display_currency} - {user.timezone}
          </span>

          <Link href="/transactions/new" className={btnPrimary}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add transaction
          </Link>
        </div>
      </div>

      {/* API error */}
      {summary.error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-danger"
        >
          Could not load your dashboard data. {summary.error}
        </div>
      )}

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="blue"
          icon={Receipt}
          label="Recorded transactions"
          value={s ? String(s.transactions_count) : "-"}
          note={
            !s
              ? "Waiting for dashboard data"
              : s.transactions_count === 0
                ? "Nothing recorded yet"
                : "Archived records excluded"
          }
        />

        <StatCard
          tone="green"
          icon={Banknote}
          label="Recorded volume"
          value={DEMO ? fmt.format(demo.volume) : "-"}
          note={
            DEMO
              ? `${demo.volumeDelta} vs previous period`
              : "Needs valuation data (coming soon)"
          }
          spark={DEMO ? demo.sparkVolume : undefined}
        />

        <StatCard
          tone="purple"
          icon={Paperclip}
          label="Evidence attached"
          value={
            s && s.evidence_attached_percent !== null
              ? `${s.evidence_attached_percent}%`
              : "-"
          }
          note={
            s && s.transactions_count > 0
              ? `${s.transactions_with_evidence} of ${s.transactions_count} records have a file`
              : "Share of records with a file"
          }
        />

        <StatCard
          tone="amber"
          icon={Clock}
          label="Last activity"
          value={
            s?.last_activity_at
              ? relativeTime(s.last_activity_at)
              : s
                ? "None"
                : "-"
          }
          note={
            !s
              ? "Waiting for dashboard data"
              : s.last_activity_at
                ? "Most recent record added"
                : "No activity yet"
          }
        />
      </div>

      {/* Overview, recent transactions and trust */}
      <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-[1.5fr_1fr_0.9fr]">
        <Panel title="Transaction overview">
          {DEMO ? (
            <AreaChart
              labels={demo.weekLabels}
              values={demo.weekValues}
              formatTick={(n) =>
                n === 0 ? "0" : `${Math.round(n / 1000)}k`
              }
            />
          ) : (
            <Empty
              icon={TrendingUp}
              title="Charts need valuation data"
              body="Volume over time appears once TradeProof can value your records. Your transactions are already being saved."
            />
          )}
        </Panel>

        <Panel
          title="Recent transactions"
          action={
            <Link
              href="/transactions"
              className="text-xs font-semibold text-brand hover:underline"
            >
              View all →
            </Link>
          }
        >
          {!s && !summary.error && (
            <div className="space-y-3" aria-label="Loading transactions">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded-lg bg-canvas"
                />
              ))}
            </div>
          )}

          {s && s.recent.length > 0 && (
            <ul className="divide-y divide-line">
              {s.recent.map((tx) => (
                <TransactionRow
                  key={tx.id}
                  tx={tx}
                  timeZone={user.timezone}
                />
              ))}
            </ul>
          )}

          {s && s.recent.length === 0 && (
            <Empty
              icon={Receipt}
              title="No transactions yet"
              body="Your most recent records will be listed here, newest first."
              action={
                <Link
                  href="/transactions/new"
                  className={btnPrimary}
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add transaction
                </Link>
              }
            />
          )}
        </Panel>

        <section className="bg-brand-gradient relative overflow-hidden rounded-card p-5 text-white shadow-float lg:col-span-2 xl:col-span-1">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </span>

          <h2 className="mt-4 text-xl font-semibold">
            Evidence, not guarantees
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-white/85">
            TradeProof labels each fact as entered by you, uploaded
            as evidence, or calculated. A matching amount is a
            numerical match, not proof that a payment settled.
          </p>
        </section>
      </div>
    </div>
  );
}
