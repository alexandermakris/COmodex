/**
 * SeasonAwards.jsx — End-of-season MVP awards card.
 *
 * Renders alongside (or above) the standings at league season end. Shows
 * the four extra awards next to the season trophy:
 *   - Sniper of the Season
 *   - Iron Stomach
 *   - Comeback
 *   - Oracle
 */
import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { computeSeasonAwards } from '../../engine/leagueAwards.js'
import { loadProfile } from '../../state/playerProfile.js'

function loadSelfState(leagueId) {
  try {
    const raw = localStorage.getItem(`commodex_league_career__${leagueId}`)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

const AWARDS = [
  {
    key: 'winner',
    title: 'Season Winner',
    glyph: '♛',
    accent: '#C8A84B',
    detail: (a) => a.winner ? `${a.winner.name} — $${a.winner.equity.toLocaleString('en-US')}` : null,
  },
  {
    key: 'sniper',
    title: 'Sniper of the Season',
    glyph: '✦',
    accent: '#E07F3A',
    detail: (a) => a.sniper?.detail,
  },
  {
    key: 'ironStomach',
    title: 'Iron Stomach',
    glyph: '◆',
    accent: '#7A9D54',
    detail: (a) => a.ironStomach?.detail,
  },
  {
    key: 'comeback',
    title: 'Comeback of the Season',
    glyph: '◈',
    accent: '#7B68C4',
    detail: (a) => a.comeback?.detail,
  },
  {
    key: 'oracle',
    title: 'The Oracle',
    glyph: '◇',
    accent: '#3FA68A',
    detail: (a) => a.oracle?.detail,
  },
]

export default function SeasonAwards({ league }) {
  const [awards, setAwards] = useState(null)
  const profile = useMemo(() => loadProfile(), [])

  useEffect(() => {
    if (!league) return
    const selfState = loadSelfState(league.id)
    const result = computeSeasonAwards(league, { selfName: profile?.name, selfState })
    setAwards(result)
  }, [league?.id, league?.members?.length, profile?.name])

  if (!awards) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-gradient-to-br from-[#0D1220] to-[#1A1F2E] border border-[#C8A84B]/30 p-5 mb-6"
      style={{ boxShadow: 'inset 4px 0 0 #C8A84B' }}
    >
      <div className="text-[10px] uppercase tracking-[0.4em] text-[#C8A84B]/60 mb-1">Season Awards</div>
      <h2
        className="font-serif text-[#C8A84B] text-xl mb-4"
        style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
      >
        The {league.seasonYear} Honours
      </h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {AWARDS.map(def => {
          const award = awards[def.key]
          const detail = def.detail(awards)
          if (!award && def.key !== 'winner') return (
            <AwardCard key={def.key} def={def} name="No nominee" detail="Not enough data this season." dim />
          )
          if (!detail) return null
          const name = award?.name || (def.key === 'winner' ? awards.winner?.name : '—')
          return (
            <AwardCard key={def.key} def={def} name={name} detail={detail} />
          )
        })}
      </div>
    </motion.div>
  )
}

function AwardCard({ def, name, detail, dim = false }) {
  return (
    <div
      className={`rounded-xl border p-3 ${dim ? 'opacity-50' : ''}`}
      style={{ backgroundColor: '#0A0E1A', borderColor: `${def.accent}55` }}
    >
      <div className="flex items-start gap-3">
        <div
          className="font-serif text-3xl select-none leading-none mt-0.5"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", color: def.accent }}
        >
          {def.glyph}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-widest mb-0.5" style={{ color: def.accent }}>
            {def.title}
          </div>
          <div className="font-serif text-[#F7FAFC] text-base truncate"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {name}
          </div>
          <div className="text-[#A0AEC0] text-xs leading-relaxed mt-1">{detail}</div>
        </div>
      </div>
    </div>
  )
}
