import Link from "next/link";
import {
  ArrowRight,
  Check,
  Download,
  KeyRound,
  Lock,
  Paperclip,
  Receipt,
  Scale,
  ShieldCheck,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/Logo";
import { LandingNav } from "@/components/landing/LandingNav";
import { btnOnDark, btnPrimary, btnSecondary } from "@/lib/styles";

const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: Receipt,
    title: "Record every transaction",
    body: "Buys, sales, P2P trades, swaps, deposits, withdrawals and transfers, with fees recorded separately.",
  },
  {
    icon: Paperclip,
    title: "Attach private evidence",
    body: "Keep receipts and screenshots with the transaction they support. Files stay private to your account.",
  },
  {
    icon: Scale,
    title: "Reconcile payments",
    body: "Compare the fiat amount you expected with what you report receiving, and follow each record from awaiting payment to confirmed by you.",
  },
  {
    icon: TrendingUp,
    title: "Understand performance",
    body: "See realised profit and loss with the rates, fees and cost-basis method stated next to every figure.",
  },
  {
    icon: ShieldCheck,
    title: "Honest about sources",
    body: "Every fact is labelled: entered by you, uploaded by you, or calculated by TradeProof. Nothing is presented as bank-verified.",
  },
  {
    icon: Download,
    title: "Export clear reports",
    body: "Timestamped reports with your selected dates, currency, methodology and plain-language limitations.",
  },
];

const STEPS = [
  { n: "1", title: "Record", body: "Enter a transaction, its legs and its fees in a few guided fields." },
  { n: "2", title: "Attach and reconcile", body: "Add evidence, compare expected and reported amounts, and confirm or dispute." },
  { n: "3", title: "Review and export", body: "Check your dashboard, then export a report for your own records or a professional." },
];

const FAQ = [
  {
    q: "Does TradeProof hold or move my crypto?",
    a: "No. TradeProof never holds funds, executes trades, or connects to your wallets or exchange accounts. You record activity yourself.",
  },
  {
    q: "Is a TradeProof report a bank statement?",
    a: "No. A report is a structured record built from what you enter and upload, plus calculations shown with their assumptions. It is not a bank statement, an exchange statement or a legal certificate.",
  },
  {
    q: "Do I need exchange API keys?",
    a: "No. TradeProof is manual-first. It needs no API keys, bank access or blockchain subscriptions.",
  },
  {
    q: "What does Evidence attached mean?",
    a: "It means you uploaded a file, such as a receipt screenshot, to the record. It supports your account of events. It does not prove that a payment settled or who sent it.",
  },
  {
    q: "What should I never upload?",
    a: "Seed phrases, private keys, passwords, card PINs or one-time codes. TradeProof will never ask you for them.",
  },
];

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className="flex items-center justify-between">
      <dt className="text-muted">{label}</dt>
      <dd className={strong ? "font-semibold text-ink" : "font-medium text-ink"}>{value}</dd>
    </div>
  );
}

function ReconciliationPreview() {
  return (
    <div className="relative mx-auto w-full max-w-md">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-brand-gradient opacity-10 blur-2xl" aria-hidden="true" />
      <div className="rounded-2xl border border-line bg-white p-5 shadow-float">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted">P2P sale</p>
            <p className="text-xl font-semibold">250 USDT</p>
          </div>
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-success">
            Confirmed by you
          </span>
        </div>
        <dl className="mt-5 space-y-3 text-sm">
          <Row label="Expected payment" value="₦250,000.00" />
          <Row label="Reported received" value="₦250,000.00" />
          <Row label="Variance" value="₦0.00" strong />
        </dl>
        <div className="mt-5 flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-xs font-medium text-brand-600">
          <Paperclip className="h-4 w-4" aria-hidden="true" />
          1 evidence file attached, uploaded by you
        </div>
        <p className="mt-3 text-[11px] leading-snug text-muted">
          A zero variance is a numerical match. It is not proof that a bank transfer settled.
        </p>
      </div>
      <span className="absolute -right-3 -top-4 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-medium shadow-card">
        Network fee: 1 USDT
      </span>
      <span className="absolute -bottom-4 -left-3 rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-medium shadow-card">
        Variance calculated by TradeProof
      </span>
      <p className="mt-8 text-center text-xs text-muted">Illustrative example</p>
    </div>
  );
}

