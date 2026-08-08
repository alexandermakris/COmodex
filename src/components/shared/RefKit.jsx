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
    case 'chat': return <svg {...p}><path d="M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v8a2.5 2.5 0 0 1-2.5 2.5H12l-4.5 3.5V17H6.5A2.5 2.5 0 0 1 4 14.5z" /><path d="M8.5 9h7M8.5 12h4.5" /></svg>
    case 'target': return <svg {...p}><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" fill="currentColor" stroke="none" /></svg>
    case 'check-circle': return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="m8.5 12 2.4 2.4 4.6-4.8" /></svg>
    case 'droplet': return <svg {...p}><path d="M12 3.5c3.5 4.2 6 7.4 6 10.3a6 6 0 1 1-12 0c0-2.9 2.5-6.1 6-10.3z" /></svg>
    case 'flame': return <svg {...p}><path d="M12 3.5c1 2.8 3.2 4.4 4.6 6.4a7 7 0 1 1-11-.6c.6 1.3 1.4 2 2.4 2.4-.4-2.7.9-6 4-8.2z" /></svg>
    case 'ingot': return <svg {...p}><path d="M7 6.5h10l3 5H4z" /><path d="M6 13.5h12l2.5 5H3.5z" /></svg>
    case 'leaf': return <svg {...p}><path d="M5 19c0-8 5-13 14-14-.5 9-5 13.5-12 13.5" /><path d="M5 19c2-4.5 5.5-8 10-10.5" /></svg>
    case 'doc':   return <svg {...p}><path d="M7 3h7l4 4v14H7z" /><path d="M10 10h5M10 13.5h5M10 17h3" /></svg>
    case 'trend': return <svg {...p}><path d="M4 17l5-5 3 3 7-7" /><path d="M14 8h5v5" /></svg>
    case 'people': return <svg {...p}><circle cx="9" cy="9" r="3" /><path d="M4 19c0-2.8 2.2-5 5-5s5 2.2 5 5" /><path d="M15.5 6.5a3 3 0 0 1 0 5" /><path d="M17 14.5c1.8.7 3 2.4 3 4.5" /></svg>
    case 'globe': return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.3 3.8 5.2 3.8 8.5s-1.3 6.2-3.8 8.5c-2.5-2.3-3.8-5.2-3.8-8.5s1.3-6.2 3.8-8.5z" /></svg>
    case 'pie':   return <svg {...p}><path d="M12 3.5a8.5 8.5 0 1 0 8.5 8.5H12z" /><path d="M15 3.9a8.5 8.5 0 0 1 5.1 5.1H15z" /></svg>
    case 'home':  return <svg {...p}><path d="M4.5 10.5 12 4l7.5 6.5V20h-15z" /><path d="M10 20v-5h4v5" /></svg>
    case 'chevron-down': return <svg {...p}><path d="M6 9.5l6 6 6-6" /></svg>
    case 'wallet': return <svg {...p}><rect x="3.5" y="6" width="17" height="13" rx="2" /><path d="M16 6V5a1.5 1.5 0 0 0-1.5-1.5h-9A1.5 1.5 0 0 0 4 5v3" /><circle cx="16.5" cy="12.5" r="1" fill="currentColor" stroke="none" /></svg>
    case 'shield': return <svg {...p}><path d="M12 3.5 19 6v6c0 4.4-3 7.5-7 8.5-4-1-7-4.1-7-8.5V6z" /><path d="m9.5 12 2 2 3.5-3.5" /></svg>
    case 'bell':  return <svg {...p}><path d="M6 10a6 6 0 0 1 12 0c0 4.5 1.5 6 1.5 6h-15S6 14.5 6 10Z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
    case 'gear':  return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.3-2-3.4-2.3.7a7.6 7.6 0 0 0-1.7-1l-.4-2.4h-4l-.4 2.4a7.6 7.6 0 0 0-1.7 1l-2.3-.7-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.3 2 3.4 2.3-.7a7.6 7.6 0 0 0 1.7 1l.4 2.4h4l.4-2.4a7.6 7.6 0 0 0 1.7-1l2.3.7 2-3.4-2-1.3Z" /></svg>
    case 'arrow': return <svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    case 'close': return <svg {...p}><path d="M6 6l12 12M18 6L6 18" /></svg>
    case 'star': return <svg {...p}><path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8-5.2-2.8-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" /></svg>
    case 'calendar': return <svg {...p}><rect x="4" y="5.5" width="16" height="15" rx="2" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></svg>
    case 'briefcase': return <svg {...p}><rect x="3.5" y="7.5" width="17" height="12" rx="2" /><path d="M9 7.5V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v1.5M3.5 12.5h17" /></svg>
    case 'medal': return <svg {...p}><circle cx="12" cy="14.5" r="5" /><path d="m8.5 10.5-3-7h4L12 8l2.5-4.5h4l-3 7" /></svg>
    case 'trophy': return <svg {...p}><path d="M8 4h8v6a4 4 0 0 1-8 0z" /><path d="M8 5.5H4.5V8A3.5 3.5 0 0 0 8 11.5M16 5.5h3.5V8A3.5 3.5 0 0 1 16 11.5" /><path d="M12 14v3.5M8.5 20.5h7M10 17.5h4" /></svg>
    case 'book': return <svg {...p}><path d="M12 6.5C10.5 5 8.5 4.5 5 4.5v14c3.5 0 5.5.5 7 2 1.5-1.5 3.5-2 7-2v-14c-3.5 0-5.5.5-7 2z" /><path d="M12 6.5v14" /></svg>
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
// `as="span"` renders a non-interactive twin for use inside clickable
// containers (e.g. ModeCard's button) — buttons must not nest buttons.
export function GoldLink({ children, onClick, size = 18, className = '', style = {}, as: Tag = 'button' }) {
  return (
    <Tag
      onClick={Tag === 'button' ? () => { sfx.click(); onClick && onClick() } : undefined}
      className={`group inline-flex items-center ${className}`}
      style={{ color: ref.gold, fontSize: size, fontFamily: ref.sans, gap: 23, borderBottom: `2px solid ${ref.gold}`, paddingBottom: 10, lineHeight: 1, ...style }}
    >
      <span>{children}</span>
      {/* Fixed-height wrapper so the larger arrow glyph can't inflate the
          button's line box — the underline offset stays text-driven. */}
      <span className="transition-transform group-hover:translate-x-1 flex items-center justify-center" style={{ height: size, overflow: 'visible' }}>
        <RefIcon name="arrow" size={Math.round(size * 1.44)} stroke={1.7} />
      </span>
    </Tag>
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

// ─── Reference-screen primitives ────────────────────────────────────────────
// Shared by the career screens built from design/references/02+ — gold
// tracked labels, icon rings, panel cards, arrow links and the standard
// centred footer. Geometry defaults follow the measured reference values.

export function RefLabel({ top, left, right, color = ref.gold, size = 13, children, style = {} }) {
  return (
    <div className="absolute" style={{ top, left, right, fontFamily: ref.sans, fontSize: size, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color, lineHeight: 1, whiteSpace: 'nowrap', ...style }}>
      {children}
    </div>
  )
}

export function RefRing({ left, top, size = 40, icon, iconSize = 17, stroke = 1.5 }) {
  return (
    <span className="absolute rounded-full flex items-center justify-center"
      style={{ left, top, width: size, height: size, border: '1.5px solid #E8AF62', color: ref.gold }}>
      <RefIcon name={icon} size={iconSize} stroke={stroke} />
    </span>
  )
}

export function RefCard({ left, top, width, height, right, className = '', style = {} }) {
  return <div className={`absolute ${className}`} style={{ left, top, width, height, right, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)', ...style }} />
}

export function RefLinkRow({ left, top, right, onClick, size = 15, children }) {
  return (
    <button onClick={() => { sfx.click(); onClick && onClick() }}
      className="absolute group inline-flex items-center"
      style={{ left, right, top, color: ref.gold, fontSize: size, fontFamily: ref.sans, gap: 10, lineHeight: 1 }}>
      <span style={{ whiteSpace: 'nowrap' }}>{children}</span>
      <span className="transition-transform group-hover:translate-x-1 flex items-center" style={{ height: size, overflow: 'visible' }}>
        <RefIcon name="arrow" size={Math.round(size * 1.45)} stroke={1.7} />
      </span>
    </button>
  )
}

// Serif CTA in a bordered box ("Continue day →").
export function RefButton({ left, top, width, height = 49, onClick, primary = true, children, style = {} }) {
  return (
    <button onClick={() => { sfx.click(); onClick && onClick() }}
      className="absolute flex items-center justify-center transition-colors"
      style={{ left, top, width, height, borderRadius: 9, border: `1px solid ${primary ? 'rgba(238,183,101,0.75)' : 'rgba(255,255,255,0.16)'}`, gap: 14, ...style }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,1)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = primary ? 'rgba(238,183,101,0.75)' : 'rgba(255,255,255,0.16)')}>
      <span style={{ fontFamily: ref.serif, fontSize: 19, fontWeight: 500, color: primary ? ref.gold : '#E6E4E2', lineHeight: 1, whiteSpace: 'nowrap' }}>{children}</span>
      <span className="flex items-center" style={{ color: ref.gold, height: 19, overflow: 'visible' }}>
        <RefIcon name="arrow" size={24} stroke={1.7} />
      </span>
    </button>
  )
}

// Centred glyph footer, with optional side texts (three-part variant).
export function RefFooter({ top, sides = false }) {
  return (
    <>
      {sides && <div className="absolute" style={{ left: 69, top: top + 6, fontSize: 14.5, color: ref.faint, lineHeight: 1 }}>All markets. Real data. Real decisions.</div>}
      <div className="absolute flex items-center" style={{ left: 0, right: 0, top, justifyContent: 'center', gap: 20 }}>
        <span className="flex items-center justify-center" style={{ height: 16, overflow: 'visible' }}><BarsGlyph height={20} /></span>
        {!sides && <span style={{ fontSize: 15.5, color: ref.faint, lineHeight: 1 }}>All markets. Real data. Real decisions.</span>}
      </div>
      {sides && <div className="absolute text-right" style={{ right: 69, top: top + 6, fontSize: 14.5, color: ref.faint, lineHeight: 1 }}>Built for traders.</div>}
    </>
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
        <GoldLink as="span" size={18} className="self-start">{cta}</GoldLink>
      </div>
    </motion.button>
  )
}
