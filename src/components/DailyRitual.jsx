// DailyRitual.jsx — Meta F6: The Daily Ritual
//
// Today-anchored landing surface. Replaces MainMenu as the default
// post-login screen but still surfaces every mode door directly so
// the player never has to click through a generic menu first.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st, cls,
} from '../styles/tokens.js'
import CharacterAvatar from './shared/CharacterAvatar.jsx'
import { getStreak } from '../utils/dailyStreak.js'
import { getTodayContest, getTodayResult } from '../engine/dailyContest.js'
import { readEarnedBadges, BADGES } from '../engine/leagueBadges.js'
import { sfx } from '../utils/sound.js'

// Catalysts keyed by day-of-week + commodity-class so the line feels
// less random and more like a real morning brief. Each tuple is
// (commodity-class, catalyst-text). Day-of-week + seed picks one.
const CATALYSTS_BY_CLASS = {
  energy: [
    'OPEC+ statement at 14:00 — energy desks pre-positioned long.',
    'EIA inventory release at 15:30 BST. Crude balance is the read.',
    'Refinery maintenance window in the Gulf — gasoline crack widening.',
    'Permian shut-ins fading; supply chatter into next month\'s contract.',
  ],
  metals: [
    'LME inventory release at noon — copper tight, zinc not.',
    'Yields cratered overnight; flight-to-safety bid in metals.',
    'Chile mine workers vote tonight — copper supply tail risk.',
    'Earnings from a mega-cap miner; copper screens watched.',
  ],
  softs: [
    'Brazil weather forecast tail-risk — softs implied vol bid.',
    'CONAB safra estimate due — sugar and soy in focus.',
    'West African cocoa harvest tracker — premiums softening.',
    'Vietnam coffee export quota leak; arabica reacting.',
  ],
  macro: [
    'Fed minutes drop after market close — gold tape watched.',
    'Geopolitical headline risk; energy + grains both bid.',
    'USD index above 105 — pressure on the broad commodity complex.',
    'BoE statement at noon; metals bid into the print.',
  ],
}

