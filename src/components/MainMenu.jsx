// MainMenu.jsx — Home, per design/references/00_Home.png (strict spec).
//
// Every position below is measured from the 1448×1086 reference PNG by
// pixel scan (glyph-run extents, border lines, colour samples), then
// converted to CSS `top`/`left` using the browser's own font metrics
// (cap-top offset within a line-height:1 box). The header + hero live on
// a fixed-height 536px relative canvas so the card grid lands exactly at
// the reference row; grid (444) + gap (30) + footer add up to 1086.
//
// hero.jpg is a 1:1 crop of the reference (origin x616 y120, 830×410) so
// it is placed at natural size, never scaled.
//
// Dynamic copy is real game state: player first name, most recent save's
// year/city/rank, and the next scheduled market event from the loaded save.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  BarsGlyph, Eyebrow, GoldLink, IconButton, BrandMark, ModeCard, ref,
} from './shared/RefKit.jsx'
import { useAuth } from '../state/authContext.jsx'
import { sfx } from '../utils/sound.js'
import { listSlots, loadSlot } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'
import { eventsFiringOn } from '../state/calendar.js'
import { motion as mo } from '../styles/tokens.js'

const TRADING_DAYS_PER_YEAR = 252

// Next scheduled market event for the save. Saves persisted after this fix
// ships already carry a correct state.calendar.upcoming (built once per
// day advance); older saves fall back to a direct probe.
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

// ─── Header profile monogram — 52px ring per the reference ─────────────────
function Monogram({ name, onClick }) {
  const initials = (name || 'T').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      title="Your profile"
      className="rounded-full flex items-center justify-center"
      style={{ width: 52, height: 52, border: `1px solid ${ref.goldDim}`, background: 'transparent' }}
    >
      <span style={{ fontFamily: ref.serif, fontWeight: 600, fontSize: 23, letterSpacing: '0.02em', color: ref.gold, lineHeight: 1 }}>
        {initials}
      </span>
    </button>
  )
}

