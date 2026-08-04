// RefKit.jsx — shared primitives for the Commodex reference redesign
// (design/references/*.png). Typography, buttons, panels, nav and mode
// cards used by Home and the 16 screens that follow. All styling flows
// from src/styles/tokens.js; photographic art is supplied as real image
// assets — never recreated as CSS/SVG illustration.

import React from 'react'
import { motion } from 'framer-motion'
import { sfx } from '../../utils/sound.js'
import {
  gold, surface, text as ink, type as type_, motion as mo,
} from '../../styles/tokens.js'

// ─── Icons — stroke-currentColor, 1.6 weight, round caps ────────────────────
export function RefIcon({ name, size = 18, stroke = 1.6 }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round' }
  switch (name) {
    case 'bars':  return <svg {...p}><path d="M6 16V9M12 19V5M18 16V11" /></svg>
    case 'bell':  return <svg {...p}><path d="M6 10a6 6 0 0 1 12 0c0 4.5 1.5 6 1.5 6h-15S6 14.5 6 10Z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
    case 'gear':  return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.3-2-3.4-2.3.7a7.6 7.6 0 0 0-1.7-1l-.4-2.4h-4l-.4 2.4a7.6 7.6 0 0 0-1.7 1l-2.3-.7-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.3 2 3.4 2.3-.7a7.6 7.6 0 0 0 1.7 1l.4 2.4h4l.4-2.4a7.6 7.6 0 0 0 1.7-1l2.3.7 2-3.4-2-1.3Z" /></svg>
    case 'arrow': return <svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    default: return null
  }
}

// ─── Typography ─────────────────────────────────────────────────────────────
// Gold letterspaced small-caps label ("CONTINUE YOUR CAREER").
export function Eyebrow({ children, style = {} }) {
  return (
    <div style={{ fontFamily: type_.mono, fontSize: 12, letterSpacing: '0.18em', textTransform: 'uppercase', color: gold.base, fontWeight: 500, ...style }}>
      {children}
    </div>
  )
}

// ─── Controls ───────────────────────────────────────────────────────────────
// Gold underlined text link with trailing arrow ("Continue career →").
export function GoldLink({ children, onClick, size = 15, className = '' }) {
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      className={`group inline-flex items-center gap-2.5 ${className}`}
      style={{ color: gold.base, fontSize: size }}
    >
      <span style={{ borderBottom: `1px solid ${gold.base}`, paddingBottom: 4 }}>{children}</span>
      <span className="transition-transform group-hover:translate-x-1"><RefIcon name="arrow" size={size + 2} /></span>
    </button>
  )
}

// Circular ghost icon button (bell, gear). `dot` adds the gold notification dot.
export function IconButton({ icon, onClick, title, dot = false, size = 40 }) {
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      title={title}
      className="relative rounded-full flex items-center justify-center transition-colors"
      style={{ width: size, height: size, color: ink.muted, background: 'transparent', border: `1px solid ${surface.borderHi}` }}
      onMouseEnter={e => { e.currentTarget.style.color = ink.hi; e.currentTarget.style.borderColor = gold.edge }}
      onMouseLeave={e => { e.currentTarget.style.color = ink.muted; e.currentTarget.style.borderColor = surface.borderHi }}
    >
      <RefIcon name={icon} size={Math.round(size * 0.45)} />
      {dot && <span className="absolute rounded-full" style={{ top: 7, right: 8, width: 6, height: 6, background: gold.base }} />}
    </button>
  )
}

// ─── Brand ──────────────────────────────────────────────────────────────────
// Centered bars glyph over the letterspaced wordmark.
export function BrandMark({ compact = false }) {
  return (
    <div className="flex flex-col items-center" style={{ gap: compact ? 4 : 7 }}>
      <span style={{ color: gold.base }}><RefIcon name="bars" size={compact ? 18 : 28} stroke={2.2} /></span>
      <div style={{ fontFamily: type_.serif, color: ink.hi, fontSize: compact ? 13 : 16.5, fontWeight: 600, letterSpacing: '0.34em', paddingLeft: '0.32em' }}>
        COMMODEX
      </div>
    </div>
  )
}

// ─── Mode card ──────────────────────────────────────────────────────────────
// Photographic card per the reference: raised panel, serif uppercase title,
// gold rule, two-line tagline, full-bleed photo, gold CTA pinned at bottom.
// `photo` must be a real supplied asset path; when it is missing the art
// area stays as the panel ground — no substitute illustration is drawn.
export function ModeCard({ title, lines, cta, photo, photoStyle = {}, delay = 0, onClick }) {
  const [photoOk, setPhotoOk] = React.useState(true)
  const showPhoto = photo && photoOk
  return (
    <motion.button
      {...mo.fadeUp}
      transition={{ ...mo.fadeUp.transition, delay }}
      onClick={() => { sfx.click(); onClick && onClick() }}
      className="group relative text-left overflow-hidden"
      style={{ minHeight: 455, borderRadius: 14, background: surface.raised, border: `1px solid ${surface.borderHi}` }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
    >
      {showPhoto && (
        <img src={photo} alt="" onError={() => setPhotoOk(false)}
          className="absolute inset-0 w-full h-full" style={{ objectFit: 'cover', ...photoStyle }} />
      )}
      {/* Scrim keeps the overlaid copy legible on photographic ground */}
      {showPhoto && (
        <div className="absolute inset-0" style={{ background: 'linear-gradient(160deg, rgba(8,11,20,0.82) 0%, rgba(8,11,20,0.46) 30%, rgba(8,11,20,0.10) 58%, rgba(8,11,20,0.38) 100%)' }} />
      )}

      <div className="relative flex flex-col h-full" style={{ minHeight: 455, padding: '34px 36px 30px' }}>
        <div style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 32, fontWeight: 600, letterSpacing: '0.045em', textTransform: 'uppercase' }}>
          {title}
        </div>
        <div style={{ width: 36, height: 2, background: gold.base, marginTop: 14 }} />
        <div style={{ color: ink.body, fontSize: 15.5, lineHeight: 1.55, marginTop: 18 }}>
          {lines.map((l, i) => <div key={i}>{l}</div>)}
        </div>
        <div className="flex-1" />
        <GoldLink onClick={onClick} size={15}>{cta}</GoldLink>
      </div>
    </motion.button>
  )
}
