"use client";

import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Banknote,
  Clock,
  Paperclip,
  Receipt,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import type { ReactNode } from "react";
import { AreaChart, Sparkline } from "@/components/charts";
import { useAuth } from "@/lib/auth";
import { demo } from "@/lib/demo-data";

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
          <p className="truncate text-2xl font-semibold tracking-tight">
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
        <h2 className="font-semibold">{title}</h2>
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
}: {
  icon: LucideIcon;
  title: string;
  body: string;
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
    </div>
  );
}

const KIND_ICON = {
  received: {
    icon: ArrowDownLeft,
    tone: "bg-emerald-50 text-success",
  },
  sent: {
    icon: ArrowUpRight,
    tone: "bg-orange-50 text-warn",
  },
  swap: {
    icon: ArrowLeftRight,
    tone: "bg-blue-50 text-[#2F6BFF]",
  },
} as const;

export default function DashboardPage() {
  const { user } = useAuth();

  if (!user) return null;

  // Phase 3: amounts will arrive from the API as decimal strings.
  // Never do money arithmetic in JavaScript; format only.
  const fmt = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: user.display_currency,
    maximumFractionDigits: 0,
  });

  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-6">
      {/* Dashboard welcome */}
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

        {/* Sample-data and reporting badges */}
        <div className="flex flex-wrap items-center gap-2">
          {DEMO && (
            <span className="rounded-full bg-brand-50 px-3 py-1.5 text-xs font-medium text-brand-600">
              Sample data
            </span>
          )}

          <span className="rounded-full border border-line bg-white px-3 py-1.5 text-xs text-muted">
            Reporting in {user.display_currency} - {user.timezone}
          </span>
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          tone="blue"
          icon={Receipt}
          label="Recorded transactions"
          value={DEMO ? String(demo.count) : "0"}
          note={
            DEMO
              ? `${demo.countDelta} vs previous period`
              : "Nothing recorded yet"
          }
          spark={DEMO ? demo.sparkCount : undefined}
        />

        <StatCard
          tone="green"
          icon={Banknote}
          label="Recorded volume"
          value={fmt.format(DEMO ? demo.volume : 0)}
          note={
            DEMO
              ? `${demo.volumeDelta} vs previous period`
              : "Totals appear with your first record"
          }
          spark={DEMO ? demo.sparkVolume : undefined}
        />

        <StatCard
          tone="purple"
          icon={Paperclip}
          label="Evidence attached"
          value={DEMO ? `${demo.evidencePct}%` : "-"}
          note={
            DEMO
              ? "of records have a file attached"
              : "Share of records with a file"
          }
          spark={DEMO ? demo.sparkEvidence : undefined}
        />

        <StatCard
          tone="amber"
          icon={Clock}
          label="Last activity"
          value={DEMO ? demo.lastActivity : "None"}
          note={DEMO ? "Most recent record" : "No activity yet"}
          spark={DEMO ? demo.sparkActivity : undefined}
        />
      </div>

      {/* Transaction overview, recent activity and trust */}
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
              title="No activity to chart yet"
              body="Once you record transactions, your recorded volume by day will appear here."
            />
          )}
        </Panel>

        <Panel title="Recent transactions">
          {DEMO ? (
            <ul className="divide-y divide-line">
              {demo.recent.map((r) => {
                const k = KIND_ICON[r.kind];

                return (
                  <li
                    key={r.label}
                    className="flex items-center gap-3 py-3"
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${k.tone}`}
                    >
                      <k.icon
                        className="h-5 w-5"
                        aria-hidden="true"
                      />
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium">
                        {r.label}
                      </p>

                      <p className="text-xs text-muted">
                        {r.when}
                      </p>
                    </div>

                    <p
                      className={`text-sm font-semibold ${
                        r.amount < 0
                          ? "text-danger"
                          : "text-success"
                      }`}
                    >
                      {r.amount < 0 ? "-" : "+"}
                      {fmt.format(Math.abs(r.amount))}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <Empty
              icon={Receipt}
              title="No transactions yet"
              body="Your most recent records will be listed here, newest first."
            />
          )}
        </Panel>

        {/* Trust and transparency */}
        <section className="bg-brand-gradient relative overflow-hidden rounded-card p-5 text-white shadow-float lg:col-span-2 xl:col-span-1">
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/15">
            <ShieldCheck
              className="h-5 w-5"
              aria-hidden="true"
            />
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