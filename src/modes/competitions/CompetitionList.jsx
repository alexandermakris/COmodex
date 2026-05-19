import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { SCENARIOS, FORMAT_LABEL } from './scenarios/index.js'
import {
  competitionStatus,
  loadCompetitionMeta,
  loadCompetitionCareer,
} from './competitionState.js'
import { computeBadges, loadLifetimeMeta } from './competitionMeta.js'
import { gold, surface, text as ink, type as type_, motion as mo, cls, formatChip } from '../../styles/tokens.js'

function formatDate(d) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function StatusDot({ status }) {
  // Sentence-case status pill — replaces ALL-CAPS tracking-widest tag.
  const cfg = {
    upcoming: { label: 'Upcoming', dot: '#8899AA', fg: '#A0AEC0' },
    ended:    { label: 'Ended',    dot: '#5A6878', fg: '#8899AA' },
    active:   { label: 'Live',     dot: '#48BB78', fg: '#68D391' },
  }[status] || { label: status, dot: '#A0AEC0', fg: '#A0AEC0' }
  return (
    <span className="inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: cfg.fg }}>
      <span
        className="inline-block w-1.5 h-1.5 rounded-full"
        style={{
          background: cfg.dot,
          boxShadow: status === 'active' ? `0 0 0 3px ${cfg.dot}33` : 'none',
        }}
      />
      {cfg.label}
    </span>
  )
}

function LifetimeStat({ value, label, tint }) {
  return (
    <div className="flex flex-col items-start">
      <div
        className="font-semibold tabular-nums leading-none"
        style={{
          color: tint || ink.hi,
          fontFamily: type_.mono,
          fontSize: type_.numMd,
        }}
      >
        {value}
      </div>
      <div className="text-[12px] mt-1.5" style={{ color: ink.faint }}>
        {label}
      </div>
    </div>
  )
}

