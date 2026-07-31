// MainMenu.jsx — the Home screen.
// Sidebar + dashboard layout. Three real doors (Career, Leagues,
// Competitions) plus a sidebar with Explore links into an active career's
// internal screens (Markets, Insights, Portfolio).
//
// Every stat shown here is real. There is no Level/XP system in the engine —
// the "Level" analog is the real lifetime Trader Tier (Cadet → Trader →
// Senior → Partner → Legend, engine/traderTier.js) with real points and a
// real progress bar. The "continue your career" panel reads the most
// recently played save slot; a brand-new player sees a real empty state,
// not fabricated progress. See docs/design/VISUAL_DIRECTION.md.

import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import TraderMonogram from './shared/TraderMonogram.jsx'
import { useAuth } from '../state/authContext.jsx'
import { loadLifetimeMeta, unlockedBadgeIds } from '../modes/competitions/competitionMeta.js'
import { getStreak } from '../utils/dailyStreak.js'
import { sfx } from '../utils/sound.js'
import { readEarnedBadges, BADGES } from '../engine/leagueBadges.js'
import { getTraderTier } from '../engine/traderTier.js'
import { listSlots } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'
import {
  gold, surface, text as ink, type as type_, cls, motion as mo,
} from '../styles/tokens.js'

// ─── Icons — purpose-built, matching the RunSetup/NavIcon idiom (24px,
// stroke-currentColor, 1.6 stroke, round caps). No emoji. ───────────────────
function Icon({ name, size = 18 }) {
  const p = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round' }
  switch (name) {
    case 'home': return <svg {...p}><path d="M3 11l9-7 9 7" /><path d="M5 10v10h14V10" /></svg>
    case 'briefcase': return <svg {...p}><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
    case 'people': return <svg {...p}><circle cx="9" cy="8" r="3.2" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.6" /><path d="M15.5 14.2c2.3.5 4 2.6 4.5 5.8" /></svg>
    case 'trophy': return <svg {...p}><path d="M7 4h10v5a5 5 0 0 1-10 0V4Z" /><path d="M7 5H4v2a3 3 0 0 0 3 3M17 5h3v2a3 3 0 0 1-3 3" /><path d="M12 14v3M9 20h6M9.5 20c0-1.8.7-2.6 2.5-3 1.8.4 2.5 1.2 2.5 3" /></svg>
    case 'markets': return <svg {...p}><path d="M4 19V9M10 19V5M16 19v-7M22 19H2" /></svg>
    case 'insights': return <svg {...p}><rect x="4" y="3" width="16" height="18" rx="1.5" /><path d="M8 8h8M8 12h8M8 16h5" /></svg>
    case 'portfolio': return <svg {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5V12l6 3.2" /></svg>
    case 'bell': return <svg {...p}><path d="M6 10a6 6 0 0 1 12 0c0 4.5 1.5 6 1.5 6h-15S6 14.5 6 10Z" /><path d="M10 19a2 2 0 0 0 4 0" /></svg>
    case 'gear': return <svg {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 13a7.5 7.5 0 0 0 0-2l2-1.3-2-3.4-2.3.7a7.6 7.6 0 0 0-1.7-1l-.4-2.4h-4l-.4 2.4a7.6 7.6 0 0 0-1.7 1l-2.3-.7-2 3.4L6.6 11a7.5 7.5 0 0 0 0 2l-2 1.3 2 3.4 2.3-.7a7.6 7.6 0 0 0 1.7 1l.4 2.4h4l.4-2.4a7.6 7.6 0 0 0 1.7-1l2.3.7 2-3.4-2-1.3Z" /></svg>
    case 'logout': return <svg {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5M21 12H9" /></svg>
    case 'chevron': return <svg {...p}><path d="M6 9l6 6 6-6" /></svg>
    case 'arrow': return <svg {...p}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
    case 'streak': return <svg {...p}><path d="M12 2c1 3-2 4-2 7a2 2 0 0 0 4 0c2 2 3 4 3 6a5 5 0 0 1-10 0c0-4 3-6 5-13Z" /></svg>
    default: return null
  }
}

// ─── Sidebar ─────────────────────────────────────────────────────────────
function NavItem({ icon, label, active, disabled, onClick, title }) {
  return (
    <button
      onClick={() => { if (disabled) return; sfx.click(); onClick && onClick() }}
      disabled={disabled}
      title={title}
      className="w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-left transition-colors relative"
      style={{
        color: disabled ? ink.ghost : active ? gold.base : ink.body,
        background: active ? gold.faint : 'transparent',
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.55 : 1,
      }}
      onMouseEnter={e => { if (!disabled && !active) e.currentTarget.style.background = surface.raised }}
      onMouseLeave={e => { if (!disabled && !active) e.currentTarget.style.background = 'transparent' }}
    >
      {active && (
        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-5 rounded-full" style={{ background: gold.base }} />
      )}
      <Icon name={icon} size={17} />
      <span style={{ fontSize: 13.5 }}>{label}</span>
    </button>
  )
}

function SectionLabel({ children }) {
  return (
    <div className="px-3.5 mt-6 mb-1.5" style={{ fontFamily: type_.mono, fontSize: 10, letterSpacing: '0.18em', textTransform: 'uppercase', color: ink.ghost }}>
      {children}
    </div>
  )
}

function Sidebar({ profile, tier, streak, exploreEnabled, onHome, onCareerHub, onLeagues, onCompetitions, onExplore, onEditProfile, onMail, signOut }) {
  const [muted, setMuted] = useState(() => sfx.isMuted())
  return (
    <aside className="hidden lg:flex flex-col w-[248px] shrink-0 h-screen sticky top-0 px-3 py-5" style={{ background: surface.raised, borderRight: `1px solid ${surface.border}` }}>
      {/* Brand */}
      <div className="flex items-center gap-2.5 px-2 mb-1">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke={gold.base} strokeWidth="1.8" strokeLinecap="round">
          <path d="M6 16V8M12 19V5M18 16V10" />
        </svg>
        <div style={{ fontFamily: type_.serif, color: ink.hi, fontWeight: 600, fontSize: 17, letterSpacing: '0.01em' }}>
          COmodex
        </div>
      </div>

      <SectionLabel>Main</SectionLabel>
      <div className="flex flex-col gap-0.5">
        <NavItem icon="home" label="Home" active onClick={onHome} />
      </div>

      <SectionLabel>Play</SectionLabel>
      <div className="flex flex-col gap-0.5">
        {onCareerHub && <NavItem icon="briefcase" label="Career mode" onClick={onCareerHub} />}
        {onLeagues && <NavItem icon="people" label="Leagues" onClick={onLeagues} />}
        {onCompetitions && <NavItem icon="trophy" label="Competitions" onClick={onCompetitions} />}
      </div>

      <SectionLabel>Explore</SectionLabel>
      <div className="flex flex-col gap-0.5">
        <NavItem icon="markets" label="Markets" disabled={!exploreEnabled} onClick={onExplore} title={exploreEnabled ? undefined : 'Start or resume a career to reach the desk'} />
        <NavItem icon="insights" label="Insights" disabled={!exploreEnabled} onClick={onExplore} title={exploreEnabled ? undefined : 'Start or resume a career to reach the desk'} />
        <NavItem icon="portfolio" label="Portfolio" disabled={!exploreEnabled} onClick={onExplore} title={exploreEnabled ? undefined : 'Start or resume a career to reach the desk'} />
      </div>

      <div className="flex-1" />

      {/* Profile block */}
      {profile && (
        <button
          onClick={() => { sfx.click(); onEditProfile && onEditProfile() }}
          className="flex items-center gap-2.5 p-2.5 rounded-xl mb-1 text-left transition-colors"
          style={{ background: surface.deep, border: `1px solid ${surface.border}` }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
          onMouseLeave={e => (e.currentTarget.style.borderColor = surface.border)}
        >
          <TraderMonogram name={profile.name} size={38} ring={false} />
          <div className="min-w-0 flex-1">
            <div className="truncate" style={{ color: ink.hi, fontSize: 13, fontFamily: type_.serif, fontWeight: 500 }}>
              {profile.name}
            </div>
            {tier && (
              <>
                <div className="truncate" style={{ color: gold.warm, fontSize: 10.5, marginTop: 1 }}>
                  {tier.current.label}{tier.next ? ` · ${tier.points} pts` : ' · peak tier'}
                </div>
                {tier.next && (
                  <div className="w-full h-[3px] rounded-full mt-1.5 overflow-hidden" style={{ background: surface.border }}>
                    <div className="h-full rounded-full" style={{ width: `${(tier.pct * 100).toFixed(0)}%`, background: tier.next.accent }} />
                  </div>
                )}
              </>
            )}
          </div>
          {streak.current > 0 && (
            <div className="flex items-center gap-1 shrink-0" title={`${streak.current}-day streak`} style={{ color: gold.warm }}>
              <Icon name="streak" size={13} />
              <span className="tabular-nums" style={{ fontFamily: type_.mono, fontSize: 11.5 }}>{streak.current}</span>
            </div>
          )}
        </button>
      )}

      {/* Utility row */}
      <div className="flex items-center justify-between px-1">
        <button title={muted ? 'Sound off — click to enable' : 'Sound on — click to mute'}
          onClick={() => { const n = sfx.toggleMuted(); setMuted(n); if (!n) sfx.click() }}
          className="p-2 rounded-lg transition-colors" style={{ color: ink.faint }}
          onMouseEnter={e => (e.currentTarget.style.color = gold.warm)} onMouseLeave={e => (e.currentTarget.style.color = ink.faint)}>
          <Icon name="gear" size={16} />
        </button>
        {onMail && (
          <button title="Mail preferences" onClick={() => { sfx.click(); onMail() }}
            className="p-2 rounded-lg transition-colors" style={{ color: ink.faint }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)} onMouseLeave={e => (e.currentTarget.style.color = ink.faint)}>
            <Icon name="bell" size={16} />
          </button>
        )}
        <button title="Sign out" onClick={() => signOut()}
          className="p-2 rounded-lg transition-colors" style={{ color: ink.faint }}
          onMouseEnter={e => (e.currentTarget.style.color = gold.warm)} onMouseLeave={e => (e.currentTarget.style.color = ink.faint)}>
          <Icon name="logout" size={16} />
        </button>
      </div>
    </aside>
  )
}

// ─── Door cards ──────────────────────────────────────────────────────────
// `art` is a gradient placeholder standing in for photography — see the
// component header note. Swap to a real background-image (object-fit:
// cover) once art assets land at the path named in the comment.
function DoorCard({ title, blurb, cta, onClick, art, delay = 0 }) {
  return (
    <motion.button
      onClick={() => { sfx.click(); onClick && onClick() }}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.995 }}
      className="relative text-left rounded-2xl overflow-hidden flex flex-col justify-end h-[260px] group"
      style={{ border: `1px solid ${surface.borderHi}`, background: surface.raised }}
    >
      <div className="absolute inset-0" style={{ background: art }} />
      <div className="absolute inset-0" style={{ background: `linear-gradient(180deg, rgba(10,14,26,0.15) 0%, ${surface.deep} 92%)` }} />
      <div className="relative p-6">
        <div style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 21, fontWeight: 600, letterSpacing: '0.01em' }}>
          {title}
        </div>
        <div className="mt-1.5" style={{ color: ink.faint, fontSize: 13, lineHeight: 1.5, maxWidth: '30ch' }}>
          {blurb}
        </div>
        <div className="mt-3 flex items-center gap-1.5 transition-transform group-hover:translate-x-0.5" style={{ color: gold.warm, fontSize: 12.5 }}>
          {cta} <Icon name="arrow" size={13} />
        </div>
      </div>
    </motion.button>
  )
}

