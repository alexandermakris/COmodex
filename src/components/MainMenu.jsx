// MainMenu.jsx — Home, per design/references/00_Home.png (strict spec).
//
// Structure: centred brand bar (bell / monogram / gear right), hero with
// welcome + continue-career copy on the left and the supplied cinematic
// photograph bleeding to the right edge, three photographic mode cards,
// and a bordered footer.
//
// Art assets live in /public/home/. hero.jpg is extracted directly from the
// approved reference; career.jpg / leagues.jpg / competitions.jpg are the
// supplied card photographs.
//
// Dynamic copy is real game state: player first name, most recent save's
// year/city/rank, and the next scheduled market event from the loaded save.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import TraderMonogram from './shared/TraderMonogram.jsx'
import {
  RefIcon, Eyebrow, GoldLink, IconButton, BrandMark, ModeCard,
} from './shared/RefKit.jsx'
import { useAuth } from '../state/authContext.jsx'
import { sfx } from '../utils/sound.js'
import { listSlots, loadSlot } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'
import { SCHEDULED_EVENTS } from '../engine/events.js'
import {
  gold, surface, text as ink, type as type_, motion as mo,
} from '../styles/tokens.js'

const TRADING_DAYS_PER_YEAR = 252

// Next scheduled market event for the save, scanned across the coming
// month of calendar days. Defensive: any predicate failure → null.
function nextScheduledEvent(save) {
  if (!save?.calendar?.day) return null
  const today = save.calendar.day
  for (let offset = 1; offset <= 31; offset++) {
    const day = ((today - 1 + offset) % 31) + 1
    for (const ev of SCHEDULED_EVENTS) {
      try {
        if (ev.fires({ ...save, calendar: { ...save.calendar, day } })) return ev
      } catch {
        // predicate needs state this stub lacks — skip it
      }
    }
  }
  return null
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
          <div className="absolute right-0 mt-2 z-50 rounded-xl overflow-hidden" style={{ width: 190, background: surface.raised, border: `1px solid ${surface.borderHi}`, boxShadow: '0 20px 60px rgba(0,0,0,0.55)' }}>
            <button className={item} style={{ color: ink.body }} onClick={() => { setOpen(false); onEditProfile && onEditProfile() }}
              onMouseEnter={e => (e.currentTarget.style.background = surface.deep)} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              Edit profile
            </button>
            <button className={item} style={{ color: ink.body }} onClick={() => { sfx.toggleMuted(); setMuted(sfx.isMuted()) }}
              onMouseEnter={e => (e.currentTarget.style.background = surface.deep)} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
              Sound: {muted ? 'off' : 'on'}
            </button>
            <div style={{ height: 1, background: surface.border }} />
            <button className={item} style={{ color: ink.muted }} onClick={() => { setOpen(false); signOut && signOut() }}
              onMouseEnter={e => (e.currentTarget.style.background = surface.deep)} onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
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
    <div className="min-h-screen flex flex-col" style={{ background: surface.deep }}>
      <div className="w-full max-w-[1448px] mx-auto flex-1 flex flex-col" style={{ paddingLeft: 52, paddingRight: 52 }}>

        {/* ── Brand bar ─────────────────────────────────────────────── */}
        <header className="relative flex items-center justify-center" style={{ paddingTop: 26, paddingBottom: 12 }}>
          <BrandMark />
          <div className="absolute right-0 flex items-center" style={{ gap: 14 }}>
            {onMail && <IconButton icon="bell" title="Notifications" dot onClick={onMail} />}
            {profile && (
              <button onClick={() => { sfx.click(); onEditProfile && onEditProfile() }} title="Your profile" className="rounded-full">
                <TraderMonogram name={profile.name} size={44} ring />
              </button>
            )}
            <SettingsMenu onEditProfile={onEditProfile} signOut={signOut} />
          </div>
        </header>

        {/* ── Hero ──────────────────────────────────────────────────── */}
        <section className="relative" style={{ minHeight: 456 }}>
          {/* Supplied cinematic art, bleeding to the page's right edge */}
          <motion.img
            {...mo.fadeIn}
            src="/home/hero.jpg"
            alt=""
            className="hidden lg:block absolute pointer-events-none"
            style={{ top: 0, right: -52, height: 456, maxWidth: '57vw', objectFit: 'cover', objectPosition: 'left center' }}
          />

          <motion.div {...mo.fadeUp} className="relative" style={{ paddingTop: 48, paddingLeft: 48, maxWidth: 780 }}>
            <h1 style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 66, fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.08 }}>
              Welcome back, {firstName}
            </h1>
            <p style={{ color: ink.muted, fontSize: 18, marginTop: 14 }}>
              The market moves. So do you.
            </p>

            <div style={{ marginTop: 40 }}>
              <Eyebrow>{summary ? 'Continue your career' : 'Start your career'}</Eyebrow>
              <div style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 35, fontWeight: 600, marginTop: 14 }}>
                {summary ? `Year ${careerYear} · ${recentCity?.name || 'The desk'}` : 'Your first seat on the desk'}
              </div>
              <div style={{ color: ink.muted, fontSize: 16.5, marginTop: 10 }}>
                {summary
                  ? (nextEvent ? `Next decision: ${nextEvent.title}` : `${recentRank?.label || 'Trader'} · pick up where you left off`)
                  : 'Build a trading career, one decision at a time.'}
              </div>
              {onCareerHub && (
                <div style={{ marginTop: 26 }}>
                  <GoldLink onClick={onCareerHub}>{summary ? 'Continue career' : 'Start career'}</GoldLink>
                </div>
              )}
            </div>
          </motion.div>
        </section>

        {/* ── Mode cards ────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3" style={{ gap: 22, paddingTop: 12, paddingBottom: 12 }}>
          {onCareerHub && (
            <ModeCard title="Career Mode" cta="Enter Career Mode" delay={0.05}
              lines={["The trader's path.", 'One decision at a time.']}
              photo="/home/career.jpg" photoStyle={{ objectPosition: 'center 62%', transform: 'scale(1.07)', transformOrigin: '50% 72%' }} onClick={onCareerHub} />
          )}
          {onLeagues && (
            <ModeCard title="Leagues" cta="Enter Leagues" delay={0.1}
              lines={['Compete with your circle.', 'Climb the ranks.']}
              photo="/home/leagues.jpg" photoStyle={{ objectPosition: 'center 28%' }} onClick={onLeagues} />
          )}
          {onCompetitions && (
            <ModeCard title="Competitions" cta="Enter Competitions" delay={0.15}
              lines={['Real markets.', 'Real edge.']}
              photo="/home/competitions.jpg" photoStyle={{ objectPosition: '55% 85%' }} onClick={onCompetitions} />
          )}
        </div>

        <div className="flex-1" />

        {/* ── Footer ────────────────────────────────────────────────── */}
        <footer className="flex items-center justify-between" style={{ borderTop: `1px solid ${surface.border}`, padding: '14px 0 14px', color: ink.faint, fontSize: 14 }}>
          <span>All markets. Real data. Real decisions.</span>
          <span className="flex items-center" style={{ gap: 10 }}>
            Built for traders.
            {onGuidedTour ? (
              <button onClick={() => { sfx.click(); onGuidedTour() }} title="Guided tour" style={{ color: gold.base }}><RefIcon name="bars" size={16} /></button>
            ) : (
              <span style={{ color: gold.base }}><RefIcon name="bars" size={16} /></span>
            )}
          </span>
        </footer>
      </div>
    </div>
  )
}
