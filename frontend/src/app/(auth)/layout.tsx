import Link from "next/link";
import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { Logo, LogoMark } from "@/components/Logo";

const POINTS = [
  "Record every transaction and fee",
  "Attach evidence and reconcile payments",
  "Export clear, timestamped reports",
];

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <main className="grid min-h-screen lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="auth-panel relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col">
        <Link href="/" aria-label="TradeProof home">
          <Logo tone="light" />
        </Link>
        <div className="mt-16 max-w-md">
          <h2 className="text-4xl font-semibold leading-tight tracking-tight">
            Record, reconcile and prove your{" "}
            <span className="text-cyan">crypto transactions.</span>
          </h2>
          <p className="mt-4 text-white/70">
            A private, evidence-aware record of your crypto activity, built for traders who need to
            show their work.
          </p>
          <ul className="mt-8 space-y-3 text-sm">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-3">
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand text-white">
                  <Check className="h-3 w-3" aria-hidden="true" />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mt-auto flex justify-center pt-10" aria-hidden="true">
          <div className="absolute inset-x-10 bottom-0 h-24 rounded-full bg-brand/40 blur-3xl" />
          <LogoMark className="relative h-40 w-40 drop-shadow-[0_20px_40px_rgba(89,53,245,0.55)]" />
          <span className="absolute bottom-4 left-10 flex h-12 w-12 items-center justify-center rounded-full bg-amber-400 text-xs font-bold text-navy shadow-lg">BTC</span>
          <span className="absolute right-12 top-2 flex h-12 w-12 items-center justify-center rounded-full bg-indigo-400 text-xs font-bold text-white shadow-lg">ETH</span>
          <span className="absolute bottom-0 right-6 flex h-11 w-11 items-center justify-center rounded-full bg-emerald-400 text-[10px] font-bold text-navy shadow-lg">USDT</span>
        </div>
      </aside>

      <section className="flex flex-col items-center justify-center bg-white px-5 py-10 sm:px-10">
        <Link href="/" className="mb-8 lg:hidden" aria-label="TradeProof home">
          <Logo />
        </Link>
        <div className="w-full max-w-md">{children}</div>
      </section>
    </main>
  );
}