export default function CompetitionList({ onExit, onOpen, lifetime }) {
  const now = new Date()

  const items = useMemo(() => {
    return SCENARIOS.map(s => {
      const status = competitionStatus(s, now)
      const meta = loadCompetitionMeta(s.id)
      const career = loadCompetitionCareer(s.id)
      return { scenario: s, status, meta, joined: !!career }
    })
  }, [])

  const effectiveLifetime = lifetime || loadLifetimeMeta()
  const badges = useMemo(() => computeBadges(effectiveLifetime), [effectiveLifetime])
  const unlockedCount = badges.filter(b => b.unlocked).length

  return (
    <div className={cls.page}>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-10">
          <motion.button
            onClick={onExit}
            whileHover={{ x: -3 }}
            transition={{ type: 'spring', stiffness: 340, damping: 24 }}
            className="text-[14px] font-medium flex items-center gap-2 transition-colors"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
          >
            <span>←</span> Main menu
          </motion.button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        {/* Hero */}
        <motion.header {...mo.fadeUp} className="text-center mb-14">
          <div className="text-[12px] font-medium mb-3" style={{ color: gold.warm, letterSpacing: '0.04em' }}>
            Weekly contests
          </div>
          <h1
            className="mb-5"
            style={{
              color: gold.base,
              fontFamily: type_.serif,
              fontSize: 'clamp(2.6rem, 8vw, 4.2rem)',
              lineHeight: 1.02,
              letterSpacing: '-0.02em',
              fontWeight: 500,
            }}
          >
            Competitions
          </h1>
          <p
            className="max-w-xl mx-auto"
            style={{ color: ink.body, fontSize: type_.bodyLg, lineHeight: 1.55 }}
          >
            Short, themed contests open to everyone. Fresh $50,000.
            Fixed seed. Different rules each format — pick your fight.
          </p>
        </motion.header>

        {/* Lifetime panel */}
        <motion.section
          {...mo.fadeUp}
          transition={{ ...mo.fadeUp.transition, delay: 0.08 }}
          className="mb-10 p-6 sm:p-7 rounded-2xl"
          style={{
            background: surface.raised,
            border: `1px solid ${surface.borderHi}`,
            boxShadow: '0 1px 0 0 rgba(255,255,255,0.02) inset',
          }}
        >
          <div className="flex items-baseline justify-between mb-5 flex-wrap gap-2">
            <h2
              style={{
                color: ink.hi,
                fontFamily: type_.serif,
                fontSize: 22,
                lineHeight: 1,
                fontWeight: 500,
              }}
            >
              Your standing
            </h2>
            <div className="text-[12px]" style={{ color: ink.faint }}>
              Lifetime · across all formats
            </div>
          </div>

          <div className="grid grid-cols-4 gap-6 mb-6">
            <LifetimeStat value={effectiveLifetime.entered} label="Entered" />
            <LifetimeStat value={effectiveLifetime.won} label="Won" tint="#68D391" />
            <LifetimeStat value={`${effectiveLifetime.streak}w`} label="Streak" tint={gold.warm} />
            <LifetimeStat value={`${unlockedCount}/8`} label="Badges" />
          </div>

          <div className="flex flex-wrap gap-2">
            {badges.map(b => (
              <div
                key={b.id}
                title={`${b.label} — ${b.description}`}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full transition-colors"
                style={{
                  border: `1px solid ${b.unlocked ? gold.edge : surface.border}`,
                  background: b.unlocked ? gold.faint : 'transparent',
                  color: b.unlocked ? gold.warm : ink.ghost,
                  fontSize: 12,
                }}
              >
                <span style={{ fontSize: 15, lineHeight: 1 }}>{b.icon}</span>
                <span className="font-medium">{b.label}</span>
              </div>
            ))}
          </div>
        </motion.section>

        {/* Scenarios */}
        <div className="mb-4 flex items-baseline justify-between">
          <h2
            style={{
              color: ink.hi,
              fontFamily: type_.serif,
              fontSize: 22,
              fontWeight: 500,
            }}
          >
            Open contests
          </h2>
          <div className="text-[12px]" style={{ color: ink.faint }}>
            {items.filter(i => i.status.state === 'active').length} live now
          </div>
        </div>

        <div className="grid gap-4">
          {items.map(({ scenario, status, meta, joined }, i) => {
            const isEnded = status.state === 'ended' || meta.finished || meta.eliminated
            const formatColor = formatChip[scenario.format] || ''
            const disabled = status.state === 'upcoming' && !joined
            const ctaLabel = joined && !isEnded ? 'Resume →' : isEnded ? 'View result →' : 'Join →'

            return (
              <motion.button
                key={scenario.id}
                {...mo.stagger(i)}
                whileHover={disabled ? {} : { y: -3, scale: 1.005 }}
                whileTap={disabled ? {} : { scale: 0.995 }}
                onClick={() => onOpen(scenario)}
                disabled={disabled}
                className="w-full text-left p-6 sm:p-7 rounded-2xl transition-all duration-300"
                style={{
                  background: surface.raised,
                  border: `1px solid ${surface.borderHi}`,
                  opacity: disabled ? 0.55 : 1,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                  boxShadow: '0 1px 0 0 rgba(255,255,255,0.02) inset',
                }}
                onMouseEnter={e => {
                  if (disabled) return
                  e.currentTarget.style.background = surface.raisedHi
                  e.currentTarget.style.borderColor = gold.edge
                  e.currentTarget.style.boxShadow = '0 8px 28px -12px rgba(200,168,75,0.25), 0 1px 0 0 rgba(255,255,255,0.02) inset'
                }}
                onMouseLeave={e => {
                  if (disabled) return
                  e.currentTarget.style.background = surface.raised
                  e.currentTarget.style.borderColor = surface.borderHi
                  e.currentTarget.style.boxShadow = '0 1px 0 0 rgba(255,255,255,0.02) inset'
                }}
              >
                <div className="flex items-start justify-between gap-4 mb-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                      <span
                        style={{
                          fontFamily: type_.serif,
                          color: ink.hi,
                          fontSize: 'clamp(1.4rem, 3.4vw, 1.7rem)',
                          fontWeight: 500,
                          letterSpacing: '-0.01em',
                          lineHeight: 1.15,
                        }}
                      >
                        {scenario.title}
                      </span>
                      <span
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-medium ${formatColor}`}
                      >
                        {FORMAT_LABEL[scenario.format]}
                      </span>
                    </div>
                    <div
                      className="italic mb-3"
                      style={{
                        color: gold.warm,
                        opacity: 0.85,
                        fontSize: type_.body,
                        fontFamily: type_.serif,
                      }}
                    >
                      {scenario.tagline}
                    </div>
                    <p style={{ color: ink.body, fontSize: type_.body, lineHeight: 1.6 }}>
                      {scenario.description}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2 shrink-0">
                    <StatusDot status={status.state} />
                    {meta.eliminated && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{
                          color: '#FEB2B2',
                          background: 'rgba(252,129,129,0.10)',
                          border: '1px solid rgba(252,129,129,0.30)',
                        }}
                      >
                        Eliminated
                      </span>
                    )}
                    {joined && !meta.eliminated && status.state !== 'ended' && (
                      <span
                        className="px-2 py-0.5 rounded-full text-[11px] font-medium"
                        style={{
                          color: gold.warm,
                          background: gold.faint,
                          border: `1px solid ${gold.edge}`,
                        }}
                      >
                        Entered
                      </span>
                    )}
                  </div>
                </div>

                <div
                  className="flex items-center justify-between text-[12px] pt-4 border-t flex-wrap gap-2"
                  style={{ color: ink.faint, borderColor: surface.border }}
                >
                  <div className="flex items-center gap-3 flex-wrap" style={{ fontFamily: type_.mono }}>
                    <span>{formatDate(status.start)} → {formatDate(status.end)}</span>
                    <span style={{ color: surface.borderHi }}>·</span>
                    <span>{scenario.durationDays}d</span>
                    <span style={{ color: surface.borderHi }}>·</span>
                    <span>{scenario.simulatedEntrants.toLocaleString('en-US')} entrants</span>
                  </div>
                  <div
                    className="font-semibold text-[13px]"
                    style={{ color: disabled ? ink.faint : gold.warm }}
                  >
                    {ctaLabel}
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>

        <div
          className="mt-14 text-center"
          style={{ color: ink.ghost, fontSize: 11, letterSpacing: '0.32em', textTransform: 'uppercase' }}
        >
          Three formats. One platform. Pick your fight.
        </div>
      </div>
    </div>
  )
}
