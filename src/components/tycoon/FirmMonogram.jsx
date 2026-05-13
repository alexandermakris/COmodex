// FirmMonogram — small SVG mark built from the firm's founder initials.
// Used on the hero card, founder card, and anywhere the firm "brand" needs
// to show up. Pure procedural — no external image assets.
//
// Style: gold initials in a serif face, framed by a stylised hexagon with
// a thin underline accent and a top notch, evoking a vintage trading-house
// crest. Original geometric design.

import React, { useMemo } from 'react'

export default function FirmMonogram({ name = 'Morgan Commodities', founderName = '', size = 56 }) {
  // Derive two-letter initials. Prefer founder's name (first+last), else
  // fall back to firm name's first two distinct words.
  const initials = useMemo(() => {
    const source = (founderName || name || 'CX').trim()
    const parts = source.split(/\s+/).filter(Boolean)
    if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    if (parts[0]?.length >= 2) return parts[0].slice(0, 2).toUpperCase()
    return (source.slice(0, 2) || 'CX').toUpperCase()
  }, [founderName, name])

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      style={{ filter: 'drop-shadow(0 0 6px rgba(200,168,75,0.35))' }}
    >
      <defs>
        <linearGradient id="monogram-fill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor="#E8C56B" />
          <stop offset="100%" stopColor="#A4842D" />
        </linearGradient>
      </defs>

      {/* Hex container */}
      <polygon
        points="32,3  56,17 56,47 32,61 8,47 8,17"
        fill="#0A0E1A"
        stroke="url(#monogram-fill)"
        strokeWidth="1.5"
      />
      {/* Inner hex outline (thinner) */}
      <polygon
        points="32,7  53,19 53,45 32,57 11,45 11,19"
        fill="none"
        stroke="url(#monogram-fill)"
        strokeWidth="0.5"
        opacity="0.6"
      />
      {/* Top notch ornament */}
      <line x1="28" y1="3"  x2="36" y2="3"  stroke="url(#monogram-fill)" strokeWidth="1.5" />
      {/* Bottom dash ornament */}
      <line x1="26" y1="58" x2="38" y2="58" stroke="url(#monogram-fill)" strokeWidth="1" opacity="0.7" />
      {/* Underline accent */}
      <line x1="20" y1="44" x2="44" y2="44" stroke="url(#monogram-fill)" strokeWidth="0.7" opacity="0.55" />

      {/* Initials */}
      <text
        x="32"
        y="42"
        textAnchor="middle"
        fontFamily="'Playfair Display', Georgia, serif"
        fontSize="22"
        fontWeight="700"
        fill="url(#monogram-fill)"
        letterSpacing="0.02em"
      >
        {initials}
      </text>
    </svg>
  )
}
