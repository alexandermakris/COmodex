// LeaguesLanding — the landing page for Online Competitive Mode.
// Four regions, vertical stack on mobile, dense on desktop.

import React from 'react'
import { motion } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
import { ACTIVE_LEAGUE_CAP } from './mockData.js'
import DailyContestCard from './DailyContestCard.jsx'
import {
  gold, surface, text as ink, status as st, type as type_, cls, motion as mo,
} from '../../styles/tokens.js'

function YourLeagueCard({ league, onOpen, i }) {
  const progress = league.duration_days
    ? Math.min(1, league.day_in_league / league.duration_days)
    : 0
  const isLeading = league.your_position === 1
  return (
    <motion.button
      {...mo.stagger(i)}
      whileHover={{ y: -3, scale: 1.005 }}
      whileTap={{ scale: 0.995 }}
      onClick={() => onOpen(league)}
      className="text-left rounded-2xl p-5 sm:p-6 transition-all duration-300 w-full"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.borderHi}`,
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = league.accent + 'AA')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
    >
      <div className="flex items-baseline justify-between mb-3 gap-2">
        <div
          style={{
            color: ink.hi,
            fontFamily: type_.serif,
            fontSize: 20,
            fontWeight: 500,
            letterSpacing: '-0.01em',
            lineHeight: 1.15,
          }}
        >
          {league.name}
        </div>
        <span
          className="px-2 py-0.5 rounded-full text-[10px] font-medium shrink-0"
          style={{
            color: league.accent,
            background: league.accent + '15',
            border: `1px solid ${league.accent}55`,
            letterSpacing: '0.04em',
          }}
        >
          {FORMAT_LABEL[league.format] || league.format}
        </span>
      </div>

      <div className="flex items-baseline gap-4 mb-4">
        <div>
          <div className="text-[11px] mb-0.5" style={{ color: ink.faint }}>
            Position
          </div>
          <div
            className="tabular-nums"
            style={{
              color: isLeading ? gold.warm : ink.hi,
              fontFamily: type_.serif,
              fontSize: 28,
              fontWeight: 500,
              lineHeight: 1,
              letterSpacing: '-0.02em',
            }}
          >
            #{league.your_position}
            <span className="ml-1.5" style={{ color: ink.faint, fontSize: 14 }}>
              of {league.members}
            </span>
          </div>
        </div>
        <div className="ml-auto text-right">
          <div className="text-[11px] mb-0.5" style={{ color: ink.faint }}>
            Equity
          </div>
          <div
            className="tabular-nums"
            style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 18, fontWeight: 600 }}
          >
            {fmtUSD(league.your_equity, { decimals: 0 })}
          </div>
        </div>
      </div>

      <div className="mb-2 flex items-center justify-between text-[11px]" style={{ color: ink.faint }}>
        <span style={{ fontFamily: type_.mono }}>
          Day {league.day_in_league} / {league.duration_days}
        </span>
        <span>{Math.round(progress * 100)}%</span>
      </div>
      <div className="h-1 rounded-full overflow-hidden" style={{ background: surface.border }}>
        <motion.div
          className="h-full"
          initial={{ width: 0 }}
          animate={{ width: `${progress * 100}%` }}
          transition={{ duration: 0.6 }}
          style={{
            background: `linear-gradient(90deg, ${league.accent} 0%, ${gold.warm} 100%)`,
          }}
        />
      </div>
    </motion.button>
  )
}

function EmptyLeaguesCard({ onCreate }) {
  return (
    <div
      className="rounded-2xl p-7 text-center"
      style={{
        background: surface.raised,
        border: `1px dashed ${surface.borderHi}`,
      }}
    >
      <div
        className="italic mb-4"
        style={{
          color: ink.muted,
          fontFamily: type_.serif,
          fontSize: 15,
          lineHeight: 1.5,
        }}
      >
        You're not in any leagues yet. Spin one up with your friends or jump
        into a sponsored contest.
      </div>
      <button
        onClick={onCreate}
        className={cls.ctaSecondary}
      >
        Create your first league
      </button>
    </div>
  )
}

function ActionCard({ title, blurb, cta, icon, onClick, accent = gold.base, delay = 0, disabled = false }) {
  return (
    <motion.button
      onClick={disabled ? undefined : onClick}
      disabled={disabled}
      {...mo.stagger(delay)}
      whileHover={disabled ? {} : { y: -3, scale: 1.005 }}
      whileTap={disabled ? {} : { scale: 0.995 }}
      className="text-left rounded-2xl p-6 transition-all duration-300 w-full flex flex-col gap-2"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.borderHi}`,
        opacity: disabled ? 0.5 : 1,
        cursor: disabled ? 'not-allowed' : 'pointer',
      }}
      onMouseEnter={e => {
        if (disabled) return
        e.currentTarget.style.borderColor = accent + 'AA'
      }}
      onMouseLeave={e => {
        if (disabled) return
        e.currentTarget.style.borderColor = surface.borderHi
      }}
    >
      <div className="flex items-center gap-3 mb-1">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: accent + '15',
            border: `1px solid ${accent}55`,
            color: accent,
            fontSize: 18,
            fontFamily: type_.serif,
          }}
        >
          {icon}
        </div>
        <div
          style={{
            fontFamily: type_.serif,
            color: ink.hi,
            fontSize: 19,
            fontWeight: 500,
            lineHeight: 1.15,
          }}
        >
          {title}
        </div>
      </div>
      <div style={{ color: ink.body, fontSize: 13, lineHeight: 1.5 }}>
        {blurb}
      </div>
      <div className="mt-2" style={{ color: accent, fontSize: 12, fontWeight: 500 }}>
        {disabled ? 'Cap reached — finish a league first' : cta}
      </div>
    </motion.button>
  )
}

