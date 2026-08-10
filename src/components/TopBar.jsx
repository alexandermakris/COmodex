// TopBar.jsx — in-game chrome, per the design/references series (01–15):
// every career screen shares the same global COMMODEX nav (hamburger,
// brand, Career Mode / Hub / Desk / Markets / Career / Record, home /
// bell / monogram / chevron) with a gold underline on the active item.
// Gameplay state the old bar carried (city, date, era, rank progress,
// firm, energy, equity) lives on a slim status strip underneath — the
// reference keeps its canvases clean, but this data is play-critical.
//
// Route mapping: Desk→day · Markets→markets · Career→me · Record→stats.
// Everything else (Intel, Weekly, Scenarios, Journal, CommodTimes, World,
// Guide) lives in the hamburger / chevron menu, still unlock-gated.

import React, { useState, useEffect, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore, currentPnL, totalEquity } from '../state/store.jsx'
import { sfx } from '../utils/sound.js'
import { CITIES } from '../data/cities.js'
import { rankById } from '../engine/ranks.js'
import { cohortProgress, nextRankAfter } from '../engine/cohortPromotion.js'
import { FIRMS } from '../data/firms.js'
import { isMarketOpen, marketHoursForCity } from '../data/citiesV2.js'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'
import { getUnlockedFeatures } from '../engine/unlocks.js'
import { getEra } from '../data/eras.js'
import { CAREER_NAV } from '../data/careerNav.js'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { gold, status, text as ink } from '../styles/tokens.js'

// Reference nav item keys → game routes.
const NAV_ROUTES = [
  { label: 'Desk', route: 'day' },
  { label: 'Markets', route: 'markets' },
  { label: 'Career', route: 'me' },
  { label: 'Record', route: 'stats' },
]
const PRIMARY_ROUTES = NAV_ROUTES.map(n => n.route)

function MarketOpenBadge({ cityId }) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 60_000)
    return () => clearInterval(id)
  }, [])
  if (!cityId) return null
  const open = isMarketOpen(cityId)
  const hours = marketHoursForCity(cityId)
  return (
    <span
      className="px-1.5 py-0.5 rounded-full text-[9px] uppercase tracking-wider flex items-center gap-1"
      style={{
        color: open ? status.profit : ink.faint,
        background: open ? 'rgba(72,187,120,0.10)' : 'rgba(166,165,169,0.10)',
        border: `1px solid ${open ? 'rgba(72,187,120,0.30)' : 'rgba(166,165,169,0.20)'}`,
      }}
      title={`${hours.open}–${hours.close} ${hours.tz}`}
    >
      <span className="w-1 h-1 rounded-full" style={{ background: open ? status.profit : ink.ghost }} />
      {open ? 'Open' : 'Closed'}
    </span>
  )
}

// Dropdown panel shared by the hamburger and the chevron.
function NavMenu({ items, current, onPick, onExit, onClose }) {
  return (
    <>
      <button className="fixed inset-0 z-[190]" style={{ cursor: 'default' }} onClick={onClose} aria-label="Close menu" />
      <div className="absolute left-0 top-full mt-2 z-[200] rounded-xl overflow-hidden py-1"
        style={{ minWidth: 190, background: ref.card, border: `1px solid ${ref.border}`, boxShadow: '0 20px 60px rgba(0,0,0,0.55)' }}>
        {items.map(({ key, label }) => (
          <button key={key} onClick={() => { onPick(key); onClose() }}
            className="w-full text-left px-4 py-2.5 text-[13px] transition-colors"
            style={{ color: current === key ? ref.gold : ref.body }}
            onMouseEnter={e => (e.currentTarget.style.background = ref.bg)}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
            {label}
          </button>
        ))}
        {onExit && (
          <>
            <div style={{ height: 1, background: ref.rule || 'rgba(255,255,255,0.12)', margin: '4px 0' }} />
            <button onClick={() => { onClose(); onExit() }}
              className="w-full text-left px-4 py-2.5 text-[13px] transition-colors"
              style={{ color: ref.faint }}
              onMouseEnter={e => (e.currentTarget.style.background = ref.bg)}
              onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              ← Main menu (auto-saved)
            </button>
          </>
        )}
      </div>
    </>
  )
}

