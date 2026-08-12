// CareerHub.jsx — Career Mode's doorway, built strictly to
// design/references/01_Career_Hub_v2.png (1672×941).
//
// Home → Career Mode → Hub (choose a save) → into the career.
//
// EVERY coordinate below is a raw pixel measurement taken from that PNG by
// scan (glyph-run extents, border strokes, ring edges, colour sampling),
// passed through one scale constant S so the reference canvas maps onto the
// app's 1448px canvas. Reference values are left inline and unrounded on
// purpose: they are the spec, and s() is the only transform applied. To
// re-verify, screenshot at 1448×815 and difference-blend against the PNG
// scaled to the same width.
//
// This screen answers exactly one question — WHICH CAREER? Per-save state
// (objectives, standing, book) deliberately lives inside a running career,
// not here.

import React, { useMemo, useState } from 'react'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { NavDrawer } from './TopBar.jsx'
import { sfx } from '../utils/sound.js'
import { listSlots, deleteSlot, MAX_CAREER_SLOTS } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'

// Reference canvas 1672×941 → app canvas 1448 wide.
const REF_W = 1672
const CANVAS = 1448
const S = CANVAS / REF_W          // 0.866028…
const s = (v) => v * S
const CANVAS_H = s(941)           // 814.9

const TRADING_DAYS_PER_YEAR = 252

// Palette sampled directly from the reference.
const P = {
  bg:        '#FAF3ED',   // (250,243,237) page ground
  ink:       '#000014',   // (0,0,17..20) serif display + card names
  gold:      '#996A31',   // (153,106,49) italic "career.", eyebrow rule
  eyebrow:   '#94571E',   // (148,87,20) CAREER MODE letterspacing
  sub:       '#58697F',   // (88,106,127) hero sub-copy
  rule:      '#E6D9CD',   // (230,217,205) header hairline
  cardBorder:'#EDDCCD',   // (237,220,205) light-card stroke
  card2:     '#F8F0E8',   // (248,240,232)
  card3:     '#F5ECE3',   // (245,236,227)
  dark:      '#051626',   // (5,22,38) most-recent card fill
  darkEdge:  '#C9A24E',   // gold outline on the dark card
  onDarkGold:'#FFE07A',   // (255,224,122) gold text on dark
  numeral:   '#D8B268',   // (216,178,104) the 01 / 02 slot numerals
  green:     '#2F9E5F',
  faintInk:  '#7A6A57',
}

function timeAgo(ts) {
  if (!ts) return null
  const mins = Math.floor((Date.now() - ts) / 60_000)
  const hours = Math.floor(mins / 60)
  const days = Math.floor(hours / 24)
  if (days >= 1) return days === 1 ? '1 DAY AGO' : `${days} DAYS AGO`
  if (hours >= 1) return hours === 1 ? '1 HOUR AGO' : `${hours} HOURS AGO`
  if (mins >= 1) return mins === 1 ? '1 MINUTE AGO' : `${mins} MINUTES AGO`
  return 'JUST NOW'
}

// ─── Shared card atoms (geometry in reference px) ─────────────────────────
function CardDivider({ left, top, width, colour }) {
  // Hairline with a small lozenge at its right end (ref: line y719, diamond x528).
  return (
    <>
      <span className="absolute" style={{ left: s(left), top: s(top), width: s(width), height: Math.max(1, s(1.4)), background: colour, opacity: 0.55 }} />
      <span className="absolute" style={{
        left: s(left + width - 4), top: s(top - 3.4), width: s(8), height: s(8),
        background: colour, transform: 'rotate(45deg)',
      }} />
    </>
  )
}

function StatRow({ left, top, right, year, day, pnl, labelColour, valueColour, pnlDy = -3, sepDx = 73.6, dayDx = 90.5 }) {
  return (
    <>
      <span className="absolute" style={{ left: s(left), top: s(top), fontSize: s(15.5), letterSpacing: '0.06em', color: labelColour, lineHeight: 1, whiteSpace: 'nowrap' }}>
        YEAR {year}
      </span>
      <span className="absolute" style={{ left: s(left + sepDx), top: s(top - 1), fontSize: s(15.5), color: labelColour, opacity: 0.45, lineHeight: 1 }}>|</span>
      <span className="absolute" style={{ left: s(left + dayDx), top: s(top), fontSize: s(15.5), letterSpacing: '0.06em', color: labelColour, lineHeight: 1, whiteSpace: 'nowrap' }}>
        DAY {day}
      </span>
      <span className="absolute text-right" style={{ left: s(right - 120), top: s(top + pnlDy), width: s(120), fontFamily: ref.serif, fontSize: s(21), fontWeight: 500, color: valueColour, lineHeight: 1 }}>
        {pnl >= 0 ? '+' : '−'}${Math.round(Math.abs(pnl)).toLocaleString('en-US')}
      </span>
    </>
  )
}

