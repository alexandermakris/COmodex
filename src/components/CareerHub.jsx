// CareerHub.jsx — Career Mode's doorway, pixel-exact to
// design/references/01_Career_Hub_v3_day.webp (1672×941).
//
// ARCHITECTURE: the reference IS the screen. The background image is the
// reference itself (extracted from the design source at native resolution),
// with only the DYNAMIC regions inpainted out: the active career card, the
// avatar monogram, and the footer's city line. Everything static — the
// headline, the empty slots with their buttons, the wordmark, the
// photograph — stays baked, which is the only way the static 95% of the
// screen can be *identical* to the reference rather than a re-rendering of
// it. DOM elements are laid over the exact measured rectangles: the live
// career card (real save data), the avatar (real initials), the footer (real
// city), and invisible hit areas over every baked control.
//
// Geometry was measured off the reference PNGs by pixel scan — glyph-run
// bounding boxes, edge detection for card rectangles, mask-based colour
// sampling. All coordinates are raw reference pixels in the M table; the
// canvas scales as one unit to the viewport width (full bleed, like the
// reference), so the composition cannot drift.
//
// (A sunset-driven night register existed briefly; the design settled on the
// day artwork only, and the night art plus utils/daylight.js were retired.)

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { sfx } from '../utils/sound.js'
import { listSlots, deleteSlot } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'
import { deskLabelForFirm } from '../data/firms.js'
import useFillScale from './shared/useFillScale.js'

const REF_W = 1672
const REF_H = 941
const TRADING_DAYS_PER_YEAR = 252

const SERIF = "'Playfair Display', Georgia, serif"
const SANS = "'Inter', -apple-system, sans-serif"

// ─── Measured geometry (reference px, from the pixel scans) ─────────────────
// `card` holds the live card's internal layout: content insets, ink rows,
// font sizes and their empirically calibrated box-top offsets.
const M = {
  cardY: 435, cardH: 385,                          // slabs y 435..820
  c1: { x: 62, w: 424, spineW: 13 },               // gold backing 62..75
  slabs: [{ x: 488, w: 315 }, { x: 825, w: 316 }, { x: 1166, w: 444 }],
  slot4: { newCard: { y: 437, h: 208 }, loadCard: { y: 661, h: 157 } },
  card: {
    L: 49, R: 61,                                  // content 110..426 abs
    numTop: 466, numFs: 36, numOff: 7,
    glyphTop: 464, glyphRight: 59, glyphH: 31,
    nameTop: 530, nameFs: 30, nameOff: 6, nameRuleOff: 41,
    rowTops: [580, 604, 630, 655],                 // YEAR/ROLE/SPECIALTY/LOCATION
    ruleYtdY: 685,
    ytdTop: 707, ytdValTop: 704, ytdValFs: 23, ytdValOff: 9,
    btn: { top: 743, h: 48, l: 48, r: 58 },        // bar 109..429 abs
  },
  header: { burgerX: 47, burgerW: 30, homeX: 146, homeW: 22, yC: 46,
            bellX: 1513, bellW: 20, avatarC: [1609.5, 47.5], avatarR: 21.5 },
  footerY: 903, footerX: 43,
  labels: ['Year', 'Role', 'Specialty', 'Location'],
}

// ─── Palette (mask-sampled off the reference) ───────────────────────────────
const PAL = {
  bg: '/home/career-hub-day.jpg',
  page: '#141110',
  cardTexture: '/home/career-card-day.jpg',
  spine: 'linear-gradient(180deg, #906A44 0%, #785531 45%, #543B21 100%)',
  bodyGrad: 'linear-gradient(180deg, #111518 0%, #0C1011 55%, #080D0D 100%)',
  gold: '#C9B089',            // numeral core
  glyphGold: '#AC9274',
  arrowInk: '#EFE0CF',
  ringGold: '#CECCC8',        // the ring reads silver-grey in this design
  name: '#F2F3F3',
  nameRule: 'rgba(255,255,255,0.17)',
  label: '#7E7B77',
  value: '#D7D8D9',
  rule: 'rgba(255,255,255,0.14)',
  green: '#A5BD9F',
  red: '#D98A80',
  btnFill: 'linear-gradient(180deg, #5B4023 0%, #553C20 12%, #4D361E 40%, #452F1B 75%, #3E2D19 100%)',
  btnBorder: 'rgba(146,131,113,0.9)',
  btnInk: '#EFE0CF',
  btnHover: 'rgba(239,224,207,0.10)',
  headerInk: '#F0EEEA',
  footGold: '#7D6F58',
  footInk: '#979693',
  footDiv: 'rgba(255,255,255,0.28)',
  slabFill: 'linear-gradient(180deg, #C3B8AF 0%, #BFB4AB 55%, #BBB0A7 100%)',
  slabBorder: 'rgba(0,0,0,0.10)',
  slabInk: '#3A332D',
  slabSub: '#6E675F',
  slabGlyph: '#8F887E',
  slabRule: 'rgba(60,55,48,0.20)',
  slabBtnBorder: 'rgba(60,55,48,0.32)',
  // occupied cream card (slots 02+): the slab family's own inks, sampled off
  // the baked "03" numeral and slab lettering
  creamNum: '#BAA893',
  creamName: '#2E2620',
  creamNameRule: 'rgba(45,38,30,0.25)',
  creamValue: '#453D35',
  creamGreen: '#5E7A55',
  creamRed: '#A65B50',
}

