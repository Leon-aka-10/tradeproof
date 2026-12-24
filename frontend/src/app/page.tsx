import Link from "next/link";
import {
  ArrowRight,
  Check,
  Download,
  Lock,
  Paperclip,
  Play,
  Receipt,
  Scale,
  ShieldCheck,
  TrendingUp,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { HeroArt } from "@/components/landing/HeroArt";
import { LandingNav } from "@/components/landing/LandingNav";
import { Logo } from "@/components/Logo";
import { btnOnDark, btnPrimary, btnSecondary } from "@/lib/styles";

const TRUST: { icon: LucideIcon; line1: string; line2: string }[] = [
  { icon: ShieldCheck, line1: "Private", line2: "by default" },
  { icon: Zap, line1: "Fast manual", line2: "entry" },
  { icon: Lock, line1: "Your data,", line2: "your control" },
];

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

export default function WelcomePage() {
  return (
    <div className="text-ink">
      <LandingNav />

      <section className="hero-bg relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 py-12 lg:grid-cols-2 lg:py-16">
          <div>
            <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight sm:text-6xl lg:text-7xl">
              <span className="block text-navy">Welcome to</span>
              <span className="text-brand-gradient block">TradeProof</span>
            </h1>
            <p className="mt-6 max-w-md text-2xl font-bold leading-snug tracking-tight text-navy">
              Record, reconcile and prove your crypto transactions.
            </p>
            <p className="mt-4 max-w-md text-base leading-relaxed text-navy/70">
              A private, easy-to-use place to track your trades, attach your evidence and generate
              clear, exportable reports.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/register" className={btnPrimary}>
                Get started <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <a href="#features" className={btnSecondary}>
                <Play className="h-4 w-4" aria-hidden="true" /> Learn more
              </a>
            </div>
            <ul className="mt-10 flex flex-wrap gap-x-8 gap-y-4">
              {TRUST.map(({ icon: Icon, line1, line2 }) => (
                <li key={line1} className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/80 text-brand shadow-card">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold leading-tight text-navy">
                    {line1}
                    <br />
                    {line2}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex justify-center">
            <HeroArt />
          </div>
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

      <section id="pricing" className="mx-auto max-w-4xl scroll-mt-20 px-5 py-20">
        <div className="rounded-3xl border border-line bg-white p-10 text-center shadow-card">
          <h2 className="text-3xl font-semibold tracking-tight">Pricing is being finalised</h2>
          <p className="mx-auto mt-3 max-w-lg text-muted">
            We are shaping plans together with our first users. Create an account to be among the first
            to try TradeProof and help decide what is included.
          </p>
          <Link href="/register" className={`${btnPrimary} mt-6`}>
            Get started <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section id="faq" className="mx-auto max-w-3xl scroll-mt-20 px-5 pb-20">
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