// RefKit.jsx — shared primitives for the Commodex reference redesign
// (design/references/*.png). Typography, buttons, panels, nav and mode
// cards used by Home and the 16 screens that follow. Geometry and palette
// are measured directly from design/references/00_Home.png (1448×1086):
// pixel-scanned glyph runs, borders and colour samples — not eyeballed.
// Photographic art is supplied as real image assets — never recreated as
// CSS/SVG illustration.

import React from 'react'
import { motion } from 'framer-motion'
import { sfx } from '../../utils/sound.js'
import { motion as mo } from '../../styles/tokens.js'

// ─── Reference palette (sampled from 00_Home.png) ───────────────────────────
export const ref = {
  bg:      '#050B13',                    // page ground
  card:    '#071017',                    // raised card ground
  border:  'rgba(255,255,255,0.13)',     // card hairline
  rule:    '#181D22',                    // footer divider
  gold:    '#EEB765',                    // accent gold (labels, links, rules)
  goldDim: 'rgba(222,168,90,0.32)',      // monogram ring
  ink:     '#FCFBFA',                    // headline white
  body:    '#D3D2D2',                    // primary copy
  faint:   '#85858A',                    // footer / tertiary copy
  icon:    '#AEB4BC',                    // header icon strokes
  serif:   "'Playfair Display', Georgia, serif",
  sans:    "'Inter', system-ui, sans-serif",
}

// ─── Icons — stroke-currentColor, round caps ────────────────────────────────
export function RefIcon({ name, size = 18, stroke = 1.6 }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round' }
  switch (name) {
    case 'bell':  return <svg {...p}><path d="M6 10a6 6 0 0 1 12 0c0 4.5 1.5 6 1.5 6h-15S6 14.5 6 10Z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
    case 'gear':  return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.3-2-3.4-2.3.7a7.6 7.6 0 0 0-1.7-1l-.4-2.4h-4l-.4 2.4a7.6 7.6 0 0 0-1.7 1l-2.3-.7-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.3 2 3.4 2.3-.7a7.6 7.6 0 0 0 1.7 1l.4 2.4h4l.4-2.4a7.6 7.6 0 0 0 1.7-1l2.3.7 2-3.4-2-1.3Z" /></svg>
    case 'arrow': return <svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    default: return null
  }
}

// Brand bars glyph — three gold pills, centre tallest. Reference geometry
// (measured at 8× zoom): equal 5px-wide fully-rounded bars, 3px gaps,
// centre 31 tall, sides 19 tall sitting 7px down (a hair low of centre).
export function BarsGlyph({ height = 31, color = ref.gold }) {
  const w = Math.round(21 * (height / 31))
  return (
    <svg width={w} height={height} viewBox="0 0 21 31" fill={color}>
      <rect x="0" y="7" width="5" height="19" rx="2.5" />
      <rect x="8" y="0" width="5" height="31" rx="2.5" />
      <rect x="16" y="7" width="5" height="19" rx="2.5" />
    </svg>
  )
}

// ─── Typography ─────────────────────────────────────────────────────────────
// Gold letterspaced caps label ("CONTINUE YOUR CAREER"). Sans per reference.
export function Eyebrow({ children, style = {} }) {
  return (
    <div style={{ fontFamily: ref.sans, fontSize: 16, letterSpacing: '0.045em', textTransform: 'uppercase', color: ref.gold, fontWeight: 600, lineHeight: 1, ...style }}>
      {children}
    </div>
  )
}

// ─── Controls ───────────────────────────────────────────────────────────────
// Gold underlined text link with trailing arrow ("Continue career →").
// Reference: the underline runs beneath BOTH the label and the arrow.
export function GoldLink({ children, onClick, size = 18, className = '', style = {} }) {
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      className={`group inline-flex items-center ${className}`}
      style={{ color: ref.gold, fontSize: size, fontFamily: ref.sans, gap: 23, borderBottom: `2px solid ${ref.gold}`, paddingBottom: 10, lineHeight: 1, ...style }}
    >
      <span>{children}</span>
      {/* Fixed-height wrapper so the larger arrow glyph can't inflate the
          button's line box — the underline offset stays text-driven. */}
      <span className="transition-transform group-hover:translate-x-1 flex items-center justify-center" style={{ height: size, overflow: 'visible' }}>
        <RefIcon name="arrow" size={Math.round(size * 1.44)} stroke={1.7} />
      </span>
    </button>
  )
}

