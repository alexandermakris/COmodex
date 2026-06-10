// MainMenu.jsx
// Three doors:
//   1. Run a Firm      — Tycoon mode (build a desk, hire, watch money tick)
//   2. Career Mode     — the long-form solo career
//   3. Online Competitive Mode — leagues + sponsored competitions (real players)
//
// The "Online Competitive Mode" door is the merger of the old Leagues
// (formerly inside CareerHub) + Competitions (formerly its own top-level
// mode). See docs/ONLINE_COMPETITIVE_SPEC.md.

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import CharacterAvatar from './shared/CharacterAvatar.jsx'
import TraderTierBadge from './shared/TraderTierBadge.jsx'
import { useAuth } from '../state/authContext.jsx'
import { loadLifetimeMeta, unlockedBadgeIds } from '../modes/competitions/competitionMeta.js'
import { getStreak } from '../utils/dailyStreak.js'
import { sfx } from '../utils/sound.js'
import { readEarnedBadges, BADGES } from '../engine/leagueBadges.js'
import {
  gold, surface, text as ink, type as type_, cls, motion as mo,
} from '../styles/tokens.js'

function SurfaceLink({ onClick, label }) {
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

function DoorCard({ title, blurb, cta, onClick, accent = false, hue = gold.base, delay = 0 }) {
  return (
    <motion.button
      onClick={() => { sfx.click(); onClick && onClick() }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3, scale: 1.005 }}
      whileTap={{ scale: 0.995 }}
      className="text-left rounded-2xl p-7 sm:p-8 transition-all duration-300 flex flex-col gap-3"
      style={{
        background: accent
          ? `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 100%)`
          : surface.raised,
        border: `1px solid ${accent ? hue + '66' : surface.borderHi}`,
        boxShadow: accent
          ? `0 16px 40px -20px ${hue}33, 0 1px 0 0 rgba(255,255,255,0.025) inset`
          : '0 1px 0 0 rgba(255,255,255,0.02) inset',
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = hue + 'AA'
        e.currentTarget.style.boxShadow = `0 18px 44px -16px ${hue}44, 0 1px 0 0 rgba(255,255,255,0.025) inset`
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = accent ? hue + '66' : surface.borderHi
        e.currentTarget.style.boxShadow = accent
          ? `0 16px 40px -20px ${hue}33, 0 1px 0 0 rgba(255,255,255,0.025) inset`
          : '0 1px 0 0 rgba(255,255,255,0.02) inset'
      }}
    >
      <div
        style={{
          fontFamily: type_.serif,
          color: hue,
          fontSize: 'clamp(1.7rem, 4vw, 2rem)',
          fontWeight: 500,
          lineHeight: 1.1,
          letterSpacing: '-0.01em',
        }}
      >
        {title}
      </div>
      <div style={{ color: ink.body, fontSize: 14, lineHeight: 1.55 }}>
        {blurb}
      </div>
      <div
        className="mt-3"
        style={{
          color: hue,
          fontSize: 12,
          fontWeight: 500,
          opacity: 0.8,
        }}
      >
        {cta}
      </div>
    </motion.button>
  )
}