// ─── Small pieces ───────────────────────────────────────────────────────────

// Invisible hit area over a baked control.
function Hit({ x, y, w, h, title, onClick }) {
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      title={title}
      aria-label={title}
      className="absolute"
      style={{ left: x, top: y, width: w, height: h, cursor: 'pointer', background: 'transparent' }}
    />
  )
}

function Arrow({ size = 20, color }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none"
      stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 12h15M13 6l6 6-6 6" />
    </svg>
  )
}

function Bars({ h, color }) {
  const w = h * 0.74
  const bars = [[0.00, 0.30, 0.70], [0.22, 0.10, 0.90], [0.44, 0.00, 1.00], [0.66, 0.10, 0.90], [0.88, 0.30, 0.70]]
  return (
    <svg width={w} height={h} viewBox="0 0 74 100" aria-hidden="true">
      {bars.map(([x, t, b], i) => (
        <rect key={i} x={x * 74} y={t * 100} width={9} height={(b - t) * 100} fill={color} />
      ))}
    </svg>
  )
}

// ─── The live career card ───────────────────────────────────────────────────
// Rendered over the measured card rect with real save data; internal
// coordinates come from G.card. Two tones: slot 01 wears the dark navy card
// with the gold spine; every other occupied slot joins the cream slab family
// (opaque slab fill, numeral top-right like the baked "03", serif button).
function ActiveCard({ G, x, w, spine, num, meta, P, tone = 'dark', onContinue, onDelete }) {
  const [hover, setHover] = useState(false)
  const [cardHover, setCardHover] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const cream = tone === 'cream'
  const C = G.card
  const bodyX = spine ? G.c1.spineW : 0
  const L = spine ? C.L : 33
  const R = C.R
  const y = (refY) => refY - G.cardY

  const inkName = cream ? P.creamName : P.name
  const inkNameRule = cream ? P.creamNameRule : P.nameRule
  const inkLabel = cream ? P.slabSub : P.label
  const inkValue = cream ? P.creamValue : P.value
  const inkRule = cream ? P.slabRule : P.rule
  const inkPnl = meta.pnl >= 0 ? (cream ? P.creamGreen : P.green) : (cream ? P.creamRed : P.red)

  return (
    <div className="absolute"
      onMouseEnter={() => setCardHover(true)}
      onMouseLeave={() => { setCardHover(false); setConfirm(false) }}
      style={{ left: x - 1, top: G.cardY - 1, width: w + 2, height: G.cardH + 2 }}>
      {spine ? (
        <img src={P.cardTexture} alt="" draggable="false"
          className="absolute select-none pointer-events-none"
          style={{ left: 0, top: 0, width: '100%', height: '100%' }} />
      ) : (
        <span className="absolute" style={{ left: 0, top: 0, right: 0, bottom: 0,
          background: cream ? P.slabFill : P.bodyGrad,
          border: cream ? `1px solid ${P.slabBorder}` : 'none' }} />
      )}

      {cream ? (
        <span className="absolute" style={{ right: 33, top: 24, fontFamily: SERIF, fontSize: 37, fontWeight: 400, color: P.creamNum, lineHeight: 1 }}>
          {String(num).padStart(2, '0')}
        </span>
      ) : (
        <>
          <span className="absolute" style={{ left: L, top: y(C.numTop) - C.numOff, fontFamily: SERIF, fontSize: C.numFs, fontWeight: 500, color: P.gold, lineHeight: 1 }}>
            {String(num).padStart(2, '0')}
          </span>
          <span className="absolute" style={{ right: C.glyphRight, top: y(C.glyphTop) }}>
            <Bars h={C.glyphH} color={P.glyphGold} />
          </span>
        </>
      )}

      <span className="absolute inline-block" style={{ left: L, top: y(C.nameTop) - C.nameOff, maxWidth: w - bodyX - L - R }}>
        <span className="block truncate" style={{ fontFamily: SERIF, fontSize: C.nameFs, fontWeight: 500, color: inkName, lineHeight: 1.1 }}>
          {meta.name}
        </span>
        <span className="absolute" style={{ left: 0, right: 0, top: C.nameRuleOff, height: 1.5, background: inkNameRule }} />
      </span>

      {meta.rows.map((r, i) => (
        <React.Fragment key={r[0]}>
          <span className="absolute" style={{ left: L, top: y(C.rowTops[i]), fontFamily: SANS, fontSize: 12.5, fontWeight: 500, letterSpacing: '0.11em', textTransform: 'uppercase', color: inkLabel, lineHeight: 1 }}>
            {r[0]}
          </span>
          <span className="absolute text-right truncate" style={{ right: R, top: y(C.rowTops[i]) - 1, maxWidth: w - bodyX - L - R - 70, fontFamily: SANS, fontSize: 13.5, color: inkValue, lineHeight: 1 }}>
            {r[1]}
          </span>
        </React.Fragment>
      ))}

      <span className="absolute" style={{ left: L, right: R, top: y(C.ruleYtdY), height: 1, background: inkRule }} />

      <span className="absolute" style={{ left: L, top: y(C.ytdTop), fontFamily: SANS, fontSize: 12.5, fontWeight: 500, letterSpacing: '0.11em', textTransform: 'uppercase', color: inkLabel, lineHeight: 1 }}>
        YTD Results
      </span>
      <span className="absolute text-right" style={{ right: R, top: y(C.ytdValTop) - C.ytdValOff, fontFamily: SERIF, fontSize: C.ytdValFs, fontWeight: 500, color: inkPnl, lineHeight: 1 }}>
        {meta.pnlLabel}
      </span>

      {cream ? (
        <button
          onClick={() => { sfx.click(); onContinue() }}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          className="absolute flex items-center justify-center"
          style={{ left: C.btn.l, right: C.btn.r, top: y(C.btn.top), height: C.btn.h,
            border: `1px solid ${P.slabBtnBorder}`, borderRadius: 2,
            background: hover ? 'rgba(127,110,80,0.08)' : 'transparent' }}>
          <span style={{ fontFamily: SERIF, fontSize: 18, fontWeight: 500, color: P.slabInk, lineHeight: 1 }}>
            {meta.cta}
          </span>
          <span className="absolute" style={{ right: 18, top: '50%', transform: 'translateY(-50%)' }}>
            <Arrow size={19} color={P.slabSub} />
          </span>
        </button>
      ) : (
        <button
          onClick={() => { sfx.click(); onContinue() }}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          className="absolute flex items-center justify-center transition-colors"
          style={{
            left: C.btn.l, right: C.btn.r, top: y(C.btn.top), height: C.btn.h,
            border: 'none', borderRadius: 6,
            background: spine ? 'transparent' : P.btnFill,
            boxShadow: spine ? 'none' : '0 2px 6px rgba(0,0,0,0.35)',
            ...(spine && hover ? { background: P.btnHover } : {}),
            ...(!spine && hover ? { filter: 'brightness(1.07)' } : {}),
          }}>
          <span style={{ fontFamily: SANS, fontSize: 13.5, fontWeight: 600, letterSpacing: '0.18em', textTransform: 'uppercase', color: P.btnInk, lineHeight: 1 }}>
            {meta.cta}
          </span>
          <span className="absolute" style={{ right: 18, top: '50%', transform: 'translateY(-50%)' }}>
            <Arrow size={20} color={P.arrowInk} />
          </span>
        </button>
      )}

      <button
        onClick={() => { sfx.click(); setConfirm(c => !c) }}
        title="Save options"
        className="absolute transition-opacity"
        style={{ right: cream ? 33 : R, top: cream ? 84 : y(C.numTop) + 32, color: cream ? P.slabSub : P.label,
          opacity: confirm ? 1 : cardHover ? 0.55 : 0,
          pointerEvents: cardHover || confirm ? 'auto' : 'none' }}>
        <span className="flex items-center" style={{ gap: 4 }}>
          {[0, 1, 2].map(i => <span key={i} style={{ width: 4, height: 4, borderRadius: '50%', background: 'currentColor' }} />)}
        </span>
      </button>
      {confirm && (
        <button onClick={() => { sfx.click(); onDelete() }} className="absolute"
          style={{ right: cream ? 33 : R, top: cream ? 104 : y(C.numTop) + 52, fontFamily: SANS, fontSize: 13, color: cream ? P.creamRed : '#E0847B', lineHeight: 1 }}>
          Delete this save
        </button>
      )}
    </div>
  )
}