// ─── Settings popover ───────────────────────────────────────────────────────
function SettingsMenu({ onEditProfile, signOut }) {
  const [open, setOpen] = useState(false)
  const [muted, setMuted] = useState(() => sfx.isMuted())
  const item = 'w-full text-left px-4 py-2.5 text-[13px] transition-colors'
  return (
    <div className="relative">
      <IconButton icon="gear" title="Settings" onClick={() => setOpen(o => !o)} />
      {open && (
        <>
          <button className="fixed inset-0 z-40" style={{ cursor: 'default' }} onClick={() => setOpen(false)} aria-label="Close menu" />
          <div className="absolute right-0 mt-2 z-50 rounded-xl overflow-hidden" style={{ width: 190, background: ref.card, border: `1px solid ${ref.border}`, boxShadow: '0 20px 60px rgba(0,0,0,0.55)' }}>
            <button className={item} style={{ color: ref.body }} onClick={() => { setOpen(false); onEditProfile && onEditProfile() }}
              onMouseEnter={e => (e.currentTarget.style.background = ref.bg)} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              Edit profile
            </button>
            <button className={item} style={{ color: ref.body }} onClick={() => { sfx.toggleMuted(); setMuted(sfx.isMuted()) }}
              onMouseEnter={e => (e.currentTarget.style.background = ref.bg)} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              Sound: {muted ? 'off' : 'on'}
            </button>
            <div style={{ height: 1, background: ref.rule }} />
            <button className={item} style={{ color: ref.faint }} onClick={() => { setOpen(false); signOut && signOut() }}
              onMouseEnter={e => (e.currentTarget.style.background = ref.bg)} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              Sign out
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default function MainMenu({
  profile,
  onEditProfile,
  onCareerHub,
  onContinueCareer,  // (slotIndex) => void — straight back into a save
  onLeagues,
  onCompetitions,
  onMail,
  onGuidedTour,
}) {
  const { user, signOut } = useAuth()

  // Most recently played save + its full state (for the next-event line).
  const recent = useMemo(() => {
    const slots = listSlots().filter(Boolean)
    if (!slots.length) return null
    const summary = slots.reduce((a, b) => ((b.lastPlayed || 0) > (a.lastPlayed || 0) ? b : a))
    let save = null
    try { save = loadSlot(summary.slot) } catch { /* summary-only fallback */ }
    return { summary, save }
  }, [])

  const summary = recent?.summary || null
  const recentRank = summary ? rankById(summary.rank) : null
  const recentCity = summary ? CITIES[summary.cityId] : null
  const careerYear = summary ? Math.floor((summary.daysPlayed || 0) / TRADING_DAYS_PER_YEAR) + 1 : 0
  const nextEvent = useMemo(() => (recent?.save ? nextScheduledEvent(recent.save) : null), [recent])
  const firstName = (profile?.name || user?.email || 'Trader').split(/[ @]/)[0]

  return (
    <div className="min-h-screen flex flex-col items-center" style={{ background: ref.bg }}>
      <div className="w-full max-w-[1448px] flex-1 flex flex-col">

        {/* ── Header + hero canvas (fixed 536px, reference coordinates) ── */}
        <section className="relative" style={{ height: 536 }}>
          {/* Cinematic photograph — 1:1 crop of the reference, natural size */}
          <motion.img
            {...mo.fadeIn}
            src="/home/hero.jpg"
            alt=""
            className="hidden lg:block absolute pointer-events-none"
            style={{
              left: 616, top: 120, width: 830, height: 410,
              // Feather the photo into the page ground on every edge except
              // the right (it runs to the viewport edge in the reference).
              WebkitMaskImage: 'linear-gradient(to right, transparent 0, #000 110px), linear-gradient(to bottom, transparent 0, #000 64px), linear-gradient(to top, transparent 0, #000 56px)',
              WebkitMaskComposite: 'source-in',
              maskImage: 'linear-gradient(to right, transparent 0, #000 110px), linear-gradient(to bottom, transparent 0, #000 64px), linear-gradient(to top, transparent 0, #000 56px)',
              maskComposite: 'intersect',
            }}
          />

          {/* Brand — glyph top y35, wordmark cap-top y79 */}
          {/* Reference brand block sits 1.5px left of true centre; glyph top y36 */}
          <div className="absolute" style={{ top: 36, left: '50%', transform: 'translateX(calc(-50% - 1.5px))' }}>
            <BrandMark />
          </div>

          {/* Bell · monogram · gear — centres y≈52, gear right edge x1393 */}
          <div className="absolute flex items-center" style={{ top: 51.5, right: 53.5, transform: 'translateY(-50%)', gap: 27 }}>
            {onMail && <IconButton icon="bell" title="Notifications" dot onClick={onMail} />}
            {profile && <Monogram name={profile.name} onClick={onEditProfile} />}
            <SettingsMenu onEditProfile={onEditProfile} signOut={signOut} />
          </div>

          {/* Hero copy — each block placed by measured cap-top */}
          <motion.div {...mo.fadeUp} className="absolute inset-0 pointer-events-none">
            <h1 className="absolute" style={{ top: 162.5, left: 99.5, fontFamily: ref.serif, color: ref.ink, fontSize: 60, fontWeight: 600, letterSpacing: '-0.0365em', lineHeight: 1, whiteSpace: 'nowrap' }}>
              Welcome back, {firstName}
            </h1>
            <p className="absolute" style={{ top: 248.5, left: 106, color: ref.body, fontSize: 20, letterSpacing: '0.024em', lineHeight: 1, whiteSpace: 'nowrap' }}>
              The market moves. So do you.
            </p>

            <Eyebrow style={{ position: 'absolute', top: 317.5, left: 100 }}>
              {summary ? 'Continue your career' : 'Start your career'}
            </Eyebrow>
            <div className="absolute" style={{ top: 351, left: 101, fontFamily: ref.serif, color: ref.ink, fontSize: 35, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
              {summary ? `Year ${careerYear} · ${recentCity?.name || 'The desk'}` : 'Your first seat on the desk'}
            </div>
            <div className="absolute" style={{ top: 407.5, left: 100.5, color: ref.body, fontSize: 18, lineHeight: 1, whiteSpace: 'nowrap' }}>
              {summary
                ? (nextEvent ? `Next decision: ${nextEvent.title}` : `${recentRank?.label || 'Trader'} · pick up where you left off`)
                : 'Build a trading career, one decision at a time.'}
            </div>
            {/* One click straight back to the desk. Previously this routed
                to the Career Hub, so "Continue career" didn't continue
                anything — it opened a save picker the player then had to
                click through. Managing saves lives on the Career Mode card
                below; this is the fast path back into the most recent one. */}
            {(summary ? onContinueCareer : onCareerHub) && (
              <div className="absolute pointer-events-auto flex" style={{ top: 462.5, left: 101 }}>
                <GoldLink onClick={() => (summary ? onContinueCareer(summary.slot) : onCareerHub())}>
                  {summary ? 'Continue career' : 'Start career'}
                </GoldLink>
              </div>
            )}
          </motion.div>
        </section>

        {/* ── Mode cards — row x49..1399, y536..980, 22px gaps ─────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3" style={{ gridTemplateColumns: '443fr 418fr 444fr', gap: 22, padding: '0 50px 0 49px' }}>
          {/* Card art is extracted 1:1 from the reference (each interior
              region), so it renders unscaled with no scrim on top. */}
          {/* With the hero handling "continue", this card is the deliberate
              route to save management — the only place that should ask the
              player which career they mean. */}
          {onCareerHub && (
            <ModeCard title="Career Mode" cta={summary ? 'Manage careers' : 'Enter Career Mode'} delay={0.05}
              lines={summary ? ['Your saves, your seats.', 'Start, switch or retire a career.'] : ["The trader's path.", 'One decision at a time.']}
              photo="/home/career.jpg" scrim={false} onClick={onCareerHub} />
          )}
          {onLeagues && (
            <ModeCard title="Leagues" cta="Enter Leagues" delay={0.1}
              lines={['Private leagues with friends.', 'Invite, create, climb.']}
              photo="/home/leagues.jpg" scrim={false} padLeft={38} onClick={onLeagues} />
          )}
          {onCompetitions && (
            <ModeCard title="Competitions" cta="Enter Competitions" delay={0.15}
              lines={['Official contests.', 'Everyone trades the same book.']}
              photo="/home/competitions.jpg" scrim={false} padLeft={36} onClick={onCompetitions} />
          )}
        </div>

        <div className="flex-1" />

        {/* ── Footer — rule y1010, 16px copy baseline y1050 ─────────────── */}
        <footer style={{ margin: '30px 50px 0 49px', borderTop: `2px solid ${ref.rule}` }}>
          <div className="flex items-start justify-between" style={{ paddingTop: 24.5, paddingBottom: 33, color: ref.faint, fontSize: 16, lineHeight: 1 }}>
            <span style={{ marginLeft: 1.5 }}>All markets. Real data. Real decisions.</span>
            <span className="flex items-center" style={{ gap: 20, marginRight: 12 }}>
              Built for traders.
              {/* Fixed-height wrapper: the 27px glyph must not stretch the
                  footer's 16px line box (it would add a page scrollbar). */}
              {onGuidedTour ? (
                <button onClick={() => { sfx.click(); onGuidedTour() }} title="Guided tour" className="flex items-center justify-center" style={{ height: 16, overflow: 'visible', transform: 'translateY(-2.5px)' }}><BarsGlyph height={27} /></button>
              ) : (
                <span className="flex items-center justify-center" style={{ height: 16, overflow: 'visible', transform: 'translateY(-2.5px)' }}><BarsGlyph height={27} /></span>
              )}
            </span>
          </div>
        </footer>
      </div>
    </div>
  )
}
