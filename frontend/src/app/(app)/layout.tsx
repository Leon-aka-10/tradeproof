"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/lib/auth";

export default function AppLayout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();

  async function signOut() {
    await logout();
    router.replace("/login");
  }

  return (
    <RequireAuth>
      <div className="min-h-screen bg-gray-50 text-gray-900">
        <header className="border-b border-gray-200 bg-white">
          <nav className="mx-auto flex max-w-4xl items-center gap-4 px-4 py-3 text-sm">
            <span className="font-semibold">TradeProof</span>
            <Link href="/dashboard" className="text-gray-700 hover:underline">Dashboard</Link>
            <Link href="/settings" className="text-gray-700 hover:underline">Settings</Link>
            <span className="ml-auto text-gray-500">{user?.email}</span>
            <button onClick={signOut} className="text-blue-700 underline">Sign out</button>
          </nav>
        </header>
        <main className="mx-auto max-w-4xl p-4">{children}</main>
      </div>
    </RequireAuth>
  );
}