// Slot 01 with no career: the reference bakes a filled card there, so an
// opaque mimic of the empty-slab design covers it.
function EmptySlotOne({ G, P, onSelect }) {
  const [hover, setHover] = useState(false)
  const w = G.c1.w
  return (
    <div className="absolute" style={{ left: G.c1.x - 1, top: G.cardY - 1, width: w + 2, height: G.cardH + 2, background: P.slabFill, border: `1px solid ${P.slabBorder}` }}>
      <span className="absolute" style={{ right: 33, top: 24, fontFamily: SERIF, fontSize: 37, fontWeight: 400, color: P.slabSub, lineHeight: 1 }}>01</span>
      <span className="absolute" style={{ left: '50%', transform: 'translateX(-50%)', top: 106 }}><Bars h={54} color={P.slabGlyph} /></span>
      <span className="absolute text-center" style={{ left: 0, right: 0, top: 187, fontFamily: SERIF, fontSize: 27, fontWeight: 500, color: P.slabInk, lineHeight: 1 }}>Empty slot</span>
      <span className="absolute text-center" style={{ left: 0, right: 0, top: 215, fontFamily: SANS, fontSize: 15, color: P.slabSub, lineHeight: 1 }}>No career selected</span>
      <span className="absolute" style={{ left: 36, right: 36, top: 271, height: 1, background: P.slabRule }} />
      <button onClick={() => { sfx.click(); onSelect() }}
        onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}
        className="absolute flex items-center justify-center"
        style={{ left: 31, right: 31, top: 326, height: 50, border: `1px solid ${P.slabBtnBorder}`, borderRadius: 2, background: hover ? 'rgba(127,110,80,0.08)' : 'transparent' }}>
        <span style={{ fontFamily: SERIF, fontSize: 18, fontWeight: 500, color: P.slabInk, lineHeight: 1 }}>Select career</span>
        <span className="absolute" style={{ right: 18, top: '50%', transform: 'translateY(-50%)' }}><Arrow size={19} color={P.slabSub} /></span>
      </button>
    </div>
  )
}

