// MainMenu.jsx — the Home screen.
//
// Centred editorial layout: brand bar, a hero (welcome + continue-career +
// signature art), three mode doors (Career / Leagues / Competitions), and a
// footer. Matches the COMMODEX home reference.
//
// Photographic art lives in /public/home/{hero,career,leagues,competitions}.jpg
// (see public/home/README.md). Each art slot has a gold-gradient fallback, so
// the page reads as premium even before the images are dropped in; when they
// exist, they render on top for a pixel-exact match.
//
// Every dynamic string is real. The "continue your career" block reads the
// most recently played save slot; a brand-new player sees a real start-state,
// not fabricated progress.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { HeroArt, CareerArt, LeaguesArt, CompetitionsArt } from './HomeArt.jsx'
import TraderMonogram from './shared/TraderMonogram.jsx'
import { useAuth } from '../state/authContext.jsx'
import { sfx } from '../utils/sound.js'
import { listSlots } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'
import {
  gold, surface, text as ink, type as type_, motion as mo,
} from '../styles/tokens.js'

const TRADING_DAYS_PER_YEAR = 252

// ─── Iconography — 24px, stroke-currentColor, matching the app idiom ────────
function Icon({ name, size = 18, stroke = 1.6 }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: stroke, strokeLinecap: 'round', strokeLinejoin: 'round' }
  switch (name) {
    case 'bars':  return <svg {...p}><path d="M6 16V9M12 19V5M18 16V11" /></svg>
    case 'bell':  return <svg {...p}><path d="M6 10a6 6 0 0 1 12 0c0 4.5 1.5 6 1.5 6h-15S6 14.5 6 10Z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
    case 'gear':  return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.3-2-3.4-2.3.7a7.6 7.6 0 0 0-1.7-1l-.4-2.4h-4l-.4 2.4a7.6 7.6 0 0 0-1.7 1l-2.3-.7-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.3 2 3.4 2.3-.7a7.6 7.6 0 0 0 1.7 1l.4 2.4h4l.4-2.4a7.6 7.6 0 0 0 1.7-1l2.3.7 2-3.4-2-1.3Z" /></svg>
    case 'arrow': return <svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    default: return null
  }
}

// ─── Art slot — gradient fallback with an optional photo layered on top ─────
function Art({ src, gradient, className = '', style = {}, children }) {
  const [ok, setOk] = useState(true)
  return (
    <div className={className} style={{ position: 'relative', overflow: 'hidden', background: gradient, ...style }}>
      {children}
      {src && ok && (
        <img src={src} alt="" onError={() => setOk(false)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      )}
    </div>
  )
}

const GRAD = {
  hero:         'radial-gradient(120% 90% at 78% 42%, rgba(200,168,75,0.34) 0%, rgba(120,92,30,0.16) 34%, rgba(10,14,26,0.9) 68%, #070A12 100%)',
  career:       'linear-gradient(180deg, rgba(38,52,74,0.55) 0%, rgba(14,18,30,0.85) 60%, #0A0E1A 100%)',
  leagues:      'radial-gradient(90% 80% at 50% 70%, rgba(58,110,150,0.4) 0%, rgba(20,40,64,0.5) 40%, #0A0E1A 100%)',
  competitions: 'radial-gradient(80% 90% at 50% 75%, rgba(200,168,75,0.42) 0%, rgba(120,88,28,0.22) 38%, #0A0E1A 100%)',
}

// ─── Mode door — full-bleed art with overlaid copy ──────────────────────────
function ModeCard({ title, lines, cta, photo, art, gradient, delay, onClick }) {
  return (
    <motion.button
      {...mo.fadeUp}
      transition={{ ...mo.fadeUp.transition, delay }}
      onClick={() => { sfx.click(); onClick && onClick() }}
      className="group relative text-left rounded-2xl overflow-hidden"
      style={{ minHeight: 430, border: `1px solid ${surface.border}` }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = surface.border)}
    >
      {/* Background art (SVG fallback → photo when present) */}
      <Art src={photo} gradient={gradient} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}>{art}</Art>
      {/* Legibility scrim */}
      <div className="absolute inset-0" style={{ background: 'linear-gradient(180deg, rgba(8,11,20,0.82) 0%, rgba(8,11,20,0.30) 40%, rgba(8,11,20,0.55) 78%, rgba(8,11,20,0.88) 100%)' }} />

      <div className="relative flex flex-col h-full p-7" style={{ minHeight: 430 }}>
        <div style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 26, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
          {title}
        </div>
        <div className="mt-3" style={{ width: 34, height: 2, background: gold.base }} />
        <div className="mt-4" style={{ color: ink.body, fontSize: 15, lineHeight: 1.5 }}>
          {lines.map((l, i) => <div key={i}>{l}</div>)}
        </div>
        <div className="flex-1" />
        <div className="flex items-center gap-2.5" style={{ color: gold.warm, fontSize: 14 }}>
          <span style={{ borderBottom: `1px solid ${gold.edge}`, paddingBottom: 3 }}>{cta}</span>
          <span className="transition-transform group-hover:translate-x-1"><Icon name="arrow" size={17} /></span>
        </div>
      </div>
    </motion.button>
  )
}

