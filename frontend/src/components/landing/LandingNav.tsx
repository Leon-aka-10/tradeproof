"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/auth";
import { btnPrimaryPill, btnSecondaryPill } from "@/lib/styles";

const LINKS = [
  ["Features", "#features"],
  ["Security", "#security"],
  ["Pricing", "#pricing"],
  ["FAQ", "#faq"],
] as const;

export function LandingNav() {
  const { user, loading } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-white/60 bg-white/55 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-8 px-5">
        <Link href="/" aria-label="TradeProof home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-7 text-sm font-medium text-navy/80 md:flex" aria-label="Sections">
          {LINKS.map(([label, href]) => (
            <a key={href} href={href} className="hover:text-brand">
              {label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {loading ? (
            <div className="h-10 w-40" />
          ) : user ? (
            <Link href="/dashboard" className={btnPrimaryPill}>Open dashboard</Link>
          ) : (
            <>
              <Link href="/login" className={btnSecondaryPill}>Sign in</Link>
              <Link href="/register" className={btnPrimaryPill}>Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}