function SponsoredPreview({ sponsored, onOpen }) {
  // Compact preview of the top 2-3 sponsored. Full grid is on the
  // sponsored sub-screen.
  const top = sponsored.slice(0, 3)
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {top.map((s, i) => (
        <motion.button
          key={s.id}
          {...mo.stagger(i)}
          whileHover={{ y: -3 }}
          onClick={() => onOpen()}
          className="text-left rounded-xl p-4 transition-all duration-300"
          style={{
            background: surface.deep,
            border: `1px solid ${surface.border}`,
          }}
          onMouseEnter={e => (e.currentTarget.style.borderColor = s.sponsor.accent + 'AA')}
          onMouseLeave={e => (e.currentTarget.style.borderColor = surface.border)}
        >
          <div className="flex items-center gap-2 mb-2">
            <div
              className="w-7 h-7 rounded-md flex items-center justify-center shrink-0"
              style={{
                background: s.sponsor.accent + '20',
                border: `1px solid ${s.sponsor.accent}55`,
                color: s.sponsor.accent,
                fontSize: 11,
                fontWeight: 700,
                fontFamily: type_.mono,
                letterSpacing: '-0.02em',
              }}
            >
              {s.sponsor.logo_text}
            </div>
            <div
              style={{
                color: s.sponsor.accent,
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.1em',
                textTransform: 'uppercase',
              }}
            >
              {s.sponsor.name}
            </div>
          </div>
          <div
            style={{
              color: ink.hi,
              fontFamily: type_.serif,
              fontSize: 15,
              fontWeight: 500,
              lineHeight: 1.2,
              marginBottom: 6,
            }}
          >
            {s.name}
          </div>
          <div className="text-[11px] tabular-nums flex items-center gap-2" style={{ color: ink.faint, fontFamily: type_.mono }}>
            <span>{s.duration_days}d</span>
            <span style={{ color: surface.borderHi }}>·</span>
            <span>{s.members_joined.toLocaleString('en-US')} joined</span>
          </div>
        </motion.button>
      ))}
    </div>
  )
}

