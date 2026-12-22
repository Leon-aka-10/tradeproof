import type { InputHTMLAttributes } from "react";

export const primaryButton =
  "w-full rounded-md bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800 disabled:opacity-60";

export function TextField({
  label,
  error,
  ...props
}: { label: string; error?: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block font-medium text-gray-800">{label}</span>
      <input
        {...props}
        className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-blue-600 focus:outline-none"
      />
      {error && <span className="mt-1 block text-xs text-red-600">{error}</span>}
    </label>
  );
}

export function Banner({ kind, children }: { kind: "error" | "success"; children: React.ReactNode }) {
  const color =
    kind === "error"
      ? "border-red-300 bg-red-50 text-red-800"
      : "border-green-300 bg-green-50 text-green-800";
  return <p className={`rounded-md border px-3 py-2 text-sm ${color}`}>{children}</p>;
}