// CareerHub.jsx — Career Mode hub, per design/references/01_Career_Hub.png
// (strict spec, 1448×1086).
//
// Every position below is measured from the reference PNG by pixel scan
// (glyph runs, border lines, separators, colour samples), then converted
// to CSS top/left with the browser's font metrics — same pipeline as the
// Home rebuild in MainMenu.jsx. The nav + hero live on a fixed 474px
// canvas; the three info cards (474..797), the Portfolio Pulse band
// (815..993) and the footer add up to 1086.
//
// career-hub-hero.jpg is a 1:1 crop of the reference (origin x560 y92,
// 888×378), placed at natural size with feathered edges.
//
// All copy is real game state from the most recent save: year/desk/firm,
// the next scheduled event, rank objectives (state.rankObjectives),
// standing and book numbers. Placeholder-free where the engine has data;
// graceful defaults where a fresh profile has no save yet.

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { NavDrawer } from './TopBar.jsx'
import CareerSlotPicker from './CareerSlotPicker.jsx'
import { sfx } from '../utils/sound.js'
import { listSlots, loadSlot, deleteSlot, totalEquity, MAX_CAREER_SLOTS } from '../state/store.jsx'
import { rankById, RANKS } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'
import { firmById, deskLabelForFirm } from '../data/firms.js'
import { eventsFiringOn } from '../state/calendar.js'
import { motion as mo } from '../styles/tokens.js'

const TRADING_DAYS_PER_YEAR = 252

// Reference-local palette (sampled from 01_Career_Hub.png)
const hub = {
  navItem: '#A6A5A9',      // inactive nav items
  activeGold: '#F2C778',   // active nav item + underline
  heroSub: '#DDD9D6',      // "Next event:" line
  metaGray: '#9B9BA0',     // meta row text
  quiet: '#A9A9AE',        // "Advance to event"
  dayLabel: '#A4A2A7',     // MON..FRI
  dayName: '#F3F2EB',      // schedule entry names
  dayTime: '#8B8B8B',      // schedule times
  titleWhite: '#FFFFFF',   // card section titles
  objTitle: '#EFEFEB',     // serif item titles
  objSub: '#A7A9AA',       // item sublines
  fraction: '#C4C4C0',     // 2/3 fractions
  value: '#D6D3D4',        // standing values
  xp: '#979899',           // XP line
  pulseLabel: '#B2B5B7',   // tile labels
  pulseSub: '#8B8C91',     // tile sublines
  green: '#52BD82',        // weekly P&L
  track: '#454140',        // progress-bar track
  rule: 'rgba(255,255,255,0.12)',
}

// Next scheduled market event for the save. Saves persisted after this
// fix ship already carry a correct state.calendar.upcoming (built once
// per day advance); older saves fall back to a direct probe.
function nextScheduledEvent(save) {
  if (save?.dayIndex == null) return null
  const upcoming = save.calendar?.upcoming
  if (Array.isArray(upcoming)) {
    const found = upcoming.find(u => u.daysAway >= 1)
    return found ? { title: found.title } : null
  }
  for (let offset = 1; offset <= 31; offset++) {
    const evs = eventsFiringOn(save, save.dayIndex + offset)
    if (evs.length) return evs[0]
  }
  return null
}

function formatTimeAgo(timestamp) {
  if (!timestamp) return null
  const diff = Date.now() - timestamp
  const mins = Math.floor(diff / 60_000)
  const hours = Math.floor(diff / 3_600_000)
  const days = Math.floor(diff / 86_400_000)
  if (days > 1) return `${days} days ago`
  if (days === 1) return 'Yesterday'
  if (hours >= 1) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  if (mins >= 1) return mins === 1 ? '1 min ago' : `${mins} mins ago`
  return 'Just now'
}

// Objective sublines per engine objective type (titles come from the engine).
const OBJECTIVE_SUBS = {
  thesis_count: 'Close trades with a stated thesis.',
  win_rate: 'Keep your hit rate above the bar.',
  no_breach: 'Stay inside MD risk limits.',
  hold_days: 'Show conviction across days.',
  spread_count: 'Open a two-leg spread position.',
  hire_analyst: 'Build out your own desk.',
  city_arc: 'Complete a city story arc.',
}
const OBJECTIVE_ICONS = { thesis_count: 'doc', win_rate: 'trend', no_breach: 'shield', hold_days: 'pie', spread_count: 'trend', hire_analyst: 'people', city_arc: 'globe' }

