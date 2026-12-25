"use client";

import {
  ChevronDown,
  Eye,
  EyeOff,
  Lock,
  type LucideIcon,
} from "lucide-react";
import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { btnPrimary } from "@/lib/styles";

export const primaryButton = `${btnPrimary} w-full`;

export const inputBase =
  "w-full rounded-xl border border-line bg-white py-2.5 text-sm text-ink placeholder:text-muted/70 focus:border-brand focus:outline-none focus:ring-4 focus:ring-brand/15";

type FieldProps = {
  label: string;
  error?: string;
  icon?: LucideIcon;
};

function FieldShell({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="text-sm">
      <label
        htmlFor={id}
        className="mb-1.5 block font-medium text-ink"
      >
        {label}
      </label>

      <div className="relative">{children}</div>

      {error && (
        <p role="alert" className="mt-1.5 text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
}

const iconClass =
  "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted";

export function TextField({
  label,
  error,
  icon: Icon,
  ...props
}: FieldProps & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();

  return (
    <FieldShell id={id} label={label} error={error}>
      {Icon && (
        <Icon className={iconClass} aria-hidden="true" />
      )}

      <input
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        className={`${inputBase} ${
          Icon ? "pl-10" : "pl-3.5"
        } pr-3.5`}
      />
    </FieldShell>
  );
}

export function PasswordField({
  label,
  error,
  ...props
}: Omit<FieldProps, "icon"> &
  Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  const id = useId();
  const [visible, setVisible] = useState(false);

  return (
    <FieldShell id={id} label={label} error={error}>
      <Lock className={iconClass} aria-hidden="true" />

      <input
        {...props}
        id={id}
        type={visible ? "text" : "password"}
        aria-invalid={error ? true : undefined}
        className={`${inputBase} pl-10 pr-11`}
      />

      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-muted hover:text-ink"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" />
        ) : (
          <Eye className="h-4 w-4" />
        )}
      </button>
    </FieldShell>
  );
}

export function SelectField({
  label,
  error,
  icon: Icon,
  children,
  ...props
}: FieldProps &
  SelectHTMLAttributes<HTMLSelectElement> & {
    children: ReactNode;
  }) {
  const id = useId();

  return (
    <FieldShell id={id} label={label} error={error}>
      {Icon && (
        <Icon className={iconClass} aria-hidden="true" />
      )}

      <select
        {...props}
        id={id}
        className={`${inputBase} appearance-none ${
          Icon ? "pl-10" : "pl-3.5"
        } pr-10`}
      >
        {children}
      </select>

      <ChevronDown
        className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />
    </FieldShell>
  );
}

export function Banner({
  kind,
  children,
}: {
  kind: "error" | "success";
  children: ReactNode;
}) {
  const color =
    kind === "error"
      ? "border-red-200 bg-red-50 text-danger"
      : "border-emerald-200 bg-emerald-50 text-success";

  return (
    <p
      role={kind === "error" ? "alert" : "status"}
      className={`rounded-xl border px-3 py-2 text-sm ${color}`}
    >
      {children}
    </p>
  );
}

export function TextAreaField({
  label,
  error,
  ...props
}: {
  label: string;
  error?: string;
} & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const id = useId();

  return (
    <FieldShell id={id} label={label} error={error}>
      <textarea
        {...props}
        id={id}
        aria-invalid={error ? true : undefined}
        className={`${inputBase} px-3.5`}
      />
    </FieldShell>
  );
}