// ─── Settings popover ────────────────────────────────────────────────────────
function SettingsMenu({ onEditProfile, signOut }) {
  const [open, setOpen] = useState(false)
  const [muted, setMuted] = useState(() => sfx.isMuted())
  const item = 'w-full text-left px-4 py-2.5 text-[13px] transition-colors'
  return (
    <div className="relative">
      <button
        onClick={() => { sfx.click(); setOpen(o => !o) }}
        title="Settings"
        className="p-2.5 rounded-full transition-colors"
        style={{ color: ink.faint, background: surface.raised, border: `1px solid ${surface.border}` }}
        onMouseEnter={e => (e.currentTarget.style.color = ink.hi)}
        onMouseLeave={e => (e.currentTarget.style.color = ink.faint)}
      >
        <Icon name="gear" size={17} />
      </button>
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

  // Most recently played save — the real basis for the continue block.
  const recentSlot = useMemo(() => {
    const slots = listSlots().filter(Boolean)
    if (!slots.length) return null
    return slots.reduce((a, b) => ((b.lastPlayed || 0) > (a.lastPlayed || 0) ? b : a))
  }, [])
  const recentRank = recentSlot ? rankById(recentSlot.rank) : null
  const recentCity = recentSlot ? CITIES[recentSlot.cityId] : null
  const careerYear = recentSlot ? Math.floor((recentSlot.daysPlayed || 0) / TRADING_DAYS_PER_YEAR) + 1 : 0
  const firstName = (profile?.name || user?.email || 'Trader').split(/[ @]/)[0]

  return (
    <div className="min-h-screen flex flex-col" style={{ background: surface.deep }}>
      <div className="w-full max-w-[1400px] mx-auto px-6 sm:px-10 lg:px-14 flex-1 flex flex-col">

        {/* ── Brand bar ─────────────────────────────────────────────── */}
        <header className="relative flex items-center justify-center pt-7 pb-6">
          <div className="flex flex-col items-center gap-1.5">
            <span style={{ color: gold.base }}><Icon name="bars" size={22} stroke={2} /></span>
            <div style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 15, fontWeight: 600, letterSpacing: '0.34em', paddingLeft: '0.34em' }}>
              COMMODEX
            </div>
          </div>
          <div className="absolute right-0 flex items-center gap-3">
            {onMail && (
              <button onClick={() => { sfx.click(); onMail() }} title="Notifications" className="relative p-2.5 rounded-full transition-colors"
                style={{ color: ink.faint, background: surface.raised, border: `1px solid ${surface.border}` }}
                onMouseEnter={e => (e.currentTarget.style.color = ink.hi)} onMouseLeave={e => (e.currentTarget.style.color = ink.faint)}>
                <Icon name="bell" size={17} />
                <span className="absolute top-2 right-2.5 rounded-full" style={{ width: 6, height: 6, background: gold.base }} />
              </button>
            )}
            {profile && (
              <button onClick={() => { sfx.click(); onEditProfile && onEditProfile() }} title="Your profile" className="rounded-full">
                <TraderMonogram name={profile.name} size={40} ring />
              </button>
            )}
            <SettingsMenu onEditProfile={onEditProfile} signOut={signOut} />
          </div>
        </header>

        {/* ── Hero ──────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.05fr] gap-8 lg:gap-10 items-center pt-6 pb-10">
          <motion.div {...mo.fadeUp}>
            <h1 style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 'clamp(2.6rem, 5.2vw, 4rem)', fontWeight: 600, letterSpacing: '-0.015em', lineHeight: 1.02 }}>
              Welcome back, {firstName}
            </h1>
            <p className="mt-3" style={{ color: ink.muted, fontSize: 'clamp(1rem, 1.4vw, 1.15rem)' }}>
              The market moves. So do you.
            </p>

            <div className="mt-9">
              <div style={{ fontFamily: type_.mono, fontSize: 11, letterSpacing: '0.2em', textTransform: 'uppercase', color: gold.warm }}>
                {recentSlot ? 'Continue your career' : 'Start your career'}
              </div>
              <div className="mt-2.5" style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 'clamp(1.5rem, 2.4vw, 1.9rem)', fontWeight: 600 }}>
                {recentSlot ? `Year ${careerYear} · ${recentCity?.name || 'The desk'}` : 'Your first seat on the desk'}
              </div>
              <div className="mt-1.5" style={{ color: ink.muted, fontSize: 15 }}>
                {recentSlot
                  ? `${recentRank?.label || 'Trader'} · pick up where you left off`
                  : 'Build a trading career, one decision at a time.'}
              </div>
              {onCareerHub && (
                <button onClick={() => { sfx.click(); onCareerHub() }}
                  className="group mt-5 inline-flex items-center gap-2.5 transition-transform hover:translate-x-0.5"
                  style={{ color: gold.warm, fontSize: 15 }}>
                  <span style={{ borderBottom: `1px solid ${gold.edge}`, paddingBottom: 3 }}>
                    {recentSlot ? 'Continue career' : 'Start career'}
                  </span>
                  <span className="transition-transform group-hover:translate-x-1"><Icon name="arrow" size={18} /></span>
                </button>
              )}
            </div>
          </motion.div>

          <motion.div {...mo.fadeUp} transition={{ ...mo.fadeUp.transition, delay: 0.08 }}>
            <Art src="/home/hero.jpg" gradient={GRAD.hero}
              className="rounded-2xl w-full"
              style={{ aspectRatio: '16 / 10', border: `1px solid ${surface.border}` }}>
              <HeroArt />
            </Art>
          </motion.div>
        </div>

        {/* ── Mode doors ────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pb-8">
          {onCareerHub && (
            <ModeCard title="Career Mode" cta="Enter Career Mode" delay={0.05}
              lines={["The trader's path.", 'One decision at a time.']}
              photo="/home/career.jpg" art={<CareerArt />} gradient={GRAD.career} onClick={onCareerHub} />
          )}
          {onLeagues && (
            <ModeCard title="Leagues" cta="Enter Leagues" delay={0.1}
              lines={['Compete with your circle.', 'Climb the ranks.']}
              photo="/home/leagues.jpg" art={<LeaguesArt />} gradient={GRAD.leagues} onClick={onLeagues} />
          )}
          {onCompetitions && (
            <ModeCard title="Competitions" cta="Enter Competitions" delay={0.15}
              lines={['Real markets.', 'Real edge.']}
              photo="/home/competitions.jpg" art={<CompetitionsArt />} gradient={GRAD.competitions} onClick={onCompetitions} />
          )}
        </div>

        <div className="flex-1" />

        {/* ── Footer ────────────────────────────────────────────────── */}
        <footer className="flex items-center justify-between py-6 mt-2" style={{ borderTop: `1px solid ${surface.border}`, color: ink.faint, fontSize: 13 }}>
          <span>All markets. Real data. Real decisions.</span>
          <span className="flex items-center gap-2">
            Built for traders.
            {onGuidedTour ? (
              <button onClick={() => { sfx.click(); onGuidedTour() }} title="Guided tour" style={{ color: gold.base }}><Icon name="bars" size={16} /></button>
            ) : (
              <span style={{ color: gold.base }}><Icon name="bars" size={16} /></span>
            )}
          </span>
        </footer>
      </div>
    </div>
  )
}
