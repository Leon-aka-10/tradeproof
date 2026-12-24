export const btnBase =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60";

const pillBase = btnBase.replace("rounded-xl", "rounded-full");

export const btnPrimary = `${btnBase} bg-brand-gradient text-white shadow-float hover:brightness-110`;
export const btnSecondary = `${btnBase} border border-line bg-white text-ink hover:bg-brand-50`;
export const btnOnDark = `${btnBase} bg-white text-navy hover:bg-brand-50`;

export const btnPrimaryPill = `${pillBase} bg-brand-gradient text-white shadow-float hover:brightness-110`;
export const btnSecondaryPill = `${pillBase} border border-line bg-white text-ink hover:bg-brand-50`;