export default function MainMenu({
  profile,
  onEditProfile,
  onCareerHub,
  onLeagues,
  onCompetitions,
  onProfile,
  onMail,
  onWrapped,
  onRecap,
  onSociety,
  onHallOfFame,
  onDaily,
  onGuidedTour,
}) {
  const { user, signOut } = useAuth()
  const compLifetime = loadLifetimeMeta()
  const badgeCount = unlockedBadgeIds(compLifetime).length
  const [streak, setStreak] = useState(() => getStreak())
  useEffect(() => { setStreak(getStreak()) }, [])
  const [badges, setBadges] = useState(() => readEarnedBadges())
  useEffect(() => { setBadges(readEarnedBadges()) }, [])
  const tier = useMemo(() => getTraderTier(), [])
  const [mutedMobile, setMutedMobile] = useState(() => sfx.isMuted())

  // Most recently played save — the real substitute for a fabricated
  // "Year 3 · Energy Desk" scene. A brand-new player sees a real empty
  // state instead of invented progress.
  const recentSlot = useMemo(() => {
    const slots = listSlots().filter(Boolean)
    if (!slots.length) return null
    return slots.reduce((a, b) => (b.lastPlayed > a.lastPlayed ? b : a))
  }, [])
  const recentRank = recentSlot ? rankById(recentSlot.rank) : null
  const recentCity = recentSlot ? CITIES[recentSlot.cityId] : null
  const exploreEnabled = !!recentSlot

  return (
    <div className="min-h-screen flex" style={{ background: surface.deep }}>
      <Sidebar
        profile={profile}
        tier={tier}
        streak={streak}
        exploreEnabled={exploreEnabled}
        onHome={() => {}}
        onCareerHub={onCareerHub}
        onLeagues={onLeagues}
        onCompetitions={onCompetitions}
        onExplore={onCareerHub}
        onEditProfile={onEditProfile}
        onMail={onMail}
        signOut={signOut}
      />

      <div className="flex-1 min-w-0 px-6 sm:px-10 py-8 max-w-[1180px]">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-10">
          <div className="lg:hidden" style={{ fontFamily: type_.serif, color: gold.base, fontSize: 22, fontWeight: 600 }}>
            COmodex
          </div>
          <div className="hidden lg:block" />
          <div className="flex items-center gap-3">
            {onGuidedTour && (
              <button onClick={() => { sfx.click(); onGuidedTour() }} className="px-3 py-1.5 rounded-full text-[11px] transition-colors"
                style={{ background: surface.raised, color: gold.warm, border: `1px solid ${gold.edge}`, fontFamily: type_.mono, letterSpacing: '0.06em' }}>
                Guided tour
              </button>
            )}
            {onMail && (
              <button onClick={() => { sfx.click(); onMail() }} title="Mail preferences" className="p-2 rounded-full transition-colors" style={{ color: ink.faint, background: surface.raised, border: `1px solid ${surface.border}` }}>
                <Icon name="bell" size={16} />
              </button>
            )}
            {profile && (
              <button onClick={() => { sfx.click(); onEditProfile && onEditProfile() }} className="flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full transition-colors" style={{ background: surface.raised, border: `1px solid ${surface.border}` }} title="Edit profile">
                <TraderMonogram name={profile.name} size={28} ring={false} />
                <Icon name="chevron" size={13} />
              </button>
            )}
          </div>
        </div>

        {/* Hero */}
        <motion.div {...mo.fadeUp}>
          <div style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 'clamp(1.9rem, 3.4vw, 2.6rem)', fontWeight: 600, letterSpacing: '-0.01em', lineHeight: 1.05 }}>
            Welcome back, {(profile?.name || 'Trader').split(' ')[0]}
          </div>
          <div className="mt-2" style={{ color: ink.faint, fontSize: 15 }}>
            The market moves. So do you.
          </div>
        </motion.div>

        {/* Continue your career */}
        <motion.div {...mo.fadeUp} transition={{ ...mo.fadeUp.transition, delay: 0.08 }} className="relative mt-9 rounded-2xl overflow-hidden" style={{ border: `1px solid ${surface.borderHi}` }}>
          <div className="absolute inset-0" style={{ background: `radial-gradient(ellipse 700px 320px at 78% 30%, ${gold.glow}, transparent 65%), ${surface.raised}` }} />
          <div className="relative p-7 sm:p-9">
            <div style={{ fontFamily: type_.mono, color: gold.base, fontSize: 10.5, letterSpacing: '0.22em', textTransform: 'uppercase' }}>
              {recentSlot ? 'Continue your career' : 'Your career'}
            </div>
            {recentSlot ? (
              <>
                <div className="mt-2" style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 'clamp(1.5rem, 2.6vw, 1.9rem)', fontWeight: 600 }}>
                  Day {recentSlot.daysPlayed} · {recentRank?.label || 'Trader'}
                </div>
                <div className="mt-1.5" style={{ color: ink.faint, fontSize: 13.5 }}>
                  {recentCity?.name ? `${recentCity.name} desk` : 'Career in progress'} · {recentSlot.name}
                </div>
              </>
            ) : (
              <>
                <div className="mt-2" style={{ fontFamily: type_.serif, color: ink.hi, fontSize: 'clamp(1.5rem, 2.6vw, 1.9rem)', fontWeight: 600 }}>
                  No career running yet
                </div>
                <div className="mt-1.5" style={{ color: ink.faint, fontSize: 13.5, maxWidth: '46ch' }}>
                  Pick an archetype and a city — your first trade is a few taps away.
                </div>
              </>
            )}
            {onCareerHub && (
              <button onClick={() => { sfx.click(); onCareerHub() }} className="mt-4 flex items-center gap-1.5 transition-transform hover:translate-x-0.5" style={{ color: gold.warm, fontSize: 13 }}>
                {recentSlot ? 'Continue' : 'Start your career'} <Icon name="arrow" size={14} />
              </button>
            )}
          </div>
        </motion.div>

        {/* Three doors */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          {onCareerHub && (
            <DoorCard
              title="Career mode"
              blurb="The trader's path. One decision at a time."
              cta="Continue"
              onClick={onCareerHub}
              delay={0.12}
              art={`radial-gradient(ellipse 260px 200px at 30% 20%, rgba(200,168,75,0.10), transparent 70%), linear-gradient(155deg, #16202E 0%, #0D1220 100%)`}
            />
          )}
          {onLeagues && (
            <DoorCard
              title="Leagues"
              blurb="Compete with your circle. Climb the ranks."
              cta="Enter a league"
              onClick={onLeagues}
              delay={0.16}
              art={`radial-gradient(circle at 75% 75%, rgba(99,179,237,0.14), transparent 60%), linear-gradient(155deg, #131B2A 0%, #0D1220 100%)`}
            />
          )}
          {onCompetitions && (
            <DoorCard
              title="Competitions"
              blurb="Real markets. Real edge."
              cta="Find a contest"
              onClick={onCompetitions}
              delay={0.2}
              art={`radial-gradient(ellipse 240px 200px at 70% 30%, ${gold.glow}, transparent 65%), linear-gradient(155deg, #1C1509 0%, #0D1220 100%)`}
            />
          )}
        </div>

        {/* Meta surface links */}
        {(onProfile || onWrapped || onRecap || onSociety || onHallOfFame || onDaily) && (
          <div className="mt-8 flex flex-wrap items-center gap-2">
            {onDaily && <MetaLink onClick={onDaily} label="Today" />}
            {onProfile && <MetaLink onClick={onProfile} label="Profile" />}
            {onSociety && <MetaLink onClick={onSociety} label="Society" />}
            {onHallOfFame && <MetaLink onClick={onHallOfFame} label="Hall of Fame" />}
            {onWrapped && <MetaLink onClick={onWrapped} label="Wrapped" />}
            {onRecap && <MetaLink onClick={onRecap} label="Recap card" />}
            {(badgeCount > 0 || badges.length > 0) && (
              <span className="ml-1" style={{ fontFamily: type_.mono, fontSize: 11, color: ink.ghost }}>
                {badgeCount > 0 && `${badgeCount}/8 competition badges`}
                {badgeCount > 0 && badges.length > 0 && '  ·  '}
                {badges.length > 0 && `${badges.length}/${BADGES.length} league badges`}
              </span>
            )}
          </div>
        )}

        {/* Mobile profile/utility bar — the sidebar (where this normally
            lives) is lg:hidden, so sign-out/sound/profile need a home on
            small screens too, or they become unreachable there. */}
        {profile && (
          <div className="lg:hidden mt-8 flex items-center gap-3 p-3 rounded-xl" style={{ background: surface.raised, border: `1px solid ${surface.border}` }}>
            <button onClick={() => { sfx.click(); onEditProfile && onEditProfile() }} className="flex items-center gap-2.5 flex-1 min-w-0 text-left">
              <TraderMonogram name={profile.name} size={34} ring={false} />
              <div className="min-w-0">
                <div className="truncate" style={{ color: ink.hi, fontSize: 13, fontFamily: type_.serif, fontWeight: 500 }}>{profile.name}</div>
                {tier && (
                  <div className="truncate" style={{ color: gold.warm, fontSize: 10.5 }}>
                    {tier.current.label}{tier.next ? ` · ${tier.points} pts` : ' · peak tier'}
                  </div>
                )}
              </div>
            </button>
            <button title={mutedMobile ? 'Sound off — tap to enable' : 'Sound on — tap to mute'} onClick={() => { const n = sfx.toggleMuted(); setMutedMobile(n); if (!n) sfx.click() }} className="p-2 rounded-lg" style={{ color: ink.faint }}>
              <Icon name="gear" size={16} />
            </button>
            <button title="Sign out" onClick={() => signOut()} className="p-2 rounded-lg" style={{ color: ink.faint }}>
              <Icon name="logout" size={16} />
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="mt-14 pt-5 flex items-center justify-between" style={{ borderTop: `1px solid ${surface.border}` }}>
          <div style={{ fontFamily: type_.mono, fontSize: 11, color: ink.ghost, letterSpacing: '0.02em' }}>
            All markets. Real data. Real decisions.
          </div>
          <div className="flex items-center gap-2" style={{ fontFamily: type_.mono, fontSize: 11, color: ink.ghost }}>
            Built for traders.
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke={gold.base} strokeWidth="1.8" strokeLinecap="round">
              <path d="M6 16V8M12 19V5M18 16V10" />
            </svg>
          </div>
        </div>
      </div>
    </div>
  )
}

function MetaLink({ onClick, label }) {
  return (
    <button
      onClick={() => { sfx.click(); onClick && onClick() }}
      className="px-3 py-1.5 rounded-full text-[11px] transition-colors"
      style={{ background: surface.raised, color: gold.warm, border: `1px solid ${gold.edge}`, fontFamily: type_.mono, letterSpacing: '0.06em' }}
      onMouseEnter={e => { e.currentTarget.style.background = gold.faint }}
      onMouseLeave={e => { e.currentTarget.style.background = surface.raised }}
    >
      {label}
    </button>
  )
}
