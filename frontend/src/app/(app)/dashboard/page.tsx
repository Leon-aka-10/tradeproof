"use client";

import { useAuth } from "@/lib/auth";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <section className="space-y-3">
      <h1 className="text-xl font-semibold">Welcome, {user?.name}</h1>
      <p className="text-sm text-gray-600">
        Your records and reports will appear here. Figures on this dashboard will reflect only the
        transactions you record in TradeProof, not live exchange balances.
      </p>
      <p className="text-sm text-gray-600">
        Reporting timezone: {user?.timezone}. Display currency: {user?.display_currency}.
      </p>
    </section>
  );
}