"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeftRight,
  FileText,
  LayoutDashboard,
  LogOut,
  Wallet,
  Menu,
  Scale,
  Search,
  Settings,
  type LucideIcon,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { RequireAuth } from "@/components/RequireAuth";
import { useAuth } from "@/lib/auth";

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
  soon?: boolean;
};

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/transactions", label: "Transactions", icon: ArrowLeftRight },
  { href: "/wallets", label: "Wallets", icon: Wallet },
  { href: "/reports", label: "Reports", icon: FileText, soon: true },
  { href: "/reconciliation", label: "Reconciliation", icon: Scale },
  { href: "/settings", label: "Settings", icon: Settings },
];

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join("") || "?"
  );
}

function SidebarContent({
  onNavigate,
}: {
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();

  async function signOut() {
    await logout();
    router.replace("/login");
  }

  const base =
    "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition";

  return (
    <div className="flex h-full flex-col bg-navy text-white">
      <div className="px-5 py-6">
        <Logo tone="light" />
      </div>

      <nav className="flex-1 space-y-1 px-3" aria-label="Main">
        {NAV.map((item) => {
          const active =
            pathname === item.href ||
            pathname.startsWith(`${item.href}/`);

          if (item.soon) {
            return (
              <div
                key={item.href}
                aria-disabled="true"
                className={`${base} cursor-not-allowed text-white/40`}
              >
                <item.icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.label}</span>
                <span className="ml-auto rounded-full bg-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide">
                  Soon
                </span>
              </div>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={`${base} ${
                active
                  ? "bg-brand text-white shadow-float"
                  : "text-white/75 hover:bg-white/10 hover:text-white"
              }`}
            >
              <item.icon className="h-5 w-5" aria-hidden="true" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-white/10 p-4">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-100 text-sm font-semibold text-brand-600">
            {initials(user?.name ?? "")}
          </span>

          <div className="min-w-0">
            <p className="truncate text-sm font-medium">{user?.name}</p>
            <p className="truncate text-xs text-white/60">
              {user?.email}
            </p>
          </div>
        </div>

        <button
          onClick={signOut}
          className="mt-3 flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-white/75 hover:bg-white/10 hover:text-white"
        >
          <LogOut className="h-4 w-4" aria-hidden="true" />
          Logout
        </button>
      </div>
    </div>
  );
}

export default function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const { user } = useAuth();

  return (
    <RequireAuth>
      <div className="min-h-screen lg:pl-64">
        <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
          <SidebarContent />
        </aside>

        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <button
              aria-label="Close menu"
              className="absolute inset-0 bg-navy-900/60"
              onClick={() => setOpen(false)}
            />

            <aside className="absolute inset-y-0 left-0 w-72 max-w-[85%]">
              <SidebarContent onNavigate={() => setOpen(false)} />
            </aside>
          </div>
        )}

        <div className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 lg:px-8">
            <button
              onClick={() => setOpen(true)}
              aria-label="Open menu"
              className="rounded-lg p-2 text-ink hover:bg-white lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="relative hidden max-w-md flex-1 sm:block">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />

              <input
                disabled
                aria-label="Search (available with transactions)"
                title="Search arrives with transactions"
                placeholder="Search transactions, wallets or hash..."
                className="w-full cursor-not-allowed rounded-xl border border-line bg-white/70 py-2.5 pl-10 pr-3 text-sm placeholder:text-muted/70"
              />
            </div>

            <span
              title={user?.name}
              className="ml-auto flex h-9 w-9 items-center justify-center rounded-full bg-navy text-xs font-semibold text-white"
            >
              {initials(user?.name ?? "")}
            </span>
          </div>
        </div>

        <main className="mx-auto max-w-7xl px-4 py-6 lg:px-8">
          {children}
        </main>
      </div>
    </RequireAuth>
  );
}