function todaysCatalyst(seed, firmPool) {
  // Pick a class based on firmPool composition.
  const energySet = ['CRUDE','BRENT','NATGAS','GASOLINE','HEATING_OIL','COAL']
  const metalsSet = ['GOLD','SILVER','COPPER','PLATINUM','PALLADIUM','NICKEL','ZINC','ALUMINIUM','IRON_ORE']
  const softsSet  = ['COCOA','COFFEE','SUGAR','COTTON','PALM_OIL']
  const counts = { energy: 0, metals: 0, softs: 0, macro: 0 }
  ;(firmPool || []).forEach(id => {
    if (energySet.includes(id)) counts.energy++
    else if (metalsSet.includes(id)) counts.metals++
    else if (softsSet.includes(id)) counts.softs++
    else counts.macro++
  })
  const cls = Object.entries(counts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'macro'
  const pool = CATALYSTS_BY_CLASS[cls] || CATALYSTS_BY_CLASS.macro
  // Use seed + day-of-week for variation.
  const dow = new Date().getDay()
  return pool[Math.abs(seed + dow) % pool.length]
}

function ModeDoor({ title, blurb, accent, onClick, delay }) {
  return (
    <motion.button
      onClick={() => { sfx.click(); onClick && onClick() }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      className="text-left rounded-2xl p-5 transition-all duration-300 flex flex-col gap-1.5 h-full"
      style={{
        background: surface.raised,
        border: `1px solid ${accent}55`,
        boxShadow: `0 12px 32px -22px ${accent}33`,
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = accent + 'AA'
        e.currentTarget.style.boxShadow = `0 14px 36px -16px ${accent}55`
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = accent + '55'
        e.currentTarget.style.boxShadow = `0 12px 32px -22px ${accent}33`
      }}
    >
      <div
        style={{
          fontFamily: type_.serif,
          color: accent,
          fontSize: 'clamp(1.3rem, 3vw, 1.55rem)',
          fontWeight: 500,
          lineHeight: 1.1,
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </div>
      <div style={{ color: ink.body, fontSize: 13, lineHeight: 1.45 }}>
        {blurb}
      </div>
      <div className="mt-auto pt-2" style={{ color: accent, fontSize: 11, fontWeight: 500, opacity: 0.75, fontFamily: type_.mono, letterSpacing: '0.06em' }}>
        Enter →
      </div>
    </motion.button>
  )
}

export default function DailyRitual({
  profile, onPlayContest, onAllModes, onProfile,
  onCareer, onTycoon, onOnline, onSociety, onHallOfFame, onWrapped,
}) {
  const streak = useMemo(() => getStreak(), [])
  const contest = useMemo(() => getTodayContest(), [])
  const result = useMemo(() => getTodayResult(), [])
  const catalyst = useMemo(() => todaysCatalyst(contest.seed, null), [contest.seed])
  const badges = useMemo(() => readEarnedBadges(), [])

  return (
    <div className={cls.page}>
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-10">
        {/* Brand bar + player chip */}
        <motion.div
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between mb-10"
        >
          <div
            style={{
              fontFamily: type_.serif,
              color: gold.base,
              fontSize: 'clamp(1.4rem, 3vw, 1.7rem)',
              fontWeight: 500,
              letterSpacing: '-0.01em',
              lineHeight: 1,
            }}
          >
            COmodex
          </div>
          {profile && (
            <button
              onClick={() => { sfx.click(); onProfile && onProfile() }}
              className="flex items-center gap-2.5 pl-2 pr-4 py-1.5 rounded-full transition-colors"
              style={{
                background: surface.raised,
                border: `1px solid ${surface.borderHi}`,
              }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
              onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
            >
              {profile.appearance ? (
                <CharacterAvatar appearance={profile.appearance} style={profile.style} size={32} />
              ) : (
                <div
                  className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    background: surface.deep,
                    border: `1px solid ${gold.edge}`,
                    color: gold.base,
                    fontFamily: type_.serif,
                    fontSize: 12,
                  }}
                >
                  {(profile.name || '·').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="text-left">
                <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 12, lineHeight: 1 }}>
                  {profile.name}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
                  <span className="flex items-center gap-1" style={{ color: gold.warm }}>
                    <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M12 2c1 3-2 4-2 7a2 2 0 0 0 4 0c2 2 3 4 3 6a5 5 0 0 1-10 0c0-4 3-6 5-13Z" />
                    </svg>
                    {streak.current}
                  </span>
                  {badges.length > 0 && (
                    <>
                      <span style={{ color: ink.ghost }}>·</span>
                      <span>{badges.length}/{BADGES.length} badges</span>
                    </>
                  )}
                </div>
              </div>
            </button>
          )}
        </motion.div>

        {/* Hero */}
        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div
            className="mb-2"
            style={{
              color: gold.warm,
              fontSize: 11,
              letterSpacing: '0.32em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            {new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
          <h1 style={{ color: gold.base, fontFamily: type_.serif, fontSize: 'clamp(2.6rem, 7vw, 3.8rem)', fontWeight: 500, lineHeight: 1.02, letterSpacing: '-0.02em' }}>
            Welcome back, {(profile?.name || 'Trader').split(' ')[0]}.
          </h1>
          <p className="mt-3 max-w-xl" style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}>
            One screen, one minute, every day. Pick where you want to spend the next session.
          </p>
        </motion.header>

        {/* Top row: catalyst (left) + daily contest (right) */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
            className="md:col-span-2 rounded-2xl px-6 py-5"
            style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}
          >
            <div className="flex items-center gap-1.5" style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono, marginBottom: 8 }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12a7 7 0 0 1 7-7" />
                <path d="M5 8a11 11 0 0 1 11 11" />
                <circle cx="6" cy="18" r="1.2" />
              </svg>
              Today's catalyst
            </div>
            <p style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 17, lineHeight: 1.4 }}>
              {catalyst}
            </p>
          </motion.div>

          <motion.button
            onClick={() => { sfx.click(); onPlayContest && onPlayContest() }}
            initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
            whileHover={{ y: -2 }}
            className="md:col-span-3 text-left rounded-2xl px-6 py-5"
            style={{
              background: `linear-gradient(135deg, ${gold.faint} 0%, ${surface.raised} 65%, ${surface.deep} 100%)`,
              border: `1px solid ${gold.edge}`,
              boxShadow: '0 16px 40px -22px rgba(200,168,75,0.30)',
            }}
          >
            <div className="flex items-baseline justify-between mb-1.5">
              <div style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono }}>
                Daily contest · Wordle for finance
              </div>
              <div className="text-[10px]" style={{ color: result ? st.profit : gold.warm, fontFamily: type_.mono, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                {result ? '✓ played' : 'Open'}
              </div>
            </div>
            <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 22, fontWeight: 500, marginBottom: 6, lineHeight: 1.1 }}>
              {contest.title}
            </div>
            <div style={{ color: ink.body, fontSize: 13, lineHeight: 1.5 }}>
              {result
                ? `You picked ${result.direction} ${result.pick}. ${result.pnl >= 0 ? '+' : ''}$${Math.abs(result.pnl).toLocaleString()}.`
                : contest.pitch}
            </div>
          </motion.button>
        </div>

        {/* The three mode doors */}
        <div className="mb-6">
          <div className="mb-3" style={{ color: gold.warm, fontSize: 10, letterSpacing: '0.24em', textTransform: 'uppercase', fontFamily: type_.mono }}>
            Where to next
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {onCareer && (
              <ModeDoor
                title="Career"
                blurb="The long-form trader life. One job, one city, a decade of decisions."
                accent={gold.base}
                onClick={onCareer}
                delay={0.15}
              />
            )}
            {onTycoon && (
              <ModeDoor
                title="Run a firm"
                blurb="Build a commodity desk. Hire traders. Watch the money tick."
                accent="#9F7AEA"
                onClick={onTycoon}
                delay={0.2}
              />
            )}
            {onOnline && (
              <ModeDoor
                title="Online"
                blurb="Leagues with your friends. Sponsored contests with real prizes."
                accent="#63B3ED"
                onClick={onOnline}
                delay={0.25}
              />
            )}
          </div>
        </div>

        {/* Secondary links */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.35 }}
          className="flex flex-wrap items-center gap-2 pt-2"
        >
          {onProfile     && <Pill onClick={onProfile}     label="Profile" />}
          {onSociety     && <Pill onClick={onSociety}     label="Society" />}
          {onHallOfFame  && <Pill onClick={onHallOfFame}  label="Hall of Fame" />}
          {onWrapped     && <Pill onClick={onWrapped}     label="Wrapped" />}
          {onAllModes    && <Pill onClick={onAllModes}    label="All modes" />}
        </motion.div>
      </div>
    </div>
  )
}

function Pill({ onClick, label }) {
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      className="px-3 py-1.5 rounded-full text-[11px] transition-colors"
      style={{
        background: surface.raised,
        color: gold.warm,
        border: `1px solid ${gold.edge}`,
        fontFamily: type_.mono,
        letterSpacing: '0.06em',
      }}
      onMouseEnter={e => { e.currentTarget.style.background = gold.faint }}
      onMouseLeave={e => { e.currentTarget.style.background = surface.raised }}
    >
      {label}
    </button>
  )
}