function LoadingCard({ delay = 0 }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ delay }}
      className="rounded-2xl p-5 sm:p-6"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.borderHi}`,
        minHeight: 168,
      }}
    >
      <motion.div
        animate={{ opacity: [0.35, 0.7, 0.35] }}
        transition={{ duration: 1.4, repeat: Infinity }}
        className="space-y-3"
      >
        <div className="h-5 rounded-md" style={{ background: surface.border, width: '60%' }} />
        <div className="h-7 rounded-md mt-4" style={{ background: surface.border, width: '40%' }} />
        <div className="h-3 rounded-md mt-6" style={{ background: surface.border, width: '90%' }} />
        <div className="h-1 rounded-full" style={{ background: surface.border, width: '100%' }} />
      </motion.div>
    </motion.div>
  )
}

function ErrorCard({ message, onRetry }) {
  return (
    <div
      className="rounded-2xl p-6 flex flex-col gap-3"
      style={{
        background: surface.raised,
        border: '1px solid rgba(252,129,129,0.4)',
      }}
    >
      <div style={{ color: '#FC8181', fontSize: 13, fontWeight: 600, letterSpacing: '0.04em', textTransform: 'uppercase' }}>
        Could not load
      </div>
      <div style={{ color: ink.body, fontSize: 14, lineHeight: 1.5 }}>
        {message}
      </div>
      <button
        onClick={onRetry}
        className={cls.ctaSecondary}
        style={{ alignSelf: 'flex-start' }}
      >
        Try again
      </button>
    </div>
  )
}

export default function LeaguesLanding({
  yourLeagues,
  sponsored,
  loading = false,
  loadError = null,
  onRetry,
  onExit,
  onCreate,
  onJoin,
  onSponsored,
  onLegacy,
  onSocieties,
  onCup,
  onOpenLeague,
}) {
  const atCap = yourLeagues.length >= ACTIVE_LEAGUE_CAP

  return (
    <div className={cls.page}>
      <div className="max-w-5xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-10">
          <motion.button
            onClick={onExit}
            whileHover={{ x: -3 }}
            className="text-[14px] font-medium flex items-center gap-2"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
          >
            <span>←</span> Main menu
          </motion.button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        {/* Hero */}
        <motion.header {...mo.fadeUp} className="mb-12">
          <div
            className="mb-3"
            style={{
              color: gold.warm,
              fontSize: 12,
              letterSpacing: '0.04em',
              fontWeight: 500,
            }}
          >
            Real players. Real leagues.
          </div>
          <h1
            className="mb-4"
            style={{
              color: gold.base,
              fontFamily: type_.serif,
              fontSize: 'clamp(2.4rem, 6vw, 3.6rem)',
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            Online competitive
          </h1>
          <p
            className="max-w-2xl"
            style={{ color: ink.body, fontSize: 16, lineHeight: 1.55 }}
          >
            Spin up a league with your friends or jump into a sponsored
            contest. Every market is real-time. Every leaderboard is real
            humans. No AI rivals.
          </p>
        </motion.header>

        {/* F22 — Daily Featured Contest */}
        <DailyContestCard />

        {/* Region 1: Your leagues */}
        <section className="mb-12">
          <div className="flex items-baseline justify-between mb-5">
            <h2
              style={{
                color: ink.hi,
                fontFamily: type_.serif,
                fontSize: 22,
                fontWeight: 500,
              }}
            >
              Your leagues
            </h2>
            <div className="text-[12px]" style={{ color: ink.faint }}>
              {yourLeagues.length} / {ACTIVE_LEAGUE_CAP} active
            </div>
          </div>

          {loadError ? (
            <ErrorCard message={loadError} onRetry={onRetry} />
          ) : loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <LoadingCard delay={0} />
              <LoadingCard delay={0.06} />
              <LoadingCard delay={0.12} />
            </div>
          ) : yourLeagues.length === 0 ? (
            <EmptyLeaguesCard onCreate={onCreate} />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {yourLeagues.map((l, i) => (
                <YourLeagueCard key={l.id} league={l} onOpen={onOpenLeague} i={i} />
              ))}
            </div>
          )}
        </section>

        {/* Region 2 + 3: Create / Join */}
        <section className="mb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <ActionCard
              title="Create a league"
              blurb="Set the format, era, commodities, duration. Or hit Randomize for a coherent surprise."
              cta="Open the creator →"
              icon="✦"
              onClick={onCreate}
              accent={gold.base}
              delay={0}
              disabled={atCap}
            />
            <ActionCard
              title="Join a league"
              blurb="Got an invite code from a friend? Paste it, see what you're signing up for, jump in."
              cta="Enter invite code →"
              icon="↪"
              onClick={onJoin}
              accent="#A78BFA"
              delay={1}
              disabled={atCap}
            />
          </div>
        </section>

        {/* Region 4: Sponsored */}
        <section className="mb-8">
          <div className="flex items-baseline justify-between mb-5">
            <div className="flex items-baseline gap-3">
              <h2
                style={{
                  color: ink.hi,
                  fontFamily: type_.serif,
                  fontSize: 22,
                  fontWeight: 500,
                }}
              >
                Featured competitions
              </h2>
              <span
                className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                style={{
                  color: gold.warm,
                  background: gold.faint,
                  border: `1px solid ${gold.edge}`,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                Society-curated
              </span>
            </div>
            <button
              onClick={onSponsored}
              className="text-[13px] font-medium transition-colors"
              style={{ color: gold.warm }}
              onMouseEnter={e => (e.currentTarget.style.color = gold.bright)}
              onMouseLeave={e => (e.currentTarget.style.color = gold.warm)}
            >
              See all {sponsored.length} →
            </button>
          </div>

          <SponsoredPreview sponsored={sponsored} onOpen={onSponsored} />
        </section>

        {/* F8 + F23 + F6 — Hall of Fame + Top Societies + Bullion Cup tiles */}
        {(onLegacy || onSocieties || onCup) && (
          <section className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-4">
            {onLegacy && (
              <button
                onClick={onLegacy}
                className="text-left rounded-2xl p-6 transition-all"
                style={{
                  background: surface.raised,
                  border: `1px solid ${surface.borderHi}`,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = gold.edge)}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = surface.borderHi)}
              >
                <div
                  className="mb-1.5"
                  style={{
                    color: gold.warm,
                    fontSize: 10,
                    letterSpacing: '0.28em',
                    textTransform: 'uppercase',
                    fontFamily: type_.mono,
                  }}
                >
                  🎖️ Hall of Fame
                </div>
                <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 19, marginBottom: 4 }}>
                  Every league, archived.
                </div>
                <div style={{ color: ink.body, fontSize: 13 }}>
                  Re-read the leagues you've won, the ones you lost, the seasons that made the chat what it is.
                </div>
              </button>
            )}
            {onCup && (
              <button
                onClick={onCup}
                className="text-left rounded-2xl p-6 transition-all"
                style={{
                  background: `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 70%)`,
                  border: `1px solid ${gold.edge}`,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = gold.base)}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = gold.edge)}
              >
                <div
                  className="mb-1.5"
                  style={{
                    color: gold.warm,
                    fontSize: 10,
                    letterSpacing: '0.28em',
                    textTransform: 'uppercase',
                    fontFamily: type_.mono,
                  }}
                >
                  🏆 Bullion Cup
                </div>
                <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 19, marginBottom: 4 }}>
                  The year has a shape.
                </div>
                <div style={{ color: ink.body, fontSize: 13 }}>
                  Platform-wide knockout. February to May. One champion, on the trophy.
                </div>
              </button>
            )}
            {onSocieties && (
              <button
                onClick={onSocieties}
                className="text-left rounded-2xl p-6 transition-all"
                style={{
                  background: surface.raised,
                  border: `1px solid ${surface.borderHi}`,
                }}
                onMouseEnter={(e) => (e.currentTarget.style.borderColor = gold.edge)}
                onMouseLeave={(e) => (e.currentTarget.style.borderColor = surface.borderHi)}
              >
                <div
                  className="mb-1.5"
                  style={{
                    color: gold.warm,
                    fontSize: 10,
                    letterSpacing: '0.28em',
                    textTransform: 'uppercase',
                    fontFamily: type_.mono,
                  }}
                >
                  🏛️ Top Societies
                </div>
                <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 19, marginBottom: 4 }}>
                  Your society vs everyone.
                </div>
                <div style={{ color: ink.body, fontSize: 13 }}>
                  Every member's play counts toward your society's standing. The varsity match nobody asked for.
                </div>
              </button>
            )}
          </section>
        )}
      </div>
    </div>
  )
}