// Gold text link with trailing arrow, no underline (hub style).
function HubLink({ children, onClick, size = 16, gap = 11, arrow = 26, style = {} }) {
  return (
    <button onClick={() => { sfx.click(); onClick && onClick() }}
      className="group inline-flex items-center pointer-events-auto"
      style={{ color: ref.gold, fontSize: size, fontFamily: ref.sans, gap, lineHeight: 1, ...style }}>
      <span>{children}</span>
      <span className="transition-transform group-hover:translate-x-1 flex items-center" style={{ height: size, overflow: 'visible' }}>
        <RefIcon name="arrow" size={arrow} stroke={1.7} />
      </span>
    </button>
  )
}

// Tracked small-caps card section title ("THIS WEEK").
function CardTitle({ children, top, left }) {
  return (
    <div className="absolute" style={{ top, left, fontFamily: ref.sans, fontSize: 13, fontWeight: 600, letterSpacing: '0.12em', textTransform: 'uppercase', color: hub.titleWhite, lineHeight: 1 }}>
      {children}
    </div>
  )
}

// Thin gold ring with an icon centred inside (objectives + pulse tiles).
function IconRing({ size, icon, iconSize, stroke = 1.5, style = {} }) {
  return (
    <div className="absolute rounded-full flex items-center justify-center"
      style={{ width: size, height: size, border: `${stroke}px solid #E8AF62`, color: ref.gold, ...style }}>
      <RefIcon name={icon} size={iconSize} stroke={1.5} />
    </div>
  )
}

// Gold progress bar on a warm-dark track.
function Bar({ top, left, width, frac, h = 3 }) {
  return (
    <div className="absolute" style={{ top, left, width, height: h, background: hub.track, borderRadius: h }}>
      <div style={{ width: `${Math.round(Math.min(1, Math.max(0, frac)) * 100)}%`, height: h, background: ref.gold, borderRadius: h }} />
    </div>
  )
}

