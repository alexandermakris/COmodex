import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { SCENARIOS, FORMAT_LABEL, FORMAT_TAG_COLOR } from './scenarios/index.js'
import {
  competitionStatus,
  loadCompetitionMeta,
  loadCompetitionCareer,
} from './competitionState.js'
import { computeBadges, loadLifetimeMeta } from './competitionMeta.js'

function formatDate(d) {
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

function StatusChip({ status }) {
  if (status === 'upcoming') return <span className="text-[10px] uppercase tracking-widest text-[#8899AA]">Upcoming</span>
  if (status === 'ended') return <span className="text-[10px] uppercase tracking-widest text-[#5A6878]">Ended</span>
  return <span className="text-[10px] uppercase tracking-widest text-emerald-400">Live</span>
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
    <div className="min-h-screen bg-[#0A0E1A] text-[#F7FAFC]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onExit}
            className="text-[#8899AA] hover:text-[#C8A84B] text-sm transition-colors"
          >
            ← Main menu
          </button>
          <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/50">COmodex</div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="text-center mb-10"
        >
          <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/50 mb-2">Weekly contests</div>
          <h1
            className="font-serif text-[#C8A84B] mb-3"
            style={{ fontFamily: "'Playfair Display', Georgia, serif", fontSize: 'clamp(2.2rem, 7vw, 3.4rem)', lineHeight: 1.1 }}
          >
            Competitions
          </h1>
          <p className="text-[#A0AEC0] text-sm max-w-md mx-auto">
            Short, themed contests open to everyone. Fresh $50k. Fixed seed. Different rules each format — pick your fight.
          </p>
        </motion.div>

        {/* Lifetime badge row */}
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.1 }}
          className="bg-[#0D1220] border border-[#2D3748] rounded-2xl p-4 mb-6"
        >
          <div className="flex items-center justify-between mb-3">
            <div className="text-[10px] uppercase tracking-[0.3em] text-[#C8A84B]/60">Lifetime</div>
            <div className="flex items-center gap-3 text-[11px] text-[#8899AA]">
              <span><span className="text-white font-semibold">{effectiveLifetime.entered}</span> entered</span>
              <span className="text-[#2D3748]">·</span>
              <span><span className="text-emerald-300 font-semibold">{effectiveLifetime.won}</span> won</span>
              <span className="text-[#2D3748]">·</span>
              <span><span className="text-[#C8A84B] font-semibold">{effectiveLifetime.streak}</span>w streak</span>
              <span className="text-[#2D3748]">·</span>
              <span><span className="text-white font-semibold">{unlockedCount}</span>/8 badges</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {badges.map(b => (
              <div
                key={b.id}
                title={`${b.label} — ${b.description}`}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[11px] ${
                  b.unlocked
                    ? 'border-[#C8A84B]/50 bg-[#C8A84B]/10 text-[#C8A84B]'
                    : 'border-[#1C2333] bg-transparent text-[#5A6878]'
                }`}
              >
                <span className="text-base leading-none">{b.icon}</span>
                <span className="font-medium">{b.label}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <div className="space-y-3">
          {items.map(({ scenario, status, meta, joined }, i) => {
            const isEnded = status.state === 'ended' || meta.finished || meta.eliminated
            const formatColor = FORMAT_TAG_COLOR[scenario.format] || ''
            return (
              <motion.button
                key={scenario.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.05 }}
                onClick={() => onOpen(scenario)}
                disabled={status.state === 'upcoming' && !joined}
                className={`w-full text-left bg-[#0D1220] border border-[#2D3748] rounded-2xl p-5 transition-all
                  ${status.state === 'upcoming' && !joined
                    ? 'opacity-60 cursor-not-allowed'
                    : 'hover:bg-[#111827] hover:border-[#C8A84B]/40 active:scale-[0.995]'
                  }`}
              >
                <div className="flex items-start justify-between gap-4 mb-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <span
                        className="font-serif text-[#F7FAFC] text-xl"
                        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                      >
                        {scenario.title}
                      </span>
                      <span className={`text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-md border ${formatColor}`}>
                        {FORMAT_LABEL[scenario.format]}
                      </span>
                    </div>
                    <div className="text-[#C8A84B]/70 text-xs italic mb-2">{scenario.tagline}</div>
                    <p className="text-[#A0AEC0] text-[13px] leading-relaxed">{scenario.description}</p>
                  </div>
                  <div className="flex flex-col items-end gap-1 shrink-0">
                    <StatusChip status={status.state} />
                    {meta.eliminated && (
                      <span className="text-[10px] uppercase tracking-widest text-rose-400">Eliminated</span>
                    )}
                    {joined && !meta.eliminated && status.state !== 'ended' && (
                      <span className="text-[10px] uppercase tracking-widest text-[#C8A84B]">Entered</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] text-[#8899AA] pt-3 border-t border-[#1C2333]">
                  <div className="flex items-center gap-3 flex-wrap">
                    <span>{formatDate(status.start)} → {formatDate(status.end)}</span>
                    <span className="text-[#2D3748]">·</span>
                    <span>{scenario.durationDays}d</span>
                    <span className="text-[#2D3748]">·</span>
                    <span>{scenario.simulatedEntrants} entrants</span>
                  </div>
                  <div className="text-[#C8A84B]/70 font-semibold">
                    {joined ? 'Resume →' : isEnded ? 'View result →' : 'Join →'}
                  </div>
                </div>
              </motion.button>
            )
          })}
        </div>

        <div className="mt-10 text-center text-[10px] text-[#5A6878] uppercase tracking-[0.3em]">
          Three formats. One platform. Pick your fight.
        </div>
      </div>
    </div>
  )
}
