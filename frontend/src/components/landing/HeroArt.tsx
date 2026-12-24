const CANDLES = [
  { hi: 190, lo: 215, top: 196, bot: 208, up: false },
  { hi: 182, lo: 212, top: 190, bot: 206, up: true },
  { hi: 176, lo: 204, top: 182, bot: 198, up: true },
  { hi: 184, lo: 206, top: 188, bot: 202, up: false },
  { hi: 164, lo: 196, top: 170, bot: 190, up: true },
  { hi: 150, lo: 182, top: 156, bot: 176, up: true },
  { hi: 156, lo: 178, top: 160, bot: 172, up: false },
  { hi: 138, lo: 170, top: 144, bot: 164, up: true },
  { hi: 120, lo: 152, top: 126, bot: 146, up: true },
  { hi: 112, lo: 140, top: 118, bot: 132, up: false },
  { hi: 92, lo: 128, top: 98, bot: 122, up: true },
  { hi: 70, lo: 108, top: 76, bot: 100, up: true },
  { hi: 52, lo: 90, top: 58, bot: 82, up: true },
  { hi: 38, lo: 70, top: 44, bot: 64, up: true },
] as const;

export function HeroArt() {
  return (
    <svg
      viewBox="0 0 520 520"
      className="h-auto w-full max-w-[540px]"
      style={{ fontFamily: "var(--font-geist-sans), system-ui, sans-serif" }}
      role="img"
      aria-label="Illustration: the TradeProof app on a phone, crypto coins and a transaction summary card"
    >
      <defs>
        <linearGradient id="hx-wave" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#D8CFFF" />
          <stop offset="1" stopColor="#8F73FF" />
        </linearGradient>
        <radialGradient id="hx-glow" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#FFFFFF" stopOpacity="0.9" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="hx-screen" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#F7F8FF" />
          <stop offset="1" stopColor="#E6E8FF" />
        </linearGradient>
        <linearGradient id="hx-check" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#35D0F0" />
          <stop offset="1" stopColor="#2F6BFF" />
        </linearGradient>
        <radialGradient id="hx-btc" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#FFDB78" />
          <stop offset="0.6" stopColor="#F5A524" />
          <stop offset="1" stopColor="#DE8A00" />
        </radialGradient>
        <radialGradient id="hx-eth" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#A99BFF" />
          <stop offset="0.6" stopColor="#6A4DF0" />
          <stop offset="1" stopColor="#4B2FD0" />
        </radialGradient>
        <radialGradient id="hx-usdt" cx="0.35" cy="0.3" r="0.8">
          <stop offset="0" stopColor="#6BEBC8" />
          <stop offset="0.6" stopColor="#26B58C" />
          <stop offset="1" stopColor="#15866F" />
        </radialGradient>
        <filter id="hx-shadow" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#2A1B8F" floodOpacity="0.28" />
        </filter>
        <filter id="hx-shadow-sm" x="-30%" y="-30%" width="160%" height="170%">
          <feDropShadow dx="0" dy="8" stdDeviation="8" floodColor="#2A1B8F" floodOpacity="0.18" />
        </filter>
      </defs>

      {/* glow and purple wave */}
      <ellipse cx="380" cy="290" rx="170" ry="210" fill="url(#hx-glow)" />
      <path d="M0 520V462C80 424 170 496 270 466S450 414 520 446V520Z" fill="url(#hx-wave)" opacity="0.55" />
      <path d="M0 520V492C110 468 210 520 320 498S470 470 520 486V520Z" fill="#A58BFF" opacity="0.5" />

      {/* candlestick chart */}
      <g opacity="0.92">
        {[60, 110, 160, 210].map((y) => (
          <line key={y} x1="252" x2="512" y1={y} y2={y} stroke="#D3D8F2" strokeDasharray="3 5" />
        ))}
        {CANDLES.map((c, i) => {
          const x = 262 + i * 18.5;
          const color = c.up ? "#2BC48A" : "#F2557B";
          return (
            <g key={i}>
              <line x1={x} x2={x} y1={c.hi} y2={c.lo} stroke={color} strokeWidth="2" strokeLinecap="round" />
              <rect x={x - 4.5} y={c.top} width="9" height={c.bot - c.top} rx="2" fill={color} />
            </g>
          );
        })}
      </g>

      {/* phone */}
      <g transform="translate(285 110) rotate(10 85 170)" filter="url(#hx-shadow)">
        <rect width="170" height="340" rx="30" fill="#0F1738" />
        <rect x="6" y="6" width="158" height="328" rx="25" fill="url(#hx-screen)" />
        <rect x="60" y="13" width="50" height="8" rx="4" fill="#0F1738" />
        <text x="85" y="64" textAnchor="middle" fontSize="15" fontWeight="800" fill="#5935F5">
          TradeProof
        </text>
        <circle cx="85" cy="150" r="52" fill="#FFFFFF" opacity="0.9" />
        <circle cx="85" cy="150" r="44" fill="url(#hx-check)" />
        <path d="M64 150l15 15 28-32" fill="none" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" />
        <text x="85" y="236" textAnchor="middle" fontSize="20" fontWeight="800" fill="#101A3A">
          All Good!
        </text>
        <text x="85" y="258" textAnchor="middle" fontSize="11" fill="#5B6482">
          Your records are
        </text>
        <text x="85" y="274" textAnchor="middle" fontSize="11" fill="#5B6482">
          up to date.
        </text>
        <rect x="26" y="298" width="118" height="10" rx="5" fill="#D9DDF5" />
        <rect x="26" y="316" width="76" height="10" rx="5" fill="#E4E7F9" />
      </g>

      {/* floating summary card */}
      <g transform="translate(196 24) rotate(-7)" filter="url(#hx-shadow-sm)">
        <rect width="196" height="94" rx="16" fill="#FFFFFF" />
        <text x="16" y="27" fontSize="11" fill="#5B6482">
          Total Transactions
        </text>
        <text x="16" y="58" fontSize="25" fontWeight="800" fill="#101A3A">
          ₦2,450,000
        </text>
        <path d="M17 82L24 75M18 75H24V81" fill="none" stroke="#12A05C" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        <text x="30" y="82" fontSize="11" fontWeight="700" fill="#12A05C">
          +12.5%
        </text>
      </g>

      {/* BTC */}
      <g transform="translate(96 238) rotate(-12)" filter="url(#hx-shadow)">
        <circle r="52" fill="url(#hx-btc)" />
        <circle r="42" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" />
        <path d="M-6 -30v9M6 -30v9M-6 21v9M6 21v9" stroke="#FFFFFF" strokeWidth="4" strokeLinecap="round" />
        <text y="18" textAnchor="middle" fontSize="52" fontWeight="800" fill="#FFFFFF">
          B
        </text>
      </g>

      {/* ETH */}
      <g transform="translate(215 318) rotate(8)" filter="url(#hx-shadow)">
        <circle r="42" fill="url(#hx-eth)" />
        <circle r="33" fill="none" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="3" />
        <polygon points="0,-26 -15,3 0,-5" fill="#FFFFFF" opacity="0.95" />
        <polygon points="0,-26 15,3 0,-5" fill="#FFFFFF" opacity="0.75" />
        <polygon points="-15,7 0,1 15,7 0,13" fill="#FFFFFF" opacity="0.85" />
        <polygon points="-15,11 0,29 15,11 0,17" fill="#FFFFFF" opacity="0.7" />
      </g>

      {/* USDT */}
      <g transform="translate(92 402) rotate(-8)" filter="url(#hx-shadow)">
        <circle r="46" fill="url(#hx-usdt)" />
        <circle r="37" fill="none" stroke="#FFFFFF" strokeOpacity="0.45" strokeWidth="3" />
        <text y="15" textAnchor="middle" fontSize="46" fontWeight="800" fill="#FFFFFF">
          T
        </text>
        <ellipse cx="0" cy="-9" rx="22" ry="6" fill="none" stroke="#FFFFFF" strokeWidth="3" opacity="0.9" />
      </g>

      <text x="508" y="510" textAnchor="end" fontSize="10" fill="#101A3A" opacity="0.55">
        Illustrative example
      </text>
    </svg>
  );
}