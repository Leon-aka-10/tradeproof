"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { describeError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { Banner, TextField, primaryButton } from "@/components/ui";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage(null);
    try {
      await register(name, email, password, confirmation);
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
      <h2 className="text-lg font-medium">Create your account</h2>
      {message && <Banner kind="error">{message}</Banner>}
      <TextField label="Full name" autoComplete="name" required
        value={name} onChange={(e) => setName(e.target.value)} error={errors.name?.[0]} />
      <TextField label="Email" type="email" autoComplete="email" required
        value={email} onChange={(e) => setEmail(e.target.value)} error={errors.email?.[0]} />
      <TextField label="Password (12+ characters, letters and numbers)" type="password"
        autoComplete="new-password" required
        value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password?.[0]} />
      <TextField label="Confirm password" type="password" autoComplete="new-password" required
        value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Creating account..." : "Create account"}
      </button>
      <p className="text-center text-sm text-gray-600">
        Already registered?{" "}
        <Link href="/login" className="text-blue-700 underline">Sign in</Link>
      </p>
    </form>
  );
}