// Outlined pill button (ref: card1 101..451 ×792..856 / card2 656..961).
function CardButton({ left, top, width, height, label, colour, borderColour, hoverBg, onClick, labelRef = 27 }) {
  return (
    <button onClick={() => { sfx.click(); onClick && onClick() }}
      className="absolute flex items-center justify-center transition-colors"
      style={{
        left: s(left), top: s(top), width: s(width), height: s(height),
        border: `1px solid ${borderColour}`, borderRadius: s(4),
        color: colour, fontFamily: ref.serif, fontSize: s(labelRef), fontWeight: 500, gap: s(24),
      }}
      onMouseEnter={e => (e.currentTarget.style.background = hoverBg)}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
      <span style={{ lineHeight: 1 }}>{label}</span>
      <span className="flex items-center" style={{ height: s(21), overflow: 'visible' }}>
        <RefIcon name="arrow" size={s(26)} stroke={1.5} />
      </span>
    </button>
  )
}

function MoreButton({ left, top, size, colour, borderColour, hoverBg, onClick, title }) {
  return (
    <button onClick={() => { sfx.click(); onClick && onClick() }} title={title}
      className="absolute flex items-center justify-center transition-colors"
      style={{ left: s(left), top: s(top), width: s(size), height: s(size), border: `1px solid ${borderColour}`, borderRadius: s(4), color: colour, gap: s(5) }}
      onMouseEnter={e => (e.currentTarget.style.background = hoverBg)}
      onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
      {[0, 1, 2].map(i => (
        <span key={i} style={{ width: s(5), height: s(5), borderRadius: '50%', background: 'currentColor' }} />
      ))}
    </button>
  )
}

