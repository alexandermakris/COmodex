// NetRateGauge — circular SVG gauge showing current net £/s as a needle on
// a logarithmic dial. Radial gradient, gold needle, glow effect.
// Pure inline SVG so it scales crisply at any size.

import React from 'react'

// Maps a net-rate value (£/sec) to a 0..1 position on the dial using a
// log-ish curve so early game (£10/s) and late game (£1000/s) both read.
function netToPosition(netPerSec) {
  if (netPerSec <= 0) return 0
  // Hit 0.5 at £100/s, 1.0 at £10,000/s
  const v = Math.log10(Math.max(1, netPerSec)) / 4
  return Math.max(0, Math.min(1, v))
}

export default function NetRateGauge({ netPerSec = 0, size = 72 }) {
  const pos = netToPosition(netPerSec)
  // Arc spans -120° to +120° (240° total)
  const startAngle = -120
  const endAngle = 120
  const angle = startAngle + pos * (endAngle - startAngle)
  const angleRad = (angle * Math.PI) / 180

  // Needle pivot at centre (50, 50)
  const r = 32
  const tipX = 50 + Math.sin(angleRad) * r
  const tipY = 50 - Math.cos(angleRad) * r

  // Determine colour by zone
  const colour = pos < 0.2 ? '#FC8181'
              : pos < 0.5 ? '#A0AEC0'
              : pos < 0.75 ? '#48BB78'
              :              '#C8A84B'

  // Background arc points
  const arcStart = polar(50, 50, 38, startAngle)
  const arcEnd   = polar(50, 50, 38, endAngle)
  const largeArc = (endAngle - startAngle) > 180 ? 1 : 0

  // Filled arc up to current position
  const arcFillEnd = polar(50, 50, 38, angle)

  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      <defs>
        <radialGradient id="gauge-glow" cx="50%" cy="50%">
          <stop offset="0%"   stopColor="rgba(200,168,75,0.15)" />
          <stop offset="100%" stopColor="rgba(200,168,75,0)" />
        </radialGradient>
        <filter id="gauge-needle-glow">
          <feGaussianBlur stdDeviation="1.5" />
        </filter>
      </defs>

      {/* Background plate */}
      <circle cx="50" cy="50" r="44" fill="#0A0E1A" stroke="#1a1f2e" strokeWidth="0.8" />
      <circle cx="50" cy="50" r="42" fill="url(#gauge-glow)" />

      {/* Outer dial track */}
      <path
        d={`M ${arcStart.x} ${arcStart.y} A 38 38 0 ${largeArc} 1 ${arcEnd.x} ${arcEnd.y}`}
        fill="none"
        stroke="#1a1f2e"
        strokeWidth="3"
      />
      {/* Filled portion up to current */}
      <path
        d={`M ${arcStart.x} ${arcStart.y} A 38 38 0 ${(angle - startAngle) > 180 ? 1 : 0} 1 ${arcFillEnd.x} ${arcFillEnd.y}`}
        fill="none"
        stroke={colour}
        strokeWidth="3"
        strokeLinecap="round"
        opacity="0.85"
      />

      {/* Tick marks every ~30° */}
      {[-120, -90, -60, -30, 0, 30, 60, 90, 120].map((a, i) => {
        const inner = polar(50, 50, 32, a)
        const outer = polar(50, 50, 36, a)
        return (
          <line
            key={i}
            x1={inner.x} y1={inner.y}
            x2={outer.x} y2={outer.y}
            stroke="#2D3748"
            strokeWidth="1"
          />
        )
      })}

      {/* Needle */}
      <line
        x1="50" y1="50"
        x2={tipX} y2={tipY}
        stroke={colour}
        strokeWidth="2"
        strokeLinecap="round"
        filter="url(#gauge-needle-glow)"
      />
      <line
        x1="50" y1="50"
        x2={tipX} y2={tipY}
        stroke={colour}
        strokeWidth="1"
        strokeLinecap="round"
      />

      {/* Hub */}
      <circle cx="50" cy="50" r="3.5" fill="#0A0E1A" stroke={colour} strokeWidth="1" />
      <circle cx="50" cy="50" r="1.5" fill={colour} />

      {/* Label */}
      <text
        x="50" y="78"
        textAnchor="middle"
        fontSize="6"
        letterSpacing="1"
        fill="#8899AA"
        fontFamily="'JetBrains Mono', monospace"
      >
        £/s
      </text>
    </svg>
  )
}

function polar(cx, cy, r, deg) {
  const rad = (deg * Math.PI) / 180
  return { x: cx + Math.sin(rad) * r, y: cy - Math.cos(rad) * r }
}
