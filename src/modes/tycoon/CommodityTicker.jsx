// CommodityTicker — always-on horizontal scrolling tape of simulated live
// commodity prices. Feels like the bottom-of-screen feed on a financial terminal.
// Prices oscillate via deterministic time-based noise so they always look alive.

import React, { useEffect, useState, useRef } from 'react'

// 10 commodities — symbol, base price, drift parameters. All fictional series.
const COMMODITIES = [
  { sym: 'WTI',   label: 'Crude WTI',   base:  78.40, vol: 0.45, emoji: '🛢️' },
  { sym: 'BRENT', label: 'Brent',       base:  82.10, vol: 0.42, emoji: '🛢️' },
  { sym: 'NG',    label: 'Nat Gas',     base:   2.85, vol: 0.05, emoji: '🔥' },
  { sym: 'XAU',   label: 'Gold',        base: 2380.0, vol: 4.20, emoji: '🥇' },
  { sym: 'XAG',   label: 'Silver',      base:  28.40, vol: 0.18, emoji: '🥈' },
  { sym: 'HG',    label: 'Copper',      base:   4.42, vol: 0.04, emoji: '🟫' },
  { sym: 'WHT',   label: 'Wheat',       base: 612.50, vol: 4.10, emoji: '🌾' },
  { sym: 'CORN',  label: 'Corn',        base: 478.20, vol: 3.20, emoji: '🌽' },
  { sym: 'PT',    label: 'Platinum',    base:  945.5, vol: 2.50, emoji: '⚪' },
  { sym: 'CO',    label: 'Coffee',      base: 218.40, vol: 1.80, emoji: '☕' },
]

// Deterministic price at time t (seconds) — uses layered sin/cos for that
// shimmery "always moving" feeling. Anchored to base so prices stay realistic.
function priceAt(c, t, seed) {
  const a = Math.sin(t * 0.31 + seed) * 0.6
  const b = Math.sin(t * 0.07 + seed * 1.3) * 1.0
  const c1 = Math.cos(t * 0.013 + seed * 2.7) * 1.4   // slow drift
  const noise = a + b + c1
  return c.base + noise * c.vol
}

export default function CommodityTicker() {
  const [t, setT] = useState(() => Date.now() / 1000)
  const startRef = useRef(Date.now() / 1000)

  useEffect(() => {
    const id = setInterval(() => setT(Date.now() / 1000), 200)
    return () => clearInterval(id)
  }, [])

  const prevPrices = COMMODITIES.map((c, i) => priceAt(c, t - 5, i * 7.13))
  const livePrices = COMMODITIES.map((c, i) => priceAt(c, t,     i * 7.13))

  // Render the list twice so the scroll loops seamlessly
  const items = [...COMMODITIES, ...COMMODITIES]

  return (
    <div className="bg-[#06080F] border-y border-[#1a1f2e] overflow-hidden relative" style={{ height: 36 }}>
      <div
        className="flex items-center gap-6 px-3 absolute top-0 bottom-0 whitespace-nowrap"
        style={{
          animation: 'comodex-ticker-scroll 65s linear infinite',
          animationPlayState: 'running',
        }}
      >
        {items.map((c, i) => {
          const idx = i % COMMODITIES.length
          const live = livePrices[idx]
          const prev = prevPrices[idx]
          const chg = ((live - prev) / prev) * 100
          const positive = chg >= 0
          return (
            <div key={i} className="flex items-center gap-2 text-[11px] font-mono">
              <span className="text-base leading-none">{c.emoji}</span>
              <span className="text-[#A0AEC0] tracking-widest">{c.sym}</span>
              <span className="text-[#F7FAFC] tabular-nums">
                {live.toFixed(c.base < 10 ? 3 : c.base < 100 ? 2 : 1)}
              </span>
              <span
                className="tabular-nums font-semibold"
                style={{ color: positive ? '#48BB78' : '#FC8181' }}
              >
                {positive ? '▲' : '▼'} {Math.abs(chg).toFixed(2)}%
              </span>
            </div>
          )
        })}
      </div>

      {/* Edge fades so the loop seam doesn't look harsh */}
      <div
        className="absolute left-0 top-0 bottom-0 w-12 pointer-events-none"
        style={{ background: 'linear-gradient(to right, #06080F, transparent)' }}
      />
      <div
        className="absolute right-0 top-0 bottom-0 w-12 pointer-events-none"
        style={{ background: 'linear-gradient(to left, #06080F, transparent)' }}
      />

      <style>{`
        @keyframes comodex-ticker-scroll {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  )
}
