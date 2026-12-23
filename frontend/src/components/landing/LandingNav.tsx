"use client";

import Link from "next/link";
import { Logo } from "@/components/Logo";
import { useAuth } from "@/lib/auth";
import { btnPrimary, btnSecondary } from "@/lib/styles";

export function LandingNav() {
  const { user, loading } = useAuth();

  return (
    <header className="sticky top-0 z-30 border-b border-line/70 bg-white/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
        <Link href="/" aria-label="TradeProof home">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-6 text-sm font-medium text-muted md:flex" aria-label="Sections">
          <a href="#features" className="hover:text-ink">Features</a>
          <a href="#security" className="hover:text-ink">Security</a>
          <a href="#faq" className="hover:text-ink">FAQ</a>
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {loading ? (
            <div className="h-10 w-40" />
          ) : user ? (
            <Link href="/dashboard" className={btnPrimary}>Open dashboard</Link>
          ) : (
            <>
              <Link href="/login" className={btnSecondary}>Sign in</Link>
              <Link href="/register" className={btnPrimary}>Get started</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}