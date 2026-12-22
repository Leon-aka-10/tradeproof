"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { describeError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Banner, TextField, primaryButton } from "@/components/ui";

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
    <form onSubmit={onSubmit} className="space-y-4">
      <h2 className="text-lg font-medium">Sign in</h2>
      {message && <Banner kind="error">{message}</Banner>}
      <TextField label="Email" type="email" autoComplete="email" required
        value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email?.[0]} />
      <TextField label="Password" type="password" autoComplete="current-password" required
        value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password?.[0]} />
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Signing in..." : "Sign in"}
      </button>
      <p className="text-center text-sm text-gray-600">
        No account yet?{" "}
        <Link href="/register" className="text-blue-700 underline">Create one</Link>
      </p>
    </form>
  );
}