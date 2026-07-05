import React from 'react'

// TraderMonogram — the canonical player identity mark. Initials in Playfair
// serif on a deterministic muted ground derived from the name, in the style
// of Notion/Linear/Slack identity chips. Replaces illustrated avatars on all
// identity surfaces (menus, profiles, leaderboards, rituals).
//
// Same name → same colours, on every surface, every session.

const GROUNDS = [
  { bg: '#233047', fg: '#C9D6EA' },  // slate blue
  { bg: '#2E2A3F', fg: '#D3C9E8' },  // aubergine
  { bg: '#1F3A34', fg: '#BFE0D4' },  // deep teal
  { bg: '#3A2E24', fg: '#E4CFB4' },  // umber
  { bg: '#3B2430', fg: '#E6C4D2' },  // mulberry
  { bg: '#2A3A24', fg: '#CBE0BE' },  // moss
  { bg: '#14324A', fg: '#B8D8F0' },  // marine
  { bg: '#3D3320', fg: '#E8DCAE' },  // brass
]

function hashName(name) {
  let h = 0
  for (let i = 0; i < name.length; i++) {
    h = ((h << 5) - h + name.charCodeAt(i)) | 0
  }
  return Math.abs(h)
}

export function initialsOf(name) {
  const parts = String(name || '').trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return '·'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export default function TraderMonogram({
  name = '',
  size = 48,
  className = '',
  ring = false,        // gold ring for the signed-in player's own chip
  square = false,      // rounded-square variant for card layouts
}) {
  const ground = GROUNDS[hashName(String(name || '·')) % GROUNDS.length]
  const fontSize = Math.round(size * 0.38)
  return (
    <div
      className={className}
      role="img"
      aria-label={name ? `${name} monogram` : 'Player monogram'}
      style={{
        width: size,
        height: size,
        borderRadius: square ? Math.round(size * 0.22) : '50%',
        background: `linear-gradient(135deg, ${ground.bg}, ${shade(ground.bg, -6)})`,
        color: ground.fg,
        border: ring ? '1.5px solid rgba(200, 168, 75, 0.55)' : `1px solid ${shade(ground.bg, 10)}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: "'Playfair Display', Georgia, serif",
        fontSize,
        fontWeight: 500,
        letterSpacing: '0.02em',
        userSelect: 'none',
        flexShrink: 0,
      }}
    >
      {initialsOf(name)}
    </div>
  )
}

function shade(hex, amt) {
  const h = hex.replace('#', '')
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  const f = (c) => Math.max(0, Math.min(255, Math.round(c + (amt / 100) * 255)))
  return '#' + [f(r), f(g), f(b)].map(c => c.toString(16).padStart(2, '0')).join('')
}
