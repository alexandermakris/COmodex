// LeagueLegacyView.jsx — Online F8: Hall of Fame
//
// Browses every locally-archived completed league. Tapping one opens
// the standings page (frozen final results).

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
import {
  gold, surface, text as ink, type as type_, status as st, cls,
} from '../../styles/tokens.js'
import { readLegacy } from '../../engine/leagueLegacy.js'

function dateLabel(ts) {
  try {
    const d = new Date(ts)
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
  } catch { return '' }
}

function StandingsTable({ entry }) {
  return (
    <div className="flex flex-col gap-1.5">
      {entry.standings.map(s => {
        const podium = s.position <= 3
        const accent = s.position === 1 ? gold.warm : (podium ? gold.base : ink.faint)
        return (
          <div
            key={s.user_id || s.position}
            className="flex items-center gap-3 px-3 py-2 rounded-lg"
            style={{
              background: s.user_id === entry.me_id ? gold.faint : surface.deep,
              border: `1px solid ${s.user_id === entry.me_id ? gold.edge : surface.border}`,
            }}
          >
            <div
              className="w-8 tabular-nums text-right"
              style={{
                color: accent,
                fontFamily: type_.mono,
                fontSize: 12,
                fontWeight: podium ? 700 : 500,
              }}
            >
              #{s.position}
            </div>
            <div className="flex-1 truncate" style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 13 }}>
              {s.display_name}
            </div>
            <div className="tabular-nums text-right" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 12 }}>
              {fmtUSD(s.equity || 0, { decimals: 0 })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function LegacyCard({ entry, onOpen }) {
  const champion = entry.standings[0]
  return (
    <motion.button
      onClick={() => onOpen(entry)}
      whileHover={{ y: -2 }}
      className="text-left rounded-2xl p-5 transition-all"
      style={{
        background: surface.raised,
        border: `1px solid ${entry.theme_accent ? entry.theme_accent + '55' : surface.borderHi}`,
      }}
    >
      <div
        className="mb-1 text-[10px]"
        style={{
          color: entry.theme_accent || ink.faint,
          fontFamily: type_.mono,
          letterSpacing: '0.18em',
          textTransform: 'uppercase',
        }}
      >
        {entry.theme_name || FORMAT_LABEL[entry.format] || 'Standard'}
      </div>
      <div
        className="mb-2"
        style={{
          color: ink.hi,
          fontFamily: type_.serif,
          fontSize: 19,
          fontWeight: 500,
        }}
      >
        {entry.name}
      </div>
      <div className="flex items-center gap-1.5 text-[12px]" style={{ color: ink.body }}>
        <span>🥇</span>
        <span style={{ color: gold.warm }}>{champion?.display_name || 'Champion'}</span>
        <span style={{ color: ink.ghost }}>·</span>
        <span style={{ color: ink.faint, fontFamily: type_.mono }}>{dateLabel(entry.ended_at)}</span>
      </div>
    </motion.button>
  )
}

export default function LeagueLegacyView({ onExit }) {
  const entries = useMemo(() => readLegacy(), [])
  const [open, setOpen] = useState(null)

  if (open) {
    const champion = open.standings[0]
    return (
      <div className={cls.page}>
        <div className="max-w-2xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
          <div className="flex items-center justify-between mb-8">
            <button
              onClick={() => setOpen(null)}
              className="text-[14px]"
              style={{ color: ink.muted }}
            >
              ← Hall of Fame
            </button>
            <div className={cls.ceremonialLabel}>COmodex</div>
          </div>
          <div
            className="rounded-3xl p-7 sm:p-10 mb-6"
            style={{
              background: `linear-gradient(165deg, ${open.theme_accent || gold.base}24 0%, ${surface.raised} 60%, ${surface.deep} 100%)`,
              border: `1px solid ${open.theme_accent || gold.edge}`,
            }}
          >
            <div
              className="mb-2 text-[11px]"
              style={{
                color: open.theme_accent || gold.warm,
                fontFamily: type_.mono,
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
              }}
            >
              Champion of
            </div>
            <h1
              style={{
                color: ink.hi,
                fontFamily: type_.serif,
                fontSize: 'clamp(2rem, 5vw, 2.8rem)',
                fontWeight: 500,
                lineHeight: 1.05,
              }}
            >
              {open.name}
            </h1>
            <div className="mt-6 flex items-baseline gap-3">
              <span style={{ fontSize: 28 }}>🏆</span>
              <span
                style={{
                  color: gold.warm,
                  fontFamily: type_.serif,
                  fontSize: 28,
                  fontWeight: 500,
                }}
              >
                {champion?.display_name || 'Champion'}
              </span>
              <span
                className="tabular-nums"
                style={{
                  color: ink.faint,
                  fontFamily: type_.mono,
                  fontSize: 13,
                  marginLeft: 'auto',
                }}
              >
                {dateLabel(open.ended_at)}
              </span>
            </div>
          </div>
          <StandingsTable entry={open} />
        </div>
      </div>
    )
  }

  return (
    <div className={cls.page}>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        <div className="flex items-center justify-between mb-8">
          <button onClick={onExit} className="text-[14px]" style={{ color: ink.muted }}>
            ← Online competitive
          </button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        <motion.header initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mb-10">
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
            🎖️ Hall of Fame
          </div>
          <h1
            style={{
              color: gold.base,
              fontFamily: type_.serif,
              fontSize: 'clamp(2.4rem, 6vw, 3.4rem)',
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            Every league, archived.
          </h1>
          <p className="max-w-2xl mt-3" style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}>
            Every finished league lives here. Winners enshrined, standings frozen. Year two of a society starts by re-reading year one.
          </p>
        </motion.header>

        {entries.length === 0 ? (
          <div
            className="rounded-2xl px-6 py-12 text-center"
            style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}
          >
            <div style={{ color: ink.faint, fontSize: 14 }}>
              No leagues finished yet. Win one — it lives here forever.
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {entries.map(e => (
              <LegacyCard key={e.league_id} entry={e} onOpen={setOpen} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
