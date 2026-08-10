// CompetitionsLanding — the entry surface for Competitions mode.
//
// Lists the nine hand-authored scenarios as cards plus the society-curated
// sponsored contests. Every card is one-tap join: click → the controller
// builds a fresh $50k competition career and drops the player onto the desk.

import React from 'react'
import { motion } from 'framer-motion'
import { SCENARIOS, FORMAT_LABEL, FORMAT_TAG_COLOR } from './scenarios/index.js'
import { loadCompetitionCareer, loadCompetitionMeta } from './competitionState.js'
import { COMMODITIES } from '../../engine/commodities.js'
import { MOCK_SPONSORED } from '../leagues/mockData.js'
import {
  gold, surface, text as ink, type as type_, cls, motion as mo,
} from '../../styles/tokens.js'

function focusLabel(scenario) {
  if (!scenario.focusCommodity) return 'All commodities'
  return COMMODITIES[scenario.focusCommodity]?.name || scenario.focusCommodity
}

function FormatTag({ format }) {
  return (
    <span className={`px-2 py-0.5 rounded-full text-[11px] font-medium border ${FORMAT_TAG_COLOR[format] || ''}`}>
      {FORMAT_LABEL[format] || format}
    </span>
  )
}

function MetaRow({ label, value }) {
  return (
    <div className="flex items-baseline justify-between">
      <span className="text-[11px]" style={{ color: ink.faint }}>{label}</span>
      <span
        className="text-[12px] tabular-nums"
        style={{ color: ink.body, fontFamily: type_.mono }}
      >
        {value}
      </span>
    </div>
  )
}

