"use client";

import { useState, type FormEvent } from "react";
import { api, describeError } from "@/lib/api";
import { useAuth, type User } from "@/lib/auth";
import { Banner, TextField, primaryButton } from "@/components/ui";

function ProfileForm({ user }: { user: User }) {
  const { setUser } = useAuth();
  const [name, setName] = useState(user.name);
  const [timezone, setTimezone] = useState(user.timezone);
  const [currency, setCurrency] = useState(user.display_currency);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const zones = Array.from(new Set([user.timezone, ...Intl.supportedValuesOf("timeZone")]));

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setMessage(null);
    setSaved(false);
    try {
      const res = await api<{ data: User }>("/user", {
        method: "PATCH",
        body: { name, timezone, display_currency: currency.toUpperCase() },
      });
      setUser(res.data);
      setSaved(true);
    } catch (err) {
      const d = describeError(err);
      setErrors(d.fieldErrors);
      setMessage(d.message);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4 rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="font-medium">Profile</h2>
      {message && <Banner kind="error">{message}</Banner>}
      {saved && <Banner kind="success">Profile saved.</Banner>}
      <TextField label="Full name" value={name} onChange={(e) => setName(e.target.value)} error={errors.name?.[0]} />
      <label className="block text-sm">
        <span className="mb-1 block font-medium text-gray-800">Timezone (used in reports)</span>
        <select value={timezone} onChange={(e) => setTimezone(e.target.value)}
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900">
          {zones.map((z) => <option key={z} value={z}>{z}</option>)}
        </select>
        {errors.timezone?.[0] && <span className="mt-1 block text-xs text-red-600">{errors.timezone[0]}</span>}
      </label>
      <TextField label="Display currency (3-letter code, e.g. NGN)" maxLength={3}
        value={currency} onChange={(e) => setCurrency(e.target.value)} error={errors.display_currency?.[0]} />
      <p className="text-xs text-gray-500">Email: {user.email} (cannot be changed yet).</p>
      <button type="submit" className={primaryButton}>Save profile</button>
    </form>
  );
}

function PasswordForm() {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setErrors({});
    setMessage(null);
    setSaved(false);
    try {
      await api("/user/password", {
        method: "PUT",
        body: { current_password: current, password: next, password_confirmation: confirmation },
      });
      setCurrent("");
      setNext("");
      setConfirmation("");
      setSaved(true);
    } catch (err) {
      const d = describeError(err);
      setErrors(d.fieldErrors);
      setMessage(d.message);
    }
  }

  return (
    <form onSubmit={onSubmit} className="max-w-md space-y-4 rounded-lg border border-gray-200 bg-white p-4">
      <h2 className="font-medium">Change password</h2>
      {message && <Banner kind="error">{message}</Banner>}
      {saved && <Banner kind="success">Password changed.</Banner>}
      <TextField label="Current password" type="password" autoComplete="current-password"
        value={current} onChange={(e) => setCurrent(e.target.value)} error={errors.current_password?.[0]} />
      <TextField label="New password" type="password" autoComplete="new-password"
        value={next} onChange={(e) => setNext(e.target.value)} error={errors.password?.[0]} />
      <TextField label="Confirm new password" type="password" autoComplete="new-password"
        value={confirmation} onChange={(e) => setConfirmation(e.target.value)} />
      <button type="submit" className={primaryButton}>Change password</button>
    </form>
  );
}

export default function SettingsPage() {
  const { user } = useAuth();
  if (!user) return null;

  return (
    <section className="space-y-6">
      <h1 className="text-xl font-semibold">Settings</h1>
      <ProfileForm user={user} />
      <PasswordForm />
    </section>
  );
}