// Browse saved careers — the click-through behind the day design's "Load
// career" card. A quiet panel over the hub listing every save on the device;
// styled in the register's own palette so it reads as part of the screen.
function BrowseOverlay({ P, slots, onClose, onLoad }) {
  const rows = slots.map((sl, i) => ({ sl, i })).filter(x => x.sl)
    .sort((a, b) => (b.sl.lastPlayed || 0) - (a.sl.lastPlayed || 0))
  return (
    <div className="absolute inset-0 flex items-center justify-center"
      style={{ background: 'rgba(4,6,9,0.55)', zIndex: 20 }}
      onClick={onClose}>
      <div onClick={e => e.stopPropagation()}
        style={{ width: 560, maxHeight: 620, overflowY: 'auto',
          background: P.bodyGrad, border: `1px solid ${P.btnBorder}`, borderRadius: 3,
          boxShadow: '0 40px 90px rgba(0,0,0,0.5)', padding: '34px 40px 40px' }}>
        <div className="flex items-baseline justify-between">
          <span style={{ fontFamily: SERIF, fontSize: 27, fontWeight: 500, color: P.name }}>Load career</span>
          <button onClick={onClose} style={{ fontFamily: SANS, fontSize: 13, color: P.label }}>Close</button>
        </div>
        <div style={{ height: 1, background: P.rule, margin: '22px 0 6px' }} />
        {rows.map(({ sl, i }) => {
          const rank = rankById(sl.rank)
          const city = CITIES[sl.cityId]
          const pnl = sl.pnl ?? 0
          return (
            <button key={i} onClick={() => { sfx.click(); onLoad(i) }}
              className="w-full flex items-center text-left"
              style={{ padding: '16px 0', gap: 18, borderBottom: `1px solid ${P.rule}` }}>
              <span style={{ fontFamily: SERIF, fontSize: 21, color: P.gold, width: 38 }}>{String(i + 1).padStart(2, '0')}</span>
              <span className="flex-1 min-w-0">
                <span className="block truncate" style={{ fontFamily: SERIF, fontSize: 19, fontWeight: 500, color: P.name }}>{sl.name || 'Unnamed trader'}</span>
                <span className="block" style={{ fontFamily: SANS, fontSize: 12, color: P.label, marginTop: 5, letterSpacing: '0.04em' }}>
                  {(rank?.label || sl.rank || '—')} · {(city?.name || sl.cityId || '—')} · Year {Math.floor((sl.daysPlayed || 0) / TRADING_DAYS_PER_YEAR) + 1}
                </span>
              </span>
              <span style={{ fontFamily: SERIF, fontSize: 16, color: pnl >= 0 ? P.green : P.red }}>
                {pnl >= 0 ? '+' : '−'}${Math.round(Math.abs(pnl)).toLocaleString('en-US')}
              </span>
              <Arrow size={17} color={P.btnInk} />
            </button>
          )
        })}
        {!rows.length && (
          <div style={{ padding: '26px 0 8px', fontFamily: SANS, fontSize: 13.5, color: P.label }}>
            No saved careers on this device yet.
          </div>
        )}
      </div>
    </div>
  )
}