export default function MainMenu({
  profile,
  onEditProfile,
  onTycoon,
  onCareerHub,
  onOnlineCompetitive,
  onProfile,
  onMail,
  onWrapped,
  onRecap,
  onSociety,
  onHallOfFame,
  onDaily,
}) {
  const { user, signOut } = useAuth()
  const compLifetime = loadLifetimeMeta()
  const badgeCount = unlockedBadgeIds(compLifetime).length
  // Re-read on mount — App.jsx pings on this view, so by the time we
  // render the streak has already been advanced for the day.
  const [streak, setStreak] = useState(() => getStreak())
  useEffect(() => { setStreak(getStreak()) }, [])
  const [muted, setMuted] = useState(() => sfx.isMuted())
  const [badges, setBadges] = useState(() => readEarnedBadges())
  useEffect(() => { setBadges(readEarnedBadges()) }, [])

  return (
    <div className={cls.page + ' flex flex-col items-center px-5 sm:px-8 py-10'}>
      {/* Brand wordmark */}
      <motion.div {...mo.fadeUp} className="mt-8 text-center mb-2">
        <div
          style={{
            fontFamily: type_.serif,
            color: gold.base,
            fontSize: 'clamp(2.4rem, 6vw, 3.4rem)',
            fontWeight: 500,
            letterSpacing: '-0.02em',
            lineHeight: 1,
          }}
        >
          COmodex
        </div>
        <div
          className="mt-2"
          style={{
            color: gold.warm,
            fontSize: 11,
            letterSpacing: '0.36em',
            textTransform: 'uppercase',
            fontWeight: 500,
          }}
        >
          Commodity trading
        </div>
      </motion.div>

      {/* Player chip */}
      {profile && (
        <motion.button
          {...mo.fadeUp}
          transition={{ ...mo.fadeUp.transition, delay: 0.08 }}
          onClick={onEditProfile}
          whileHover={{ y: -1 }}
          className="mt-9 mb-14 group flex items-center gap-3 pl-3 pr-5 py-2 rounded-full transition-colors"
          style={{
            background: surface.raised,
            border: `1px solid ${surface.borderHi}`,
          }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
          onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
          title="Edit profile"
        >
          {profile.appearance ? (
            <CharacterAvatar appearance={profile.appearance} style={profile.style} size={48} />
          ) : (
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{
                background: surface.deep,
                border: `1px solid ${gold.edge}`,
                color: gold.base,
                fontFamily: type_.serif,
                fontSize: 15,
              }}
            >
              {(profile.name || '·').slice(0, 2).toUpperCase()}
            </div>
          )}
          <div className="text-left">
            <div style={{ color: ink.hi, fontSize: 14, fontFamily: type_.serif, fontWeight: 500, lineHeight: 1.1 }}>
              {profile.name}
            </div>
            <div style={{ color: ink.faint, fontSize: 11, marginTop: 2 }}>
              {profile.traderType || 'Trader'} · OVR {profile.overallRating || '—'}
              {badgeCount > 0 && (
                <>
                  <span className="mx-1.5" style={{ color: surface.borderHi }}>·</span>
                  <span style={{ color: gold.warm }}>{badgeCount}/8 badges</span>
                </>
              )}
              {badges.length > 0 && (
                <>
                  <span className="mx-1.5" style={{ color: surface.borderHi }}>·</span>
                  <span style={{ color: gold.warm }} title="League badges">
                    {badges.length}/{BADGES.length} badges
                  </span>
                </>
              )}
            </div>
          </div>
          <div className="ml-1"><TraderTierBadge size="md" showProgress={true} /></div>
          {streak.current > 0 && (
            <div
              className="ml-1 flex items-center gap-1 px-2.5 py-1 rounded-full"
              style={{
                background: surface.deep,
                border: `1px solid ${gold.edge}`,
              }}
              title={`Daily streak${streak.longest > streak.current ? ` · longest ${streak.longest}` : ''}`}
            >
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke={gold.warm} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 2c1 3-2 4-2 7a2 2 0 0 0 4 0c2 2 3 4 3 6a5 5 0 0 1-10 0c0-4 3-6 5-13Z" />
              </svg>
              <span
                className="tabular-nums"
                style={{
                  color: gold.warm,
                  fontFamily: type_.mono,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {streak.current}
              </span>
            </div>
          )}
          <div
            className="ml-2 text-[11px] transition-colors"
            style={{ color: ink.faint }}
          >
            Edit
          </div>
        </motion.button>
      )}

      {/* Three doors */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-5xl w-full">
        {onTycoon && (
          <DoorCard
            title="Run a firm"
            blurb="Build a commodity desk. Hire traders. Watch the money tick."
            cta="Open the desk →"
            onClick={onTycoon}
            delay={0.12}
          />
        )}
        {onCareerHub && (
          <DoorCard
            title="Career mode"
            blurb="The long-form trader life. One job, one city, one decade of decisions."
            cta="Continue →"
            onClick={onCareerHub}
            delay={0.16}
          />
        )}
        {onOnlineCompetitive && (
          <DoorCard
            title="Online competitive"
            blurb="Leagues with your friends, sponsored contests with real prizes. Real players, no AI."
            cta="Find a contest →"
            onClick={onOnlineCompetitive}
            accent={true}
            delay={0.2}
          />
        )}
      </div>

      {/* Meta surface links */}
      {(onProfile || onMail || onWrapped || onRecap || onSociety || onHallOfFame || onDaily) && (
        <div className="mt-12 flex flex-wrap items-center justify-center gap-2 max-w-3xl">
          {onDaily && <SurfaceLink onClick={onDaily} label="Today" />}
          {onProfile && <SurfaceLink onClick={onProfile} label="Profile" />}
          {onSociety && <SurfaceLink onClick={onSociety} label="Society" />}
          {onHallOfFame && <SurfaceLink onClick={onHallOfFame} label="Hall of Fame" />}
          {onWrapped && <SurfaceLink onClick={onWrapped} label="Wrapped" />}
          {onRecap && <SurfaceLink onClick={onRecap} label="Recap card" />}
          {onMail && <SurfaceLink onClick={onMail} label="Mail prefs" />}
        </div>
      )}

      {/* Auth footer */}
      <div
        className="mt-16 flex items-center gap-3 text-[11px]"
        style={{ color: ink.ghost, fontFamily: type_.mono }}
      >
        {user?.email && (
          <span style={{ color: ink.faint }}>{user.email}</span>
        )}
        <button
          onClick={() => {
            const next = sfx.toggleMuted()
            setMuted(next)
            if (!next) sfx.click()
          }}
          className="transition-colors"
          onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
          onMouseLeave={e => (e.currentTarget.style.color = ink.ghost)}
          title={muted ? 'Sound off — click to enable' : 'Sound on — click to mute'}
        >
          {muted ? 'Sound: off' : 'Sound: on'}
        </button>
        <span style={{ color: surface.borderHi }}>·</span>
        <button
          onClick={() => signOut()}
          className="transition-colors"
          onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
          onMouseLeave={e => (e.currentTarget.style.color = ink.ghost)}
        >
          Sign out
        </button>
      </div>
    </div>
  )
}