export default function CareerHub({
  profile,
  onBack,
  onNewCareer,     // (slotIndex) => void
  onCustomCareer,  // (slotIndex) => void
  onLoadSlot,      // (slotIndex, route?) => void — route deep-links the entry screen
  onMode,          // (viewKey) => void — 'online-competitive' | 'competitions'
  onMail,          // () => void — notifications, same destination as Home's bell
  onProfile,       // () => void — trader profile, same destination as Home's monogram
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [showSlots, setShowSlots] = useState(false)
  // Most recent save + full state (objectives, book, standing).
  const recent = useMemo(() => {
    const slots = listSlots()
    const filled = slots.map((s, i) => ({ s, i })).filter(x => x.s)
    if (!filled.length) return null
    const top = filled.reduce((a, b) => ((b.s.lastPlayed || 0) > (a.s.lastPlayed || 0) ? b : a))
    let save = null
    try { save = loadSlot(top.i) } catch { /* summary-only fallback */ }
    return { summary: top.s, slot: top.i, save }
  }, [])

  const save = recent?.save || null
  const summary = recent?.summary || null
  const firstEmpty = useMemo(() => listSlots().findIndex(s => !s), [])

  const rank = rankById(summary?.rank || 'intern')
  const firm = firmById(save?.firmId || 'sterling')
  const city = CITIES[summary?.cityId] || null
  const careerYear = summary ? Math.floor((summary.daysPlayed || 0) / TRADING_DAYS_PER_YEAR) + 1 : 1
  const deskLabel = deskLabelForFirm(save?.firmId || firm?.id)
  const nextEvent = useMemo(() => (save ? nextScheduledEvent(save) : null), [save])

  // Level + XP from stats vs the next rank's stat gates.
  const statSum = save ? Object.values(save.stats || {}).reduce((a, b) => a + (b || 0), 0) : 0
  const level = Math.max(1, Math.floor(statSum / 10))
  const nextRank = RANKS.find(r => r.tier === (rank?.tier ?? 0) + 1) || null
  const nextGate = nextRank ? Object.values(nextRank.min || {}).reduce((a, b) => a + (b || 0), 0) : statSum
  const xp = statSum * 10
  const xpMax = Math.max(xp, nextGate * 10) || 10

  // Objectives — real engine list when present, reference defaults otherwise.
  const objectives = useMemo(() => {
    const os = save?.rankObjectives?.objectives
    if (Array.isArray(os) && os.length) {
      return os.slice(0, 3).map(o => ({
        icon: OBJECTIVE_ICONS[o.type] || 'doc',
        title: o.text,
        sub: OBJECTIVE_SUBS[o.type] || 'Progress logged daily.',
        cur: o.type === 'no_breach' ? (o.current === 0 ? 1 : 0) : Math.min(o.current || 0, o.target || 1),
        max: o.type === 'no_breach' ? 1 : (o.target || 1),
      }))
    }
    return [
      { icon: 'doc', title: 'Prepare for the next event', sub: 'Read the brief before the open.', cur: 0, max: 3 },
      { icon: 'trend', title: 'Manage daily risk', sub: 'Keep your book inside desk limits.', cur: 0, max: 5 },
      { icon: 'people', title: 'Meet the desk', sub: 'Introduce yourself to the MD.', cur: 0, max: 2 },
    ]
  }, [save])

  const objectivesDone = objectives.reduce((a, o) => a + o.cur / (o.max || 1), 0)
  const eligibilityPct = Math.round((objectivesDone / (objectives.length || 1)) * 100)
  const reputation = save?.reputation ?? 0
  const breaches = save?.mdBreachCount || 0
  const riskTrust = breaches === 0 ? 'Good' : breaches <= 2 ? 'Watch' : 'Strained'

  // Portfolio pulse numbers.
  const cash = save?.cash ?? 50_000
  // Total equity, not bare cash — OPEN_POSITION never moves cash, so a
  // book with open positions understates/overstates equity by the whole
  // unrealized P&L if the tile reads cash alone.
  const equity = save ? totalEquity(save) : cash
  const positions = save?.positions || []
  const exposure = positions.reduce((a, p) => a + Math.abs(p.notional ?? (p.qty || 0) * (p.entryPrice || 0)), 0)
  const bookSize = save?.bookSize || rank?.bookSize || 10_000
  const equityHist = save?.equityHistory || []
  const weekAgo = equityHist.length > 5 ? equityHist[equityHist.length - 6].equity : cash
  const weeklyPnl = equityHist.length ? (equityHist[equityHist.length - 1].equity - weekAgo) : 0
  const weeklyPct = weekAgo ? (weeklyPnl / weekAgo) * 100 : 0
  const exposurePctOfLimit = bookSize ? Math.round((exposure / (bookSize * (rank?.maxLeverage || 1))) * 100) : 0
  const riskUsage = Math.min(99, exposurePctOfLimit)
  const fmtMoney = (n) => `$${Math.round(Math.abs(n)).toLocaleString('en-US')}`
  const fmtExposure = (n) => n >= 1e6 ? `$${(n / 1e6).toFixed(1)}M` : fmtMoney(n)

  // THIS WEEK strip — reference cadence with the real active weekday and
  // the real next scheduled event in the event slot. Calendar dayOfWeek is
  // 0=Sun..6=Sat; the strip only models Mon–Fri, so weekends highlight none.
  const dow = save?.calendar?.dayOfWeek
  const todayIdx = (dow >= 1 && dow <= 5) ? dow - 1 : -1
  const week = [
    { day: 'MON', name: 'Brief', time: '09:00', icon: 'doc' },
    { day: 'TUE', name: 'Routine Day', time: '10:00', icon: 'trend' },
    { day: 'WED', name: 'Mentor', time: '11:30', icon: 'people' },
    { day: 'THU', name: nextEvent ? nextEvent.title.split(' ').slice(0, 2).join(' ') : 'Markets', time: '14:00', icon: 'globe' },
    { day: 'FRI', name: 'Review', time: '16:00', icon: 'pie' },
  ]

  // `play` enters the career; `enter(route)` enters it at a specific
  // destination so the info-card links land where their label promises
  // instead of all dropping the player on the day screen.
  const play = () => { sfx.click(); recent ? onLoadSlot(recent.slot) : onNewCareer(firstEmpty === -1 ? 0 : firstEmpty) }
  const enter = (route) => { sfx.click(); recent ? onLoadSlot(recent.slot, route) : onNewCareer(firstEmpty === -1 ? 0 : firstEmpty) }
  // Secondary hero action. Previously "Advance to event", which ran exactly
  // the same code as `play` — now it opens save management, the thing this
  // screen is actually for once Home owns "continue".
  const advance = () => {
    sfx.click()
    if (recent) setShowSlots(true)
    else if (onCustomCareer) onCustomCareer(firstEmpty === -1 ? 0 : firstEmpty)
  }
  const initials = (profile?.name || save?.name || 'T').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()

  // Column centres + separators of the week strip (card-relative, measured).
  const colCenters = [56.5, 145, 233, 317, 403]
  const colSeps = [95, 194.5, 271.5, 363]
  // Objective row anchors (card-relative): title cap-tops + ring centres.
  const objRows = [{ title: 74, ring: 87 }, { title: 141, ring: 155 }, { title: 209, ring: 222.5 }]
  // Pulse tiles: ring centre x, text left (band-relative).
  const tiles = [
    { ring: 70, text: 129, label: 'Portfolio equity', num: fmtMoney(equity), sub: 'Total equity', icon: 'wallet', color: hub.titleWhite },
    { ring: 440, text: 499, label: 'Weekly P&L', num: `${weeklyPnl >= 0 ? '+' : '−'}${fmtMoney(weeklyPnl)}`, sub: `${weeklyPnl >= 0 ? '+' : ''}${weeklyPct.toFixed(1)}%`, icon: 'trend', color: weeklyPnl >= 0 ? hub.green : '#E06C6C' },
    { ring: 753, text: 812, label: 'Open exposure', num: fmtExposure(exposure), sub: `${exposurePctOfLimit}% of limit`, icon: 'pie', color: hub.titleWhite },
    { ring: 1085, text: 1144, label: 'Risk usage', num: `${riskUsage}%`, sub: 'VaR within limit', icon: 'shield', color: hub.titleWhite },
  ]

  // Each destination enters the career at its own route. These all called
  // `play` before, which loads the save with no route and therefore always
  // landed on the day screen — so every item in this nav went to Desk.
  const navItems = [
    { label: 'Career Mode', left: 448, onClick: onBack },
    { label: 'Hub', left: 578, active: true },
    { label: 'Desk', left: 653, onClick: () => enter('day') },
    { label: 'Markets', left: 730, onClick: () => enter('markets') },
    { label: 'Career', left: 822, onClick: () => enter('me') },
    { label: 'Record', left: 907, onClick: () => enter('stats') },
  ]

  return (
    <div className="min-h-screen flex flex-col items-center" style={{ background: ref.bg }}>
      {menuOpen && (
        <NavDrawer current="hub" onExit={onBack} onMode={onMode} onSwitchSave={() => { setMenuOpen(false); setShowSlots(true) }} onClose={() => setMenuOpen(false)} />
      )}
      {showSlots && (
        <CareerSlotPicker
          onClose={() => setShowSlots(false)}
          onLoadSlot={(i) => { setShowSlots(false); onLoadSlot(i) }}
          onNewCareer={(i) => { setShowSlots(false); onNewCareer(i) }}
          onCustomCareer={onCustomCareer ? (i) => { setShowSlots(false); onCustomCareer(i) } : undefined}
        />
      )}
      <div className="w-full max-w-[1448px] flex-1 flex flex-col">

        {/* ── Nav + hero canvas (fixed 474px, reference coordinates) ───── */}
        <section className="relative" style={{ height: 474 }}>
          {/* Cinematic refinery photograph — 1:1 crop of the reference */}
          <motion.img
            {...mo.fadeIn}
            src="/home/career-hub-hero.jpg"
            alt=""
            className="hidden lg:block absolute pointer-events-none"
            style={{
              left: 560, top: 92, width: 888, height: 378,
              WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 90px), linear-gradient(to bottom, transparent 0, #000 44px), linear-gradient(to top, transparent 0, #000 40px)',
              WebkitMaskComposite: 'source-in',
              maskImage: 'linear-gradient(to right, transparent 0, #000 90px), linear-gradient(to bottom, transparent 0, #000 44px), linear-gradient(to top, transparent 0, #000 40px)',
              maskComposite: 'intersect',
            }}
          />

          {/* Hamburger — three 23×2 lines, pitch 7.5, at x31 centre y46 */}
          <button onClick={() => { sfx.click(); setMenuOpen(true) }} title="Menu"
            className="absolute flex flex-col" style={{ left: 31, top: 37, gap: 5.5, padding: 4, margin: -4 }}>
            {[0, 1, 2].map(i => <span key={i} style={{ width: 23, height: 2, background: hub.navItem, borderRadius: 1 }} />)}
          </button>

          {/* Brand — glyph x87 y31 (h29), wordmark cap-top y40 */}
          <span className="absolute" style={{ left: 87, top: 31 }}><BarsGlyph height={29} color="#DCA358" /></span>
          <div className="absolute" style={{ left: 119.5, top: 36.3, fontFamily: ref.serif, color: '#FFFFFF', fontSize: 18.5, fontWeight: 600, letterSpacing: '0.09em', lineHeight: 1 }}>
            COMMODEX
          </div>

          {/* Centre nav — items at measured lefts, cap-top y41 */}
          {navItems.map(item => (
            <button key={item.label}
              onClick={() => { if (!item.active && item.onClick) { sfx.click(); item.onClick() } }}
              className="absolute transition-colors"
              style={{ left: item.left, top: 38.7, fontFamily: ref.sans, fontSize: 15.5, lineHeight: 1, color: item.active ? hub.activeGold : hub.navItem, fontWeight: item.active ? 500 : 400 }}
              onMouseEnter={e => { if (!item.active) e.currentTarget.style.color = ref.ink }}
              onMouseLeave={e => { if (!item.active) e.currentTarget.style.color = hub.navItem }}>
              {item.label}
            </button>
          ))}
          {/* Active underline — x563..619, y67, 3px */}
          <span className="absolute" style={{ left: 563, top: 67, width: 57, height: 3, background: hub.activeGold, borderRadius: 1.5 }} />

          {/* Right cluster — home / bell+dot / AM ring / chevron */}
          <button onClick={() => { sfx.click(); onBack && onBack() }} title="Home"
            className="absolute" style={{ left: 1231, top: 33, color: hub.navItem }}>
            <RefIcon name="home" size={24} stroke={1.5} />
          </button>
          {/* These three were decorative <span>s — they looked like the live
              controls they mirror on Home and in the in-game top bar, but
              nothing happened on click. Now wired to the same destinations. */}
          <button onClick={() => { sfx.click(); onMail && onMail() }} title="Notifications"
            className="absolute transition-colors" style={{ left: 1290, top: 31, color: hub.navItem }}
            onMouseEnter={e => (e.currentTarget.style.color = ref.ink)}
            onMouseLeave={e => (e.currentTarget.style.color = hub.navItem)}>
            <RefIcon name="bell" size={26} stroke={1.5} />
            <span className="absolute rounded-full" style={{ top: -1, right: -3, width: 8, height: 8, background: ref.gold }} />
          </button>
          <button onClick={() => { sfx.click(); onProfile && onProfile() }} title="Your profile"
            className="absolute rounded-full flex items-center justify-center transition-colors"
            style={{ left: 1343, top: 24, width: 43, height: 43, border: `1px solid ${ref.goldDim}` }}
            onMouseEnter={e => (e.currentTarget.style.borderColor = ref.gold)}
            onMouseLeave={e => (e.currentTarget.style.borderColor = ref.goldDim)}>
            <span style={{ fontFamily: ref.serif, fontWeight: 600, fontSize: 18.5, letterSpacing: '0.02em', color: ref.gold, lineHeight: 1 }}>{initials}</span>
          </button>
          <button onClick={() => { sfx.click(); setMenuOpen(true) }} title="Menu"
            className="absolute transition-colors" style={{ left: 1399, top: 39, color: hub.navItem }}
            onMouseEnter={e => (e.currentTarget.style.color = ref.ink)}
            onMouseLeave={e => (e.currentTarget.style.color = hub.navItem)}>
            <RefIcon name="chevron-down" size={15} stroke={1.8} />
          </button>

          {/* Hero copy — measured cap-tops */}
          <motion.div {...mo.fadeUp} className="absolute inset-0 pointer-events-none">
            <div className="absolute" style={{ top: 157.5, left: 100, fontFamily: ref.sans, fontSize: 14, fontWeight: 600, letterSpacing: '0.085em', textTransform: 'uppercase', color: ref.gold, lineHeight: 1 }}>
              {summary ? 'Your active career' : 'Start your career'}
            </div>
            <h1 className="absolute" style={{ top: 187.4, left: 103.5, fontFamily: ref.serif, color: '#FFFFFF', fontSize: 46, fontWeight: 600, letterSpacing: '-0.001em', lineHeight: 1, whiteSpace: 'nowrap' }}>
              {summary ? `Year ${careerYear} · ${deskLabel}` : 'Your first seat on the desk'}
            </h1>
            <div className="absolute" style={{ top: 259.4, left: 103.5, color: hub.heroSub, fontSize: 19, letterSpacing: '-0.008em', lineHeight: 1, whiteSpace: 'nowrap' }}>
              {summary
                ? (nextEvent ? `Next event: ${nextEvent.title}` : `${rank?.label || 'Trader'} · pick up where you left off`)
                : 'Build a trading career, one decision at a time.'}
            </div>
            <div className="absolute flex items-center" style={{ top: 305.5, left: 103, color: hub.metaGray, fontSize: 13.5, letterSpacing: '0.035em', lineHeight: 1, gap: 17, whiteSpace: 'nowrap' }}>
              <span>{city?.name || 'London'}</span>
              <span style={{ color: ref.gold, fontSize: 12 }}>•</span>
              <span>{firm?.name || 'Sterling Trading Group'}</span>
              <span style={{ color: ref.gold, fontSize: 12 }}>•</span>
              <span>{rank?.label || 'Trader'}</span>
              <span style={{ color: ref.gold, fontSize: 12 }}>•</span>
              <span>Level {level}</span>
            </div>

            {/* Long gold arrow — x102..172, centreline y362 */}
            <svg className="absolute" style={{ left: 102, top: 356 }} width="71" height="12" viewBox="0 0 71 12" fill="none" stroke={ref.gold} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M1 6h68M64 1.5 69.5 6 64 10.5" />
            </svg>

            <div className="absolute pointer-events-auto flex" style={{ top: 390.5, left: 103 }}>
              <HubLink onClick={play} size={18} gap={11} arrow={26}>{summary ? 'Play next event' : 'Start career'}</HubLink>
            </div>
            <button onClick={advance}
              className="absolute pointer-events-auto"
              style={{ top: 391.5, left: 322, fontFamily: ref.sans, fontSize: 15.5, letterSpacing: '0.02em', color: hub.quiet, lineHeight: 1, borderBottom: `1px solid rgba(255,255,255,0.28)`, paddingBottom: 7 }}>
              {summary ? 'Manage careers' : 'Customise run'}
            </button>
          </motion.div>
        </section>

        {/* ── Info cards — x55..1390, y474..797, gaps 17 ────────────────── */}
        <div className="grid" style={{ gridTemplateColumns: '458fr 445fr 398fr', gap: 17, margin: '0 58px 0 55px' }}>

          {/* THIS WEEK */}
          <motion.div {...mo.fadeUp} transition={{ ...mo.fadeUp.transition, delay: 0.05 }} className="relative" style={{ height: 323, borderRadius: 12, background: ref.card, border: `1px solid ${ref.border}` }}>
            <CardTitle top={31} left={29}>This week</CardTitle>
            {colSeps.map(x => <span key={x} className="absolute" style={{ left: x, top: 76, width: 1, height: 140, background: hub.rule }} />)}
            {week.map((w, i) => {
              const active = i === todayIdx
              const c = active ? ref.gold : null
              return (
                <React.Fragment key={w.day}>
                  <div className="absolute -translate-x-1/2 text-center" style={{ left: colCenters[i], top: 80.2, fontSize: 12, fontWeight: 500, letterSpacing: '0.02em', color: c || hub.dayLabel, lineHeight: 1 }}>{w.day}</div>
                  <div className="absolute -translate-x-1/2 text-center" style={{ left: colCenters[i], top: 117.1, fontSize: 13, fontWeight: 500, color: c || hub.dayName, lineHeight: 1, whiteSpace: 'nowrap' }}>{w.name}</div>
                  <div className="absolute -translate-x-1/2 text-center" style={{ left: colCenters[i], top: 144.1, fontSize: 13, color: c || hub.dayTime, lineHeight: 1 }}>{w.time}</div>
                  <span className="absolute -translate-x-1/2" style={{ left: colCenters[i], top: 185, color: c || hub.dayLabel }}><RefIcon name={w.icon} size={24} stroke={1.5} /></span>
                  {active && <span className="absolute -translate-x-1/2" style={{ left: colCenters[i], top: 246, width: 51, height: 2, background: ref.gold }} />}
                </React.Fragment>
              )
            })}
            <div className="absolute" style={{ left: 0, right: 0, top: 269, height: 1, background: hub.rule }} />
            <div className="absolute" style={{ left: 28, top: 286, fontSize: 13.5, color: hub.dayTime, lineHeight: 1 }}>All times in {city?.name || 'London'} time</div>
            <div className="absolute flex" style={{ right: 30, top: 282 }}>
              <HubLink onClick={() => enter('weekly')} size={16} gap={10} arrow={24}>Weekly calendar</HubLink>
            </div>
          </motion.div>

          {/* CURRENT OBJECTIVES */}
          <motion.div {...mo.fadeUp} transition={{ ...mo.fadeUp.transition, delay: 0.1 }} className="relative" style={{ height: 323, borderRadius: 12, background: ref.card, border: `1px solid ${ref.border}` }}>
            <CardTitle top={31} left={31}>Current objectives</CardTitle>
            {objectives.map((o, i) => (
              <React.Fragment key={i}>
                <IconRing size={42} icon={o.icon} iconSize={18} style={{ left: 29, top: objRows[i].ring - 21 }} />
                <div className="absolute" style={{ left: 115, top: objRows[i].title - 3.7, fontFamily: ref.serif, fontSize: 17, fontWeight: 500, color: hub.objTitle, lineHeight: 1, whiteSpace: 'nowrap' }}>{o.title}</div>
                <div className="absolute" style={{ left: 115, top: objRows[i].title + 22.8, fontSize: 15, color: hub.objSub, lineHeight: 1, whiteSpace: 'nowrap' }}>{o.sub}</div>
                <div className="absolute text-right" style={{ right: 29, top: objRows[i].title - 2.1, fontSize: 14, color: hub.fraction, lineHeight: 1 }}>{o.cur}/{o.max}</div>
                <Bar top={objRows[i].title + 25} left={342} width={76} frac={o.cur / (o.max || 1)} />
              </React.Fragment>
            ))}
            <div className="absolute flex" style={{ left: 30, top: 285 }}>
              <HubLink onClick={() => enter('me')} size={16} gap={10} arrow={24}>View all objectives</HubLink>
            </div>
          </motion.div>

          {/* CAREER STANDING */}
          <motion.div {...mo.fadeUp} transition={{ ...mo.fadeUp.transition, delay: 0.15 }} className="relative" style={{ height: 323, borderRadius: 12, background: ref.card, border: `1px solid ${ref.border}` }}>
            <CardTitle top={31} left={31}>Career standing</CardTitle>
            <div className="absolute" style={{ left: 32, top: 66, fontFamily: ref.serif, fontSize: 20, fontWeight: 500, color: hub.objTitle, lineHeight: 1, whiteSpace: 'nowrap' }}>
              Level {level} <span style={{ color: ref.gold }}>·</span> {rank?.label || 'Trader'}
            </div>
            <div className="absolute" style={{ left: 32, top: 100, fontSize: 14, color: hub.xp, lineHeight: 1 }}>
              {xp.toLocaleString('en-US')} / {xpMax.toLocaleString('en-US')} XP
            </div>
            <Bar top={126} left={30} width={335} frac={xp / xpMax} />
            {[
              { label: 'Promotion eligibility', value: `${eligibilityPct}%` },
              { label: `${firm?.specialtyLabel || 'Desk'} reputation`, value: `${reputation} / 20` },
              { label: 'Risk trust', value: riskTrust, gold: riskTrust === 'Good' },
            ].map((r, i) => (
              <React.Fragment key={r.label}>
                <div className="absolute" style={{ left: 32, top: 161.6 + i * 34.5, fontSize: 16, color: hub.navItem, lineHeight: 1 }}>{r.label}</div>
                <div className="absolute text-right" style={{ right: 33, top: 161.6 + i * 34.5, fontSize: 16, color: r.gold ? ref.gold : hub.value, lineHeight: 1 }}>{r.value}</div>
              </React.Fragment>
            ))}
            <div className="absolute flex" style={{ left: 31, top: 285 }}>
              <HubLink onClick={() => enter('me')} size={16} gap={10} arrow={24}>View career progression</HubLink>
            </div>
          </motion.div>
        </div>

        {/* ── Portfolio Pulse band — x55..1390, y815..993 ───────────────── */}
        <motion.div {...mo.fadeUp} transition={{ ...mo.fadeUp.transition, delay: 0.2 }} className="relative" style={{ height: 178, borderRadius: 12, background: ref.card, border: `1px solid ${ref.border}`, margin: '18px 58px 0 55px' }}>
          <CardTitle top={25} left={29}>Portfolio pulse</CardTitle>
          {[346, 662, 992].map(x => <span key={x} className="absolute" style={{ left: x, top: 65, width: 1, height: 80, background: hub.rule }} />)}
          {tiles.map(t => (
            <React.Fragment key={t.label}>
              <IconRing size={62} icon={t.icon} iconSize={27} stroke={2} style={{ left: t.ring - 31, top: 70 }} />
              <div className="absolute" style={{ left: t.text, top: 72.2, fontSize: 12, fontWeight: 600, letterSpacing: '0.07em', textTransform: 'uppercase', color: hub.pulseLabel, lineHeight: 1 }}>{t.label}</div>
              <div className="absolute" style={{ left: t.text, top: 91.2, fontFamily: ref.serif, fontSize: 28, fontWeight: 500, color: t.color, lineHeight: 1, whiteSpace: 'nowrap' }}>{t.num}</div>
              <div className="absolute" style={{ left: t.text, top: 130.5, fontSize: 15, color: hub.pulseSub, lineHeight: 1, whiteSpace: 'nowrap' }}>{t.sub}</div>
            </React.Fragment>
          ))}
        </motion.div>

        <div className="flex-1" />

        {/* ── Footer — flanking rules y1042, glyph + centred copy ───────── */}
        {/* The footer sat flush under the Portfolio Pulse band with only the
            page's own bottom padding beneath it, so the rule and strapline
            read as cramped against the card above and the viewport edge
            below. Given room on both sides now. */}
        <footer className="flex items-center" style={{ margin: '56px 58px 0 55px', paddingBottom: 64 }}>
          <span className="flex-1" style={{ height: 1, background: hub.rule }} />
          <span className="flex items-center justify-center" style={{ height: 16, overflow: 'visible', margin: '0 23px' }}>
            <BarsGlyph height={20} />
          </span>
          <span style={{ fontSize: 16, color: ref.faint, lineHeight: 1, marginRight: 24 }}>All markets. Real data. Real decisions.</span>
          <span className="flex-1" style={{ height: 1, background: hub.rule }} />
        </footer>
      </div>
    </div>
  )
}