export default function CareerHub({
  profile, onBack, onNewCareer, onCustomCareer, onLoadSlot, onMode, onMail, onProfile,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [slots, setSlots] = useState(() => listSlots())
  const [moreFor, setMoreFor] = useState(null)

  const handleDelete = (i) => { deleteSlot(i); setSlots(listSlots()); setMoreFor(null) }

  const filled = useMemo(
    () => slots.map((sl, i) => ({ sl, i })).filter(x => x.sl)
      .sort((a, b) => (b.sl.lastPlayed || 0) - (a.sl.lastPlayed || 0)),
    [slots])
  const firstEmpty = slots.findIndex(x => !x)

  const primary = filled[0] || null      // dark "most recent" card
  const secondary = filled[1] || null    // light card
  const initials = (profile?.name || 'T').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const meta = (slot) => {
    const rank = rankById(slot.rank)
    const city = CITIES[slot.cityId]
    return {
      name: slot.name || 'Unnamed trader',
      where: `${city?.name || slot.cityId}`,
      role: rank?.label || slot.rank,
      year: Math.floor((slot.daysPlayed || 0) / TRADING_DAYS_PER_YEAR) + 1,
      day: (slot.daysPlayed || 0) % TRADING_DAYS_PER_YEAR,
      pnl: slot.pnl ?? 0,
      ago: timeAgo(slot.lastPlayed),
    }
  }

  return (
    <div className="min-h-screen w-full flex justify-center" style={{ background: P.bg }}>
      {menuOpen && (
        <NavDrawer current="hub" onExit={onBack} onMode={onMode}
          onCustomiseRun={onCustomCareer ? () => onCustomCareer(firstEmpty === -1 ? 0 : firstEmpty) : undefined}
          onClose={() => setMenuOpen(false)} />
      )}

      <div className="relative w-full" style={{ maxWidth: CANVAS, height: CANVAS_H }}>

        {/* ── Hero photograph — ref x640..1672, y0..520, feathered left/bottom ── */}
        <img src="/home/career-hub-office.jpg" alt="" draggable="false"
          className="hidden lg:block absolute pointer-events-none"
          style={{
            left: s(640), top: 0, width: s(1032), height: s(520), objectFit: 'cover',
            WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 150px), linear-gradient(to top, transparent 0, #000 110px)',
            WebkitMaskComposite: 'source-in',
            maskImage: 'linear-gradient(to right, transparent 0, #000 150px), linear-gradient(to top, transparent 0, #000 110px)',
            maskComposite: 'intersect',
          }} />

        {/* ── Header — home left · brand centre · actions right ─────────
            The same arrangement the rest of the app uses, so the top bar
            never changes shape as you move between screens. */}
        <button onClick={() => { sfx.click(); setMenuOpen(true) }} title="Menu"
          className="absolute flex flex-col transition-opacity" style={{ left: s(49), top: s(45.2), gap: s(6.4), opacity: 0.85 }}
          onMouseEnter={e => (e.currentTarget.style.opacity = 1)}
          onMouseLeave={e => (e.currentTarget.style.opacity = 0.85)}>
          {[0, 1, 2].map(i => <span key={i} style={{ width: s(27), height: s(2.3), background: P.ink, borderRadius: 1 }} />)}
        </button>
        <span aria-hidden="true" className="absolute" style={{ left: s(96.8), top: s(42.5), width: 1, height: s(25), background: P.sub, opacity: 0.28 }} />
        <button onClick={() => { sfx.click(); onBack && onBack() }} title="Home"
          className="absolute transition-opacity" style={{ left: s(118.7), top: s(38), color: P.ink, opacity: 0.85 }}
          onMouseEnter={e => (e.currentTarget.style.opacity = 1)}
          onMouseLeave={e => (e.currentTarget.style.opacity = 0.85)}>
          <RefIcon name="home" size={s(34)} stroke={1.6} />
        </button>

        {/* Brand — centred on the canvas */}
        <div className="absolute flex items-center pointer-events-none" style={{ left: '50%', transform: 'translateX(-50%)', top: s(34), height: s(43), gap: s(18) }}>
          <BarsGlyph height={s(43)} color="#C8A24C" />
          <span style={{ fontFamily: ref.serif, color: P.ink, fontSize: s(27.48), fontWeight: 600, letterSpacing: '0.085em', lineHeight: 1 }}>
            COMMODEX
          </span>
        </div>

        {/* Header hairline: ref y96, x44→1671 */}
        <span className="absolute" style={{ left: s(44), top: s(96), width: s(1672 - 44), height: 1, background: P.rule }} />

        {/* Actions right: bell + monogram */}
        <button onClick={() => { sfx.click(); onMail && onMail() }} title="Notifications"
          className="absolute transition-opacity" style={{ left: s(1512), top: s(36), color: P.ink, opacity: 0.85 }}
          onMouseEnter={e => (e.currentTarget.style.opacity = 1)}
          onMouseLeave={e => (e.currentTarget.style.opacity = 0.85)}>
          <RefIcon name="bell" size={s(36)} stroke={1.6} />
          <span className="absolute rounded-full" style={{ top: s(-1), right: s(-2), width: s(10), height: s(10), background: '#D8A43C' }} />
        </button>
        <button onClick={() => { sfx.click(); onProfile && onProfile() }} title="Your profile"
          className="absolute rounded-full flex items-center justify-center transition-colors"
          style={{ left: s(1565), top: s(28), width: s(61), height: s(61), border: `1px solid rgba(153,106,49,0.75)`, background: 'rgba(250,243,237,0.55)', backdropFilter: 'blur(2px)' }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = P.gold)}
          onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(153,106,49,0.75)')}>
          <span style={{ fontFamily: ref.serif, fontWeight: 500, fontSize: s(24), letterSpacing: '0.04em', color: P.gold, lineHeight: 1 }}>{initials}</span>
        </button>

        {/* ── Hero copy ──────────────────────────────────────────────────── */}
        <div className="absolute inset-0 pointer-events-none">
          {/* CAREER MODE: ref bbox (88,151)-(271,164) */}
          <div className="absolute" style={{ left: s(88), top: s(149), fontSize: s(17), fontWeight: 500, letterSpacing: '0.32em', color: P.eyebrow, lineHeight: 1 }}>
            CAREER MODE
          </div>
          {/* Gold rule under it: ref (87,186)-(130,188) */}
          <span className="absolute" style={{ left: s(87), top: s(186), width: s(44), height: Math.max(1, s(2.4)), background: P.gold }} />

          {/* Pill "AT THE DESK • ACTIVE": ref (87,206)-(269,235) */}
          <div className="absolute flex items-center justify-center"
            style={{ left: s(87), top: s(206), width: s(183), height: s(30), border: `1px solid rgba(153,106,49,0.5)`, borderRadius: s(3) }}>
            <span style={{ fontSize: s(11.05), letterSpacing: '0.13em', color: P.eyebrow, lineHeight: 1, whiteSpace: 'nowrap' }}>
              AT THE DESK • ACTIVE
            </span>
          </div>

          {/* Display: "Choose your" ref cap-box (93,251)-(568,339); "career." (92,340)-(416,410) */}
          <h1 className="absolute" style={{ left: s(89.17), top: s(239.76), fontFamily: ref.serif, fontSize: s(82.8), fontWeight: 600, color: P.ink, lineHeight: 1, whiteSpace: 'nowrap' }}>
            Choose your
          </h1>
          <div className="absolute" style={{ left: s(89.98), top: s(296.38), fontFamily: ref.serif, fontStyle: 'italic', fontSize: s(112.16), fontWeight: 500, color: P.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>
            career.
          </div>

          {/* Sub-copy: ref block (92,435)-(522,484), two lines */}
          <div className="absolute" style={{ left: s(91.02), top: s(427.3), fontSize: s(17.36), color: P.sub, lineHeight: s(28.5) + 'px', whiteSpace: 'nowrap' }}>
            Step back into the market — strengthen your legacy,<br />expand your influence, and define what's next.
          </div>
        </div>

        {/* ── Card 1 — most recent (dark): ref x65..580, y510..889 ────────── */}
        {primary ? (() => {
          const m = meta(primary.sl)
          return (
            <div className="absolute" style={{ left: s(65), top: s(510), width: s(516), height: s(380) }}>
              <div className="absolute inset-0 overflow-hidden" style={{ background: P.dark, borderRadius: s(10), border: `1.5px solid ${P.darkEdge}`, boxShadow: '0 18px 46px rgba(20,14,4,0.22)' }}>
                {/* faint gold guilloche, as on the reference card: soft arcs
                    sweeping from the lower-right toward the upper-left. */}
                <svg className="absolute inset-0" width="100%" height="100%" viewBox="0 0 516 380" preserveAspectRatio="none">
                  {Array.from({ length: 11 }, (_, i) => (
                    <path key={i}
                      d={`M ${560 - i * 18} 380 C ${470 - i * 16} ${300 - i * 8}, ${430 - i * 14} ${190 - i * 6}, ${360 - i * 20} 40`}
                      fill="none" stroke="rgba(212,175,105,0.085)" strokeWidth="0.9" />
                  ))}
                </svg>
              </div>
              {/* MOST RECENT pill: ref (103,543)-(262,575) → card-relative */}
              <div className="absolute flex items-center" style={{ left: s(38), top: s(33), height: s(33), padding: `0 ${s(8.3)}px`, gap: s(9), border: '1px solid rgba(255,224,122,0.5)', borderRadius: s(17) }}>
                <span style={{ color: P.onDarkGold, fontSize: s(14), lineHeight: 1 }}>★</span>
                <span style={{ color: '#FFFFFF', fontSize: s(13.66), letterSpacing: '0.13em', lineHeight: 1, whiteSpace: 'nowrap' }}>MOST RECENT</span>
              </div>
              {/* "01": ref (450,530)-(569,609) */}
              <div className="absolute text-right" style={{ right: s(12), top: s(-12.8), width: s(190), fontFamily: ref.serif, fontSize: s(84), fontWeight: 500, color: P.numeral, lineHeight: 1 }}>
                {String(primary.i + 1).padStart(2, '0')}
              </div>
              {/* ago: ref (105,593) */}
              <div className="absolute" style={{ left: s(38), top: s(83), fontSize: s(14.5), letterSpacing: '0.13em', color: 'rgba(255,255,255,0.72)', lineHeight: 1, whiteSpace: 'nowrap' }}>{m.ago}</div>
              {/* name: ref (103,616)-(386,679) */}
              <div className="absolute truncate" style={{ left: s(38.4), top: s(96.5), width: s(430), fontFamily: ref.serif, fontSize: s(50.42), fontWeight: 500, color: '#FFFFFF', lineHeight: 1.12 }}>{m.name}</div>
              {/* city • role: ref (105,680)-(419,709) */}
              <div className="absolute flex items-center" style={{ left: s(38), top: s(172), gap: s(14), fontFamily: ref.serif, fontSize: s(27), color: P.onDarkGold, lineHeight: 1, whiteSpace: 'nowrap' }}>
                <span>{m.where}</span><span style={{ fontSize: s(16) }}>•</span><span>{m.role}</span>
              </div>
              <CardDivider left={39} top={206} width={428} colour={P.onDarkGold} />
              <StatRow left={40} top={237} right={478} year={m.year} day={m.day} pnl={m.pnl} labelColour="rgba(255,255,255,0.86)" valueColour="#57C98A" />
              <CardButton left={36} top={282} width={352} height={66} label="Continue your career" labelRef={26.4}
                colour={P.onDarkGold} borderColour="rgba(255,224,122,0.55)" hoverBg="rgba(255,224,122,0.09)"
                onClick={() => onLoadSlot(primary.i)} />
              <MoreButton left={408} top={282} size={66} colour="#FFFFFF" borderColour="rgba(255,255,255,0.32)" hoverBg="rgba(255,255,255,0.07)"
                title="Save options" onClick={() => setMoreFor(moreFor === primary.i ? null : primary.i)} />
              {moreFor === primary.i && (
                <button onClick={() => handleDelete(primary.i)}
                  className="absolute" style={{ left: s(300), top: s(356), fontSize: s(15), color: '#FF9C93', lineHeight: 1 }}>
                  Delete this save
                </button>
              )}
            </div>
          )
        })() : null}

        {/* ── Card 2 — second save (light): ref x625..1068, y513..886 ─────── */}
        {secondary ? (() => {
          const m = meta(secondary.sl)
          return (
            <div className="absolute" style={{ left: s(625), top: s(513), width: s(444), height: s(374) }}>
              <div className="absolute inset-0" style={{ background: P.card2, borderRadius: s(10), border: `1px solid ${P.cardBorder}`, boxShadow: '0 14px 34px rgba(120,95,60,0.09)' }} />
              <div className="absolute" style={{ left: s(32), top: s(39.3), fontSize: s(14.5), letterSpacing: '0.13em', color: P.faintInk, lineHeight: 1, whiteSpace: 'nowrap' }}>{m.ago}</div>
              <div className="absolute text-right" style={{ right: s(25), top: s(12.9), width: s(158), fontFamily: ref.serif, fontSize: s(60), fontWeight: 500, color: P.numeral, lineHeight: 1 }}>
                {String(secondary.i + 1).padStart(2, '0')}
              </div>
              <div className="absolute truncate" style={{ left: s(31), top: s(99.9), width: s(380), fontFamily: ref.serif, fontSize: s(34.55), fontWeight: 500, color: P.ink, lineHeight: 1.12 }}>{m.name}</div>
              <div className="absolute flex items-center" style={{ left: s(32), top: s(152), gap: s(13), fontFamily: ref.serif, fontSize: s(24), color: P.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>
                <span>{m.where}</span><span style={{ fontSize: s(15) }}>•</span><span>{m.role}</span>
              </div>
              <CardDivider left={31} top={203} width={384} colour={P.gold} />
              <StatRow left={32} top={230} right={416} year={m.year} day={m.day} pnl={m.pnl} labelColour={P.faintInk} valueColour="#2E9455" pnlDy={1} sepDx={65.6} dayDx={74.5} />
              <CardButton left={31} top={278} width={306} height={67} label="Resume career" labelRef={27.95}
                colour={P.gold} borderColour="rgba(153,106,49,0.42)" hoverBg="rgba(153,106,49,0.06)"
                onClick={() => onLoadSlot(secondary.i)} />
              <MoreButton left={354} top={278} size={64} colour={P.faintInk} borderColour="rgba(153,106,49,0.32)" hoverBg="rgba(153,106,49,0.05)"
                title="Save options" onClick={() => setMoreFor(moreFor === secondary.i ? null : secondary.i)} />
              {moreFor === secondary.i && (
                <button onClick={() => handleDelete(secondary.i)}
                  className="absolute" style={{ left: s(250), top: s(352), fontSize: s(15), color: '#C0453B', lineHeight: 1 }}>
                  Delete this save
                </button>
              )}
            </div>
          )
        })() : null}

        {/* ── Card 3 — new career: ref x1106..1608, y513..889 ─────────────── */}
        <div className="absolute" style={{ left: s(1106), top: s(513), width: s(503), height: s(376) }}>
          <div className="absolute inset-0 overflow-hidden" style={{ background: P.card3, borderRadius: s(10), border: `1px solid ${P.cardBorder}`, boxShadow: '0 14px 34px rgba(120,95,60,0.09)' }}>
            {/* concentric guilloche texture, as in the reference */}
            <svg className="absolute" width="100%" height="100%" style={{ opacity: 0.5 }}>
              {Array.from({ length: 9 }, (_, i) => (
                <circle key={i} cx={s(246)} cy={s(140)} r={s(38 + i * 21)} fill="none" stroke="rgba(153,106,49,0.10)" strokeWidth="1" />
              ))}
            </svg>
          </div>
          {/* Plus ring: ref centre (1352,653) Ø98 → card-relative centre (246,140) */}
          <div className="absolute rounded-full flex items-center justify-center"
            style={{ left: s(246 - 49), top: s(140 - 49), width: s(98), height: s(98), border: `1px solid rgba(153,106,49,0.55)`, background: 'rgba(255,255,255,0.55)', boxShadow: '0 6px 18px rgba(120,95,60,0.10)' }}>
            <span style={{ fontFamily: ref.serif, fontSize: s(58), fontWeight: 300, color: P.gold, lineHeight: 1, marginTop: s(-6) }}>+</span>
          </div>
          <div className="absolute text-center" style={{ left: 0, top: s(204.7), width: '100%', fontFamily: ref.serif, fontSize: s(34.26), fontWeight: 500, color: P.ink, lineHeight: 1 }}>
            New career
          </div>
          <div className="absolute text-center" style={{ left: 0, top: s(253.3), width: '100%', fontSize: s(17.66), color: P.sub, lineHeight: 1 }}>
            Start a fresh run
          </div>
          <CardButton left={36} top={287} width={438} height={70} label="Start new career" labelRef={28.2}
            colour={P.gold} borderColour="rgba(153,106,49,0.42)" hoverBg="rgba(153,106,49,0.06)"
            onClick={() => onNewCareer(firstEmpty === -1 ? 0 : firstEmpty)} />
        </div>

        {/* All remaining saves stay reachable beneath the three feature cards. */}
        {filled.length > 2 && (
          <div className="absolute flex flex-wrap" style={{ left: s(65), top: s(905), gap: s(14) }}>
            {filled.slice(2).map(({ sl, i }) => {
              const m = meta(sl)
              return (
                <button key={i} onClick={() => onLoadSlot(i)}
                  className="flex items-center transition-colors"
                  style={{ height: s(46), padding: `0 ${s(18)}px`, gap: s(12), border: `1px solid ${P.cardBorder}`, borderRadius: s(6), background: P.card2, color: P.ink, fontSize: s(16) }}
                  onMouseEnter={e => (e.currentTarget.style.borderColor = P.gold)}
                  onMouseLeave={e => (e.currentTarget.style.borderColor = P.cardBorder)}>
                  <span style={{ color: P.numeral, fontFamily: ref.serif }}>{String(i + 1).padStart(2, '0')}</span>
                  <span style={{ fontFamily: ref.serif }}>{m.name}</span>
                  <span style={{ color: P.faintInk, fontSize: s(14) }}>Day {m.day}</span>
                </button>
              )
            })}
            <span className="flex items-center" style={{ height: s(46), fontSize: s(14), color: P.faintInk }}>
              {filled.length} of {MAX_CAREER_SLOTS} slots used
            </span>
          </div>
        )}
      </div>
    </div>
  )
}