function ScenarioCard({ scenario, i, onJoin }) {
  const inProgress = !!loadCompetitionCareer(scenario.id)
  const finished = loadCompetitionMeta(scenario.id).finished
  const cta = finished ? 'Play again →' : inProgress ? 'Resume run →' : 'Join — free $50k →'

  return (
    <motion.div
      {...mo.stagger(i)}
      whileHover={{ y: -3 }}
      className="flex flex-col rounded-2xl p-6 transition-all duration-300"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.borderHi}`,
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
    >
      <div className="flex items-start justify-between gap-3 mb-2">
        <FormatTag format={scenario.format} />
        {inProgress && !finished && (
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-medium"
            style={{ color: gold.warm, background: gold.faint, border: `1px solid ${gold.edge}` }}
          >
            In progress
          </span>
        )}
        {finished && (
          <span
            className="px-2 py-0.5 rounded-full text-[10px] font-medium"
            style={{ color: ink.faint, background: surface.deep, border: `1px solid ${surface.borderHi}` }}
          >
            Completed
          </span>
        )}
      </div>

      <h3
        className="mb-1.5"
        style={{
          color: ink.hi,
          fontFamily: type_.serif,
          fontSize: 22,
          fontWeight: 500,
          lineHeight: 1.1,
          letterSpacing: '-0.01em',
        }}
      >
        {scenario.title}
      </h3>
      <div className="mb-3" style={{ color: gold.warm, fontSize: 13, fontStyle: 'italic' }}>
        {scenario.tagline}
      </div>
      <p className="mb-4 flex-1" style={{ color: ink.body, fontSize: 13, lineHeight: 1.5 }}>
        {scenario.description}
      </p>

      <div className="flex flex-col gap-1.5 mb-5">
        <MetaRow label="Focus" value={focusLabel(scenario)} />
        <MetaRow label="Duration" value={`${scenario.durationDays} days`} />
        <MetaRow label="Entrants" value={scenario.simulatedEntrants?.toLocaleString('en-US') || '—'} />
      </div>

      {scenario.prizeLabel && (
        <div
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium mb-5 self-start"
          style={{ background: gold.faint, border: `1px solid ${gold.edge}`, color: gold.warm }}
        >
          <span>🏆</span>
          <span>{scenario.prizeLabel}</span>
        </div>
      )}

      <motion.button
        onClick={() => onJoin(scenario.id)}
        whileHover={{ scale: 1.01 }}
        whileTap={{ scale: 0.98 }}
        className={cls.ctaPrimary + ' w-full'}
      >
        {cta}
      </motion.button>
    </motion.div>
  )
}

// Map a sponsored card to a real underlying scenario by matching format, so
// its "Join" launches an actual local run rather than fake joined state.
function sponsoredScenario(card) {
  return SCENARIOS.find(s => s.format === card.format) || SCENARIOS[0]
}

function SponsoredCard({ card, i, onJoin }) {
  const accent = card.sponsor.accent
  const scenario = sponsoredScenario(card)
  return (
    <motion.div
      {...mo.stagger(i)}
      whileHover={{ y: -3 }}
      className="flex flex-col rounded-2xl overflow-hidden transition-all duration-300"
      style={{
        background: `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 100%)`,
        border: `1px solid ${accent}55`,
        boxShadow: `0 16px 40px -24px ${accent}40`,
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = accent)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = accent + '55')}
    >
      <div
        className="px-5 py-3 flex items-center justify-between"
        style={{ background: accent + '12', borderBottom: `1px solid ${accent}33` }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ background: accent, color: '#fff', fontWeight: 700, fontSize: 12, fontFamily: type_.mono }}
          >
            {card.sponsor.logo_text}
          </div>
          <div>
            <div
              style={{ color: accent, fontSize: 10, fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase', lineHeight: 1 }}
            >
              Sponsored
            </div>
            <div style={{ color: ink.hi, fontSize: 13, fontWeight: 600, marginTop: 2 }}>
              {card.sponsor.name}
            </div>
          </div>
        </div>
        <div
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
          style={{ background: accent + '15', border: `1px solid ${accent}55`, color: accent }}
        >
          <span>🏆</span>
          <span>{card.prize}</span>
        </div>
      </div>

      <div className="px-5 pt-5 pb-6 flex flex-col flex-1">
        <div className="flex items-center gap-2 mb-3">
          <FormatTag format={card.format} />
          <span className="text-[11px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
            {card.duration_days}d
          </span>
        </div>
        <h3
          className="mb-3"
          style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 20, fontWeight: 500, lineHeight: 1.15 }}
        >
          {card.name}
        </h3>
        <p className="mb-5 flex-1" style={{ color: ink.body, fontSize: 13, lineHeight: 1.5 }}>
          {card.blurb}
        </p>
        <motion.button
          onClick={() => onJoin(scenario.id)}
          whileHover={{ scale: 1.01 }}
          whileTap={{ scale: 0.98 }}
          className="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full font-semibold text-[15px] transition-all duration-200"
          style={{ background: accent, color: '#fff', boxShadow: `0 8px 24px -6px ${accent}66` }}
        >
          Join for free →
        </motion.button>
      </div>
    </motion.div>
  )
}

export default function CompetitionsLanding({ onJoin, onExit, onOpenContests, openCount = 0 }) {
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
          <div className="mb-3" style={{ color: gold.warm, fontSize: 12, letterSpacing: '0.04em', fontWeight: 500 }}>
            Open to everyone. Fresh $50k. About a week.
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
            Competitions
          </h1>
          <p className="max-w-2xl" style={{ color: ink.body, fontSize: 16, lineHeight: 1.55 }}>
            Themed short-form contests. Every entrant trades the same market
            from the same $50k. Pick a format, trade the week, climb the board.
          </p>
        </motion.header>

        {/* Sponsored */}
        <section className="mb-12">
          <div className="flex items-baseline gap-3 mb-5">
            <h2 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 22, fontWeight: 500 }}>
              Featured
            </h2>
            <span
              className="px-2 py-0.5 rounded-full text-[10px] font-medium"
              style={{ color: gold.warm, background: gold.faint, border: `1px solid ${gold.edge}`, letterSpacing: '0.06em', textTransform: 'uppercase' }}
            >
              House picks
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {MOCK_SPONSORED.map((card, i) => (
              <SponsoredCard key={card.id} card={card} i={i} onJoin={onJoin} />
            ))}
          </div>
        </section>

        {/* Open contests — league-backed public contests with prizes.
            These moved here from Leagues so "official contest" has exactly
            one home; Leagues is now purely private/social. */}
        {onOpenContests && openCount > 0 && (
          <section className="mb-12">
            <button
              onClick={onOpenContests}
              className="w-full text-left rounded-2xl p-5 transition-colors"
              style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
              onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
            >
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="flex items-baseline gap-3">
                    <h2 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 22, fontWeight: 500 }}>
                      Open contests
                    </h2>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-medium"
                      style={{ color: gold.warm, background: gold.faint, border: `1px solid ${gold.edge}`, letterSpacing: '0.06em', textTransform: 'uppercase' }}
                    >
                      Prizes
                    </span>
                  </div>
                  <p className="mt-1" style={{ color: ink.body, fontSize: 14 }}>
                    Public contests against every other trader. {openCount} running now.
                  </p>
                </div>
                <span style={{ color: gold.warm, fontSize: 14, whiteSpace: 'nowrap' }}>View all →</span>
              </div>
            </button>
          </section>
        )}

        {/* All scenarios */}
        <section>
          <h2 className="mb-5" style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 22, fontWeight: 500 }}>
            All contests
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {SCENARIOS.map((scenario, i) => (
              <ScenarioCard key={scenario.id} scenario={scenario} i={i} onJoin={onJoin} />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