// ─── Screen ─────────────────────────────────────────────────────────────────

export default function CareerHub({ profile, onBack, onNewCareer, onLoadSlot }) {
  const [browse, setBrowse] = useState(false)
  const [slots, setSlots] = useState(() => listSlots())
  const [fitRef, scale] = useFillScale()
  const P = PAL

  const handleDelete = (i) => { deleteSlot(i); setSlots(listSlots()) }

  const initials = (profile?.name || 'T').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
  const filled = useMemo(
    () => slots.map((sl, i) => ({ sl, i })).filter(x => x.sl)
      .sort((a, b) => (b.sl.lastPlayed || 0) - (a.sl.lastPlayed || 0)),
    [slots])
  const firstEmpty = slots.findIndex(x => !x)

  const cta = (slot) => {
    const fresh = slot?.dayStageDay != null && slot.dayStageDay === slot.dayIndex
    switch (fresh ? slot.dayStage : 'brief') {
      case 'decision': return 'Take your view'
      case 'reaction': return 'See the reaction'
      case 'result':   return 'Read the result'
      case 'desk':     return 'Back to the desk'
      default:         return 'Continue career'
    }
  }

  const meta = (slot) => {
    const rank = rankById(slot.rank)
    const city = CITIES[slot.cityId]
    const pnl = slot.pnl ?? 0
    const abs = Math.abs(pnl)
    const pnlLabel = `${pnl >= 0 ? '+' : '−'}$${
      abs >= 1_000_000 ? (abs / 1_000_000).toFixed(1) + 'm'
        : abs >= 1_000 ? (abs / 1_000).toFixed(1) + 'k'
        : Math.round(abs).toLocaleString('en-US')}`
    return {
      name: slot.name || 'Unnamed trader',
      pnl, pnlLabel,
      cta: cta(slot),
      city: (city?.name || slot.cityId || '').toUpperCase(),
      country: (city?.country || '').toUpperCase(),
      rows: [
        [G.labels[0], String(Math.floor((slot.daysPlayed || 0) / TRADING_DAYS_PER_YEAR) + 1)],
        [G.labels[1], rank?.label || slot.rank || '—'],
        [G.labels[2], deskLabelForFirm(slot.firmId) || '—'],
        [G.labels[3], city?.name || slot.cityId || '—'],
      ],
    }
  }

  const G = M
  const H = G.header
  const primaryMeta = filled[0] ? meta(filled[0].sl) : null

  return (
    <div ref={fitRef} className="h-screen w-full overflow-hidden flex flex-col justify-center" style={{ background: P.page }}>

      <div style={{ height: REF_H * scale, width: REF_W * scale, margin: '0 auto' }}>
        <div className="relative" style={{ width: REF_W, height: REF_H, transform: `scale(${scale})`, transformOrigin: 'top left' }}>

          {/* The reference itself, dynamic regions inpainted. */}
          <img src={P.bg} alt="" draggable="false" className="absolute select-none pointer-events-none"
            style={{ left: 0, top: 0, width: REF_W, height: REF_H }} />

          {/* ── Header hit areas over the baked controls ── */}
          <Hit x={H.burgerX - 12} y={H.yC - 22} w={H.burgerW + 24} h={44} title="Menu" onClick={() => window.dispatchEvent(new CustomEvent('commodex:settings'))} />
          <Hit x={H.homeX - 11} y={H.yC - 22} w={H.homeW + 22} h={44} title="Home" onClick={onBack} />
          {/* Bell and divider are the reference's own pixels; the monogram is
              lifted out and re-rendered live so it always carries the
              account's real initials. It's a static badge, not a control —
              there's nothing behind it to click through to yet. */}
          <div title="Your profile"
            className="absolute rounded-full flex items-center justify-center"
            style={{ left: H.avatarC[0] - H.avatarR, top: H.avatarC[1] - H.avatarR,
              width: H.avatarR * 2, height: H.avatarR * 2,
              border: `1.5px solid ${P.ringGold}`, color: P.headerInk,
              fontFamily: SANS, fontSize: 15, fontWeight: 500, letterSpacing: '0.06em' }}>
            {initials}
          </div>

          {/* ── Slot 01 — the live career (or an empty slab if none) ── */}
          {filled[0] ? (
            <ActiveCard G={G} x={G.c1.x} w={G.c1.w} spine num={1} meta={meta(filled[0].sl)} P={P}
              onContinue={() => onLoadSlot(filled[0].i)}
              onDelete={() => handleDelete(filled[0].i)} />
          ) : (
            <EmptySlotOne G={G} P={P} onSelect={() => onNewCareer(firstEmpty === -1 ? 0 : firstEmpty)} />
          )}

          {/* ── Slots 02/03 — baked empty slabs, or a live CREAM card over
              them: only slot 01 wears the dark navy card ── */}
          {G.slabs.slice(0, 2).map((slab, i) => {
            const entry = filled[i + 1]
            if (entry) {
              return <ActiveCard key={`c-${entry.i}`} G={G} x={slab.x} w={slab.w} spine={false} num={i + 2}
                meta={meta(entry.sl)} P={P} tone="cream"
                onContinue={() => onLoadSlot(entry.i)}
                onDelete={() => handleDelete(entry.i)} />
            }
            return <Hit key={`s-${i}`} x={slab.x} y={G.cardY} w={slab.w} h={G.cardH}
              title="Start a career in this slot"
              onClick={() => onNewCareer(firstEmpty === -1 ? i + 1 : firstEmpty)} />
          })}

          {/* ── Slot 04 — two stacked baked cards: New career on top, Load
              career (browse saved) beneath. Only the hit areas are live. */}
          <Hit x={G.slabs[2].x} y={G.slot4.newCard.y} w={G.slabs[2].w} h={G.slot4.newCard.h}
            title="Start new career"
            onClick={() => onNewCareer(firstEmpty === -1 ? 3 : firstEmpty)} />
          <Hit x={G.slabs[2].x} y={G.slot4.loadCard.y} w={G.slabs[2].w} h={G.slot4.loadCard.h}
            title="Browse saved careers"
            onClick={() => setBrowse(true)} />

          {browse && (
            <BrowseOverlay P={P} slots={slots} onClose={() => setBrowse(false)}
              onLoad={(i) => { setBrowse(false); onLoadSlot(i) }} />
          )}

          {/* ── Footer left — live city (the baked one is inpainted out) ── */}
          <div className="absolute flex items-center"
            style={{ left: G.footerX, top: G.footerY - 1, gap: 13, lineHeight: 1,
              fontFamily: SANS, fontSize: 13, fontWeight: 500, letterSpacing: '0.16em' }}>
            <span style={{ color: P.footGold }}>{primaryMeta?.city || 'COMMODEX'}</span>
            {primaryMeta?.country ? (
              <>
                <span style={{ color: P.footDiv, fontWeight: 400 }}>|</span>
                <span style={{ color: P.footInk }}>{primaryMeta.country}</span>
              </>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  )
}