// Slide-over menu drawer, per design/references/16_Menu_Drawer.png.
// Quick-access cards are live (next scheduled event, open book);
// every row maps to a real route or action — nothing decorative.
// Also mounts on the Career Hub, which lives outside the career
// StoreProvider: there useStore() is null, so the in-game rows and
// quick-access cards drop away and the hub/mode/home rows remain.
export function NavDrawer({ current, onNav, onExit, onHub, onMode, onSwitchSave, onClose }) {
  const store = useStore()
  const state = store?.state || null
  const [soundOn, setSoundOn] = useState(() => !sfx.isMuted())

  // Next scheduled event — reads the calendar's precomputed lookahead
  // (built once per day advance in the reducer) instead of re-probing.
  const nextEvent = useMemo(() => {
    const found = (state?.calendar?.upcoming || []).find(u => u.daysAway >= 1)
    if (!found) return null
    return { title: found.title, when: found.daysAway === 1 ? 'Tomorrow' : `In ${found.daysAway} days` }
  }, [state?.calendar])

  const inGame = !!(state && onNav)
  const posCount = (state?.positions || []).length
  const openPnlRaw = state ? currentPnL(state) : 0
  const openPnl = Number.isFinite(openPnlRaw) ? openPnlRaw : 0
  const pick = (route) => { onClose(); onNav(route) }

  // Progressive-unlock gating (engine/unlocks.js) — items whose `feature`
  // key isn't unlocked yet are hidden, not just disabled, matching the
  // established "hidden, not just locked" convention.
  const unlocked = state ? getUnlockedFeatures(state) : new Set()

  const SECTIONS = [
    inGame && { label: 'Desk', items: [
      { icon: 'doc', label: 'Standard Briefing', act: () => pick('day'), route: 'day', feature: 'day' },
      { icon: 'people', label: 'People & Desk', act: () => pick('people'), route: 'people', feature: 'me' },
      // Routes to CareerPathHub's default view (the reference Objectives &
      // Promotion Path screen), not the legacy standalone 'objectives'
      // route — two drawer rows landing on two different objectives
      // screens was itself part of the confusion this fixes.
      { icon: 'target', label: 'Objectives', act: () => pick('me'), route: 'me', feature: 'objectives' },
    ] },
    inGame && { label: 'Markets', items: [
      { icon: 'globe', label: 'Markets Overview', act: () => pick('markets'), route: 'markets', feature: 'markets' },
      { icon: 'droplet', label: 'Commodity Detail', act: () => pick('markets'), feature: 'markets' },
      { icon: 'trend', label: 'Book / Portfolio', act: () => pick('stats'), route: 'stats', feature: 'stats' },
    ] },
    { label: 'Career', items: [
      { icon: 'briefcase', label: 'Career Hub', act: () => { onClose(); if (current !== 'hub') (onHub || onExit)() }, route: 'hub' },
      !inGame && onSwitchSave && { icon: 'people', label: 'Switch save', act: () => { onClose(); onSwitchSave() } },
      { icon: 'medal', label: 'Leagues', act: () => { onClose(); onMode ? onMode('online-competitive') : onExit() } },
      { icon: 'trophy', label: 'Competitions', act: () => { onClose(); onMode ? onMode('competitions') : onExit() } },
    ].filter(Boolean) },
    inGame && { label: 'Record', items: [
      { icon: 'doc', label: 'Trade Archive', act: () => pick('trade-archive'), route: 'trade-archive', feature: 'archive' },
      { icon: 'book', label: 'Journal', act: () => pick('journal'), route: 'journal', feature: 'journal' },
      { icon: 'calendar', label: 'Annual Review', act: () => pick('annual-letter'), route: 'annual-letter', feature: 'annual-letter' },
    ] },
    { label: 'Settings', items: [
      { icon: 'gear', label: `Sound ${soundOn ? 'on' : 'off'}`, act: () => { const m = sfx.toggleMuted(); setSoundOn(!m); } },
    ] },
  ].filter(Boolean).map(sec => ({ ...sec, items: sec.items.filter(it => !it.feature || unlocked.has(it.feature)) }))
    .filter(sec => sec.items.length > 0)

  const quickCard = (top, icon, title, sub, right, rightColor, act) => (
    <button onClick={act} className="absolute text-left flex items-center transition-colors"
      style={{ left: 26, top, width: 300, height: 50, borderRadius: 8, border: '1px solid rgba(255,255,255,0.12)', background: 'rgba(255,255,255,0.02)', padding: '0 14px', gap: 12 }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = 'rgba(238,183,101,0.5)')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)')}>
      <span style={{ color: ref.gold, flexShrink: 0 }}><RefIcon name={icon} size={19} stroke={1.5} /></span>
      <span className="flex-1 min-w-0">
        <span className="block" style={{ fontSize: 13.5, color: '#EFEFEB', lineHeight: '17px', whiteSpace: 'nowrap' }}>{title}</span>
        <span className="block" style={{ fontSize: 11.5, color: '#85858A', lineHeight: '15px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{sub}</span>
      </span>
      <span className="flex items-center" style={{ gap: 7, flexShrink: 0 }}>
        <span style={{ fontSize: 11.5, color: rightColor, whiteSpace: 'nowrap' }}>{right}</span>
        <span style={{ color: ref.gold, display: 'flex' }}><RefIcon name="arrow" size={13} stroke={1.8} /></span>
      </span>
    </button>
  )

  // Row rhythm from the reference (×0.913 canvas scale).
  let y = 87
  const blocks = []
  let qa1Top = 0, qa2Top = 0
  if (state) {
    blocks.push({ kind: 'label', text: 'Quick access', top: y }); y += 17
    qa1Top = y; y += 57
    qa2Top = y; y += 68
  }
  for (const sec of SECTIONS) {
    blocks.push({ kind: 'label', text: sec.label, top: y }); y += 24
    for (const it of sec.items) { blocks.push({ kind: 'item', ...it, top: y }); y += 36 }
    y += 22
  }
  const divTop = y; y += 16
  const homeTop = y; y += 60

  return (
    <>
      <button className="fixed inset-0 z-[300]" style={{ background: 'rgba(0,0,0,0.5)', cursor: 'default' }} onClick={onClose} aria-label="Close menu" />
      <motion.div initial={{ x: -360 }} animate={{ x: 0 }} transition={{ type: 'tween', duration: 0.22, ease: 'easeOut' }}
        className="fixed left-0 top-0 bottom-0 z-[310] overflow-y-auto"
        style={{ width: 352, background: '#081019', borderRight: '1px solid rgba(255,255,255,0.08)', boxShadow: '30px 0 80px rgba(0,0,0,0.5)' }}>
        <div className="relative" style={{ minHeight: y }}>
          {/* Brand + close */}
          <span className="absolute flex items-center" style={{ left: 31, top: 24, gap: 13 }}>
            <BarsGlyph height={29} color="#DCA358" />
            <span style={{ fontFamily: ref.serif, color: '#FFFFFF', fontSize: 18.5, fontWeight: 600, letterSpacing: '0.09em', lineHeight: 1 }}>COMMODEX</span>
          </span>
          <button onClick={onClose} title="Close" className="absolute transition-colors" style={{ right: 24, top: 28, color: '#A6A5A9' }}
            onMouseEnter={e => (e.currentTarget.style.color = ref.ink)}
            onMouseLeave={e => (e.currentTarget.style.color = '#A6A5A9')}>
            <RefIcon name="close" size={20} stroke={1.7} />
          </button>

          {blocks.map((b, i) => b.kind === 'label' ? (
            <span key={i} className="absolute uppercase" style={{ left: 30, top: b.top, fontSize: 11, fontWeight: 600, letterSpacing: '0.14em', color: ref.gold, lineHeight: 1 }}>{b.text}</span>
          ) : (
            <button key={i} onClick={b.act} className="absolute text-left flex items-center transition-colors"
              style={{
                left: 16, top: b.top, width: 320, height: 34, borderRadius: 8, padding: '0 14px', gap: 15,
                background: b.route && b.route === current ? 'rgba(238,183,101,0.10)' : 'transparent',
                boxShadow: b.route && b.route === current ? `inset 3px 0 0 ${ref.gold}` : 'none',
              }}
              onMouseEnter={e => { if (b.route !== current) e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
              onMouseLeave={e => { if (b.route !== current) e.currentTarget.style.background = 'transparent' }}>
              <span style={{ color: b.route && b.route === current ? ref.gold : '#A6A5A9', display: 'flex' }}><RefIcon name={b.icon} size={18} stroke={1.5} /></span>
              <span style={{ fontSize: 15, color: b.route && b.route === current ? ref.gold : '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap' }}>{b.label}</span>
            </button>
          ))}

          {state && quickCard(qa1Top, 'calendar', 'Next Event', nextEvent ? nextEvent.title : 'No scheduled events ahead',
            nextEvent ? nextEvent.when : '—', ref.gold, () => pick('day'))}
          {state && quickCard(qa2Top, 'trend', 'Open Positions', `${posCount} position${posCount === 1 ? '' : 's'}`,
            `${openPnl >= 0 ? '+' : '−'}$${Math.round(Math.abs(openPnl)).toLocaleString('en-US')}`, openPnl >= 0 ? '#52BD82' : '#E0564C', () => pick('stats'))}

          <span className="absolute" style={{ left: 26, top: divTop, width: 300, height: 1, background: 'rgba(255,255,255,0.08)' }} />
          <button onClick={() => { onClose(); onExit() }} className="absolute text-left flex items-center transition-colors"
            style={{ left: 16, top: homeTop, width: 320, height: 34, borderRadius: 8, padding: '0 14px', gap: 15 }}
            onMouseEnter={e => (e.currentTarget.style.background = 'rgba(255,255,255,0.04)')}
            onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
            <span style={{ color: '#A6A5A9', display: 'flex' }}><RefIcon name="home" size={18} stroke={1.5} /></span>
            <span style={{ fontSize: 15, color: '#D3D2D2', lineHeight: 1 }}>Back to Home</span>
          </button>
        </div>
      </motion.div>
    </>
  )
}

export default function TopBar({ onNav, current, onExit, onHub, onMode }) {
  const { state } = useStore()
  const city = CITIES[state.cityId]
  const era = getEra(state.era)
  const rank = rankById(state.rank)
  const next = nextRankAfter(state.rank)
  const prog = cohortProgress(state)
  const pnl = currentPnL(state)
  const equity = totalEquity(state)
  const eRet = (equity - state.initialCash) / state.initialCash

  const unlocked = getUnlockedFeatures(state)
  const visibleNav = CAREER_NAV.filter(item => unlocked.has(item.key))
  const menuItems = visibleNav.filter(item => !PRIMARY_ROUTES.includes(item.key))

  const [menuOpen, setMenuOpen] = useState(false)
  const [chevOpen, setChevOpen] = useState(false)
  const initials = (state.name || 'T').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const navBtn = (label, route) => {
    const active = current === route
    return (
      <button key={label} onClick={() => onNav(route)}
        className="relative transition-colors"
        style={{ fontFamily: ref.sans, fontSize: 15.5, lineHeight: 1, color: active ? '#F2C778' : '#A6A5A9', fontWeight: active ? 500 : 400, paddingBottom: 4 }}
        onMouseEnter={e => { if (!active) e.currentTarget.style.color = ref.ink }}
        onMouseLeave={e => { if (!active) e.currentTarget.style.color = '#A6A5A9' }}>
        {label}
        {active && <span className="absolute left-1/2 -translate-x-1/2" style={{ bottom: -14, width: 57, height: 3, background: '#F2C778', borderRadius: 1.5 }} />}
      </button>
    )
  }

  return (
    <div className="hidden lg:block" style={{ background: ref.bg }}>
      {/* ── Deck 1 — reference global nav ─────────────────────────────── */}
      <div className="mx-auto flex items-center" style={{ maxWidth: 1448, height: 74, padding: '0 31px' }}>
        <div className="relative">
          <button onClick={() => setMenuOpen(o => !o)} title="Menu" className="flex flex-col" style={{ gap: 5.5, padding: 6, margin: -6 }}>
            {[0, 1, 2].map(i => <span key={i} style={{ width: 23, height: 2, background: '#A6A5A9', borderRadius: 1 }} />)}
          </button>
          {menuOpen && <NavDrawer current={current} onNav={onNav} onExit={onExit} onHub={onHub} onMode={onMode} onClose={() => setMenuOpen(false)} />}
        </div>

        <span className="flex items-center" style={{ gap: 13, marginLeft: 25 }}>
          <BarsGlyph height={29} color="#DCA358" />
          <span style={{ fontFamily: ref.serif, color: '#FFFFFF', fontSize: 18.5, fontWeight: 600, letterSpacing: '0.09em', lineHeight: 1 }}>
            COMMODEX
          </span>
        </span>

        <div className="flex-1" />

        <div className="flex items-center" style={{ gap: 45 }}>
          <button onClick={onExit} className="transition-colors"
            style={{ fontFamily: ref.sans, fontSize: 15.5, lineHeight: 1, color: '#A6A5A9' }}
            onMouseEnter={e => (e.currentTarget.style.color = ref.ink)}
            onMouseLeave={e => (e.currentTarget.style.color = '#A6A5A9')}>
            Career Mode
          </button>
          <button onClick={onHub || onExit} className="transition-colors"
            style={{ fontFamily: ref.sans, fontSize: 15.5, lineHeight: 1, color: '#A6A5A9' }}
            onMouseEnter={e => (e.currentTarget.style.color = ref.ink)}
            onMouseLeave={e => (e.currentTarget.style.color = '#A6A5A9')}>
            Hub
          </button>
          {NAV_ROUTES.map(n => navBtn(n.label, n.route))}
        </div>

        <div className="flex-1" />

        <div className="flex items-center" style={{ gap: 27 }}>
          <button onClick={onExit} title="Home" style={{ color: '#A6A5A9' }}>
            <RefIcon name="home" size={24} stroke={1.5} />
          </button>
          <button onClick={() => { if (unlocked.has('intel')) onNav('intel') }} title="Desk intel" className="relative"
            style={{ color: '#A6A5A9', opacity: unlocked.has('intel') ? 1 : 0.35, cursor: unlocked.has('intel') ? 'pointer' : 'default' }}>
            <RefIcon name="bell" size={26} stroke={1.5} />
            {unlocked.has('intel') && <span className="absolute rounded-full" style={{ top: -1, right: -3, width: 8, height: 8, background: ref.gold }} />}
          </button>
          <button onClick={() => onNav('me')} title="Your career"
            className="rounded-full flex items-center justify-center"
            style={{ width: 43, height: 43, border: `1px solid ${ref.goldDim}` }}>
            <span style={{ fontFamily: ref.serif, fontWeight: 600, fontSize: 18.5, letterSpacing: '0.02em', color: ref.gold, lineHeight: 1 }}>{initials}</span>
          </button>
          <div className="relative">
            <button onClick={() => setChevOpen(o => !o)} title="More" style={{ color: '#A6A5A9', display: 'flex' }}>
              <RefIcon name="chevron-down" size={15} stroke={1.8} />
            </button>
            {chevOpen && (
              <div style={{ position: 'absolute', right: 0 }}>
                <NavMenu items={menuItems} current={current} onPick={onNav} onExit={onExit} onClose={() => setChevOpen(false)} />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Deck 2 — gameplay status strip ────────────────────────────── */}
      <div style={{ borderBottom: era ? `2px solid ${era.accent}` : `1px solid rgba(255,255,255,0.10)` }}>
        <div className="mx-auto flex items-center gap-4 flex-wrap" style={{ maxWidth: 1448, padding: '7px 31px 9px' }}>
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full" style={{ background: city.tint, boxShadow: `0 0 10px ${city.tint}` }} />
            <span className="text-[13px] font-medium" style={{ color: ref.ink }}>{city.name}</span>
            <span className="text-[11px] mono" style={{ color: ink.faint }}>{state.calendar?.label || `Day ${state.dayIndex}`}</span>
          </div>
          {era && (
            <span className="flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] uppercase tracking-wider"
              style={{ borderColor: era.accent, color: era.accent, background: `${era.accent}10` }} title={era.vibe}>
              <span>{era.icon}</span>{era.name}
            </span>
          )}
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider" style={{ color: ref.gold, border: `1px solid ${gold.edge}` }}>{rank.label}</span>
            <div className="w-24 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.10)' }} title={prog.label}>
              <div className="h-full" style={{ width: `${prog.fraction * 100}%`, background: ref.gold }} />
            </div>
            {next && <span className="text-[11px]" style={{ color: ink.faint }}>→ {next.label}</span>}
            {FIRMS[state.firmId] && (
              <span className="text-[11px] hidden xl:flex items-center gap-1.5" style={{ color: ink.faint }}>
                · {FIRMS[state.firmId].shortName}
                <MarketOpenBadge cityId={state.cityId} />
              </span>
            )}
          </div>
          <div className="flex-1" />
          <div className="hidden md:flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-wider" style={{ color: ink.faint }}>Energy</span>
            <div className="w-28 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.10)' }}>
              <div className="h-full bg-gradient-to-r from-loss via-yellow-400 to-profit" style={{ width: `${state.energy}%` }} />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className={`mono text-[15px] ${pnlColour(equity - state.initialCash)}`}>{fmtUSD(equity, { decimals: 0 })}</span>
            <span className={`mono text-[11px] ${pnlColour(equity - state.initialCash)}`}>{fmtPct(eRet)} · open {fmtUSD(pnl, { sign: true, decimals: 0 })}</span>
            {(state.personalWealth || 0) > 0 && (
              <span className="text-[10px] tabular-nums mono" style={{ color: gold.warm }} title="Accumulated bonus + life wealth (separate from book equity)">
                W {fmtUSD(state.personalWealth, { decimals: 0 })}
              </span>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