export default function WelcomePage() {
  return (
    <div className="text-ink">
      <LandingNav />

      <section className="hero-bg">
        <div className="mx-auto grid max-w-6xl items-center gap-14 px-5 py-16 lg:grid-cols-[1.1fr_1fr] lg:py-24">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-100 bg-white px-3 py-1 text-xs font-medium text-brand-600">
              Built for Nigerian crypto traders
            </span>
            <h1 className="mt-5 text-5xl font-semibold leading-[1.05] tracking-tight sm:text-6xl">
              Welcome to <span className="text-brand-gradient">TradeProof</span>
            </h1>
            <p className="mt-5 text-2xl font-semibold leading-snug tracking-tight">
              Record, reconcile and prove your crypto transactions.
            </p>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-muted">
              A private place to keep a clear history of your crypto activity: log trades and fees,
              attach your evidence, reconcile what you were paid, and export reports you can stand behind.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={btnPrimary}>
                Get started <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#features" className={btnSecondary}>Learn more</a>
            </div>
            <ul className="mt-10 grid gap-5 sm:grid-cols-3">
              {[
                { icon: Lock, title: "Private by default", body: "Your records are visible only to you." },
                { icon: KeyRound, title: "You stay in control", body: "We never hold funds or execute trades." },
                { icon: Paperclip, title: "Evidence-aware", body: "Files are your evidence, not bank proof." },
              ].map(({ icon: Icon, title, body }) => (
                <li key={title} className="flex gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-sm">
                    <span className="block font-semibold">{title}</span>
                    <span className="text-muted">{body}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <ReconciliationPreview />
        </div>
      </section>

      <section id="features" className="scroll-mt-20 bg-white">
        <div className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="max-w-2xl text-3xl font-semibold tracking-tight">
            Everything you need to keep a record you can stand behind
          </h2>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, body }) => (
              <div key={title} className="rounded-card border border-line bg-canvas p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gradient text-white">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <h3 className="mt-4 text-base font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted">{body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-10 grid gap-5 md:grid-cols-3">
          {STEPS.map((s) => (
            <li key={s.n} className="rounded-card border border-line bg-white p-6 shadow-card">
              <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50 text-sm font-semibold text-brand">
                {s.n}
              </span>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="security" className="scroll-mt-20 bg-navy text-white">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-20 lg:grid-cols-2">
          <div>
            <h2 className="text-3xl font-semibold tracking-tight">Built around what we will never ask for</h2>
            <p className="mt-4 max-w-md text-white/70">
              TradeProof is a record-keeping tool, not an exchange. That boundary keeps your funds and
              credentials out of the picture.
            </p>
          </div>
          <ul className="space-y-4">
            {[
              "We never ask for seed phrases, private keys, exchange or bank passwords, PINs or one-time codes.",
              "We never hold your funds, execute trades, process payments or match you with counterparties.",
              "Your records and files are private to your account.",
              "Reports state their limits: user-maintained records, not bank or exchange certification.",
            ].map((t) => (
              <li key={t} className="flex gap-3 text-sm leading-relaxed text-white/85">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-cyan/20 text-cyan">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 py-20">
        <h2 className="text-3xl font-semibold tracking-tight">Questions, answered plainly</h2>
        <div className="mt-8 divide-y divide-line rounded-card border border-line bg-white">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="cursor-pointer list-none font-medium marker:hidden">
                <span className="flex items-center justify-between gap-4">
                  {f.q}
                  <span className="text-brand transition group-open:rotate-45" aria-hidden="true">+</span>
                </span>
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="px-5 pb-20">
        <div className="auth-panel mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 rounded-3xl p-10 text-white md:flex-row md:items-center">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight">Start your first record today</h2>
            <p className="mt-2 text-white/70">It takes a minute to create an account.</p>
          </div>
          <Link href="/register" className={btnOnDark}>
            Create your account <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <footer className="border-t border-line bg-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-5 py-8 text-sm text-muted md:flex-row md:items-center md:justify-between">
          <Logo />
          <p className="max-w-xl text-xs leading-relaxed">
            TradeProof is a record-keeping tool. It is not a bank, an exchange, a payment provider or a
            financial adviser, and its reports are not legal or tax certification.
          </p>
          <p className="text-xs">© 2026 TradeProof</p>
        </div>
      </footer>
    </div>
  );
}