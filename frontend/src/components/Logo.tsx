export function LogoMark({ className = "h-8 w-8" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="tp-shield" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7C5CFF" />
          <stop offset="1" stopColor="#4B28DB" />
        </linearGradient>
      </defs>
      <path
        d="M16 2 4 6.5v8.2c0 7.2 4.9 12.9 12 15.3 7.1-2.4 12-8.1 12-15.3V6.5L16 2Z"
        fill="url(#tp-shield)"
      />
      <path
        d="m10.5 16.2 3.9 3.9 7.1-7.6"
        fill="none"
        stroke="#fff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function Logo({ tone = "dark", className = "" }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <LogoMark />
      <span
        className={`text-lg font-semibold tracking-tight ${tone === "light" ? "text-white" : "text-navy"}`}
      >
        TradeProof
      </span>
    </span>
  );
}