// Bare ghost icon button (bell, gear) — no ring in the reference.
// `dot` adds the gold notification dot at the icon's top-right.
export function IconButton({ icon, onClick, title, dot = false, size = 26 }) {
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      title={title}
      className="relative flex items-center justify-center transition-colors"
      style={{ width: size + 2, height: size + 2, color: ref.icon, background: 'transparent' }}
      onMouseEnter={e => { e.currentTarget.style.color = ref.ink }}
      onMouseLeave={e => { e.currentTarget.style.color = ref.icon }}
    >
      <RefIcon name={icon} size={size} stroke={1.6} />
      {dot && <span className="absolute rounded-full" style={{ top: -1, right: 0, width: 9, height: 9, background: ref.gold }} />}
    </button>
  )
}

// ─── Brand ──────────────────────────────────────────────────────────────────
// Centered bars glyph over the letterspaced serif wordmark.
// Reference: glyph 21×31 in the deep glyph gold (#DCA358, sampled from the
// bars themselves); wordmark cap-height 16 (23px Playfair 600, +0.08em),
// 8px from glyph bottom to the wordmark's line box.
export function BrandMark({ compact = false }) {
  const s = compact ? 0.6 : 1
  return (
    <div className="flex flex-col items-center" style={{ gap: Math.round(8 * s) }}>
      <BarsGlyph height={Math.round(31 * s)} color="#DCA358" />
      <div style={{ fontFamily: ref.serif, color: '#FFFFFF', fontSize: 23 * s, fontWeight: 600, letterSpacing: '0.08em', paddingLeft: '0.08em', lineHeight: 1 }}>
        COMMODEX
      </div>
    </div>
  )
}

// ─── Mode card ──────────────────────────────────────────────────────────────
// Photographic card per the reference: raised panel, serif uppercase title,
// gold rule, two-line tagline, full-bleed photo, gold CTA pinned at bottom.
// Measured: 444 tall, radius 10, hairline border; title cap-top 48 from the
// card top at 40 left padding; 38×3 gold rule; 16.5/28 tagline; CTA
// underline 27 above the bottom edge.
// `photo` must be a real supplied asset path; when it is missing the art
// area stays as the panel ground — no substitute illustration is drawn.
// `scrim` — set false when the art already carries the reference's baked-in
// gradient (e.g. the 1:1 card extracts) so it isn't darkened twice.
// `padLeft` — the reference's three cards drift 40/38/36px; pass each card's
// measured inset so the copy registers over the baked art exactly.
export function ModeCard({ title, lines, cta, photo, photoStyle = {}, delay = 0, onClick, scrim = true, padLeft = 40 }) {
  const [photoOk, setPhotoOk] = React.useState(true)
  const showPhoto = photo && photoOk
  return (
    <motion.button
      {...mo.fadeUp}
      transition={{ ...mo.fadeUp.transition, delay }}
      onClick={() => { sfx.click(); onClick && onClick() }}
      className="group relative text-left overflow-hidden"
      style={{ height: 444, borderRadius: 10, background: ref.card, border: `1px solid ${ref.border}` }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,0.45)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = ref.border)}
    >
      {showPhoto && (
        <img src={photo} alt="" onError={() => setPhotoOk(false)}
          className="absolute inset-0 w-full h-full" style={{ objectFit: 'cover', ...photoStyle }} />
      )}
      {/* Scrim keeps the overlaid copy legible on photographic ground */}
      {showPhoto && scrim && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(5,11,19,0.82) 0%, rgba(5,11,19,0.46) 30%, rgba(5,11,19,0.10) 58%, rgba(5,11,19,0.38) 100%)' }} />
      )}

      <div className="relative flex flex-col h-full" style={{ padding: `41px 40px 26px ${padLeft}px` }}>
        <div style={{ fontFamily: ref.serif, color: '#FFFFFF', fontSize: 31, fontWeight: 600, letterSpacing: '0.045em', textTransform: 'uppercase', lineHeight: 1, marginLeft: -2.4 }}>
          {title}
        </div>
        <div style={{ width: 38, height: 3, background: ref.gold, marginTop: 16 }} />
        <div style={{ color: ref.body, fontSize: 16.5, lineHeight: '28px', marginTop: 11, marginLeft: -0.8 }}>
          {lines.map((l, i) => <div key={i}>{l}</div>)}
        </div>
        <div className="flex-1" />
        <GoldLink onClick={onClick} size={18} className="self-start">{cta}</GoldLink>
      </div>
    </motion.button>
  )
}
