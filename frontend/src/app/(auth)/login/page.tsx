"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Mail } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Banner, PasswordField, TextField, primaryButton } from "@/components/ui";

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage(null);
    try {
      await login(email, password);
      router.replace("/dashboard");
    } catch (err) {
      const d = describeError(err);
      setErrors(d.fieldErrors);
      setMessage(d.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Welcome back</h1>
        <p className="mt-2 text-sm text-muted">Sign in to your TradeProof account</p>
      </div>
      {message && <Banner kind="error">{message}</Banner>}
      <TextField
        label="Email address"
        type="email"
        icon={Mail}
        autoComplete="email"
        placeholder="you@example.com"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email?.[0]}
      />
      <PasswordField
        label="Password"
        autoComplete="current-password"
        placeholder="Your password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password?.[0]}
      />
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Signing in..." : "Sign in"}
        {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
      </button>
      <p className="text-center text-sm text-muted">
        No account yet?{" "}
        <Link href="/register" className="font-semibold text-brand hover:underline">
          Create one
        </Link>
      </p>
    </form>
  );
}