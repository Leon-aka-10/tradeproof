"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Coins, Globe, Mail, User as UserIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { describeError } from "@/lib/api";
import { useAuth } from "@/lib/auth";
import { CURRENCIES, TIMEZONES } from "@/lib/options";
import {
  Banner,
  PasswordField,
  SelectField,
  TextField,
  primaryButton,
} from "@/components/ui";

export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [timezone, setTimezone] = useState("Africa/Lagos");
  const [currency, setCurrency] = useState("NGN");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErrors({});
    setMessage(null);
    try {
      await register({
        name,
        email,
        password,
        passwordConfirmation: confirmation,
        timezone,
        displayCurrency: currency,
      });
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
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">Create your account</h1>
        <p className="mt-2 text-sm text-muted">
          Join TradeProof and take control of your crypto transaction history.
        </p>
      </div>
      {message && <Banner kind="error">{message}</Banner>}
      <TextField
        label="Full name"
        icon={UserIcon}
        autoComplete="name"
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={errors.name?.[0]}
      />
      <TextField
        label="Email address"
        type="email"
        icon={Mail}
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        error={errors.email?.[0]}
      />
      <PasswordField
        label="Password (12+ characters, letters and numbers)"
        autoComplete="new-password"
        required
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={errors.password?.[0]}
      />
      <PasswordField
        label="Confirm password"
        autoComplete="new-password"
        required
        value={confirmation}
        onChange={(e) => setConfirmation(e.target.value)}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Timezone"
          icon={Globe}
          value={timezone}
          onChange={(e) => setTimezone(e.target.value)}
          error={errors.timezone?.[0]}
        >
          {TIMEZONES.map((z) => (
            <option key={z} value={z}>{z}</option>
          ))}
        </SelectField>
        <SelectField
          label="Display currency"
          icon={Coins}
          value={currency}
          onChange={(e) => setCurrency(e.target.value)}
          error={errors.display_currency?.[0]}
        >
          {CURRENCIES.map((c) => (
            <option key={c.code} value={c.code}>{c.label}</option>
          ))}
        </SelectField>
      </div>
      <button type="submit" disabled={busy} className={primaryButton}>
        {busy ? "Creating account..." : "Create account"}
        {!busy && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
      </button>
      <p className="text-center text-sm text-muted">
        Already registered?{" "}
        <Link href="/login" className="font-semibold text-brand hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}