// CohortSidebar.jsx — Career v2 Phase 2: the named NPC cohort UI.
//
// Sidebar rail showing the 5 NPC peers + you, ranked by this-quarter
// Sortino-flavoured score. Pinned at top: your slot status (rank +
// promotion path). Each row is tappable to expand for detail.
//
// Read-only in Phase 2 — doesn't yet gate promotion (that's Phase 4).

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { rankedCohort, PERSONALITY_META } from '../engine/careerCohort.js'
import { fmtUSD } from '../utils/format.js'

function pctReturn(r) {
  const sign = r >= 0 ? '+' : ''
  return `${sign}${(r * 100).toFixed(1)}%`
}

function statusForPosition(position, total) {
  if (position == null) return { label: '—', color: '#A6A5A9' }
  if (position === 1) return { label: 'Top of cohort', color: '#EEB765' }
  if (position <= Math.ceil(total / 3)) return { label: 'Promotion zone', color: '#48BB78' }
  if (position >= total - 1) return { label: 'At risk', color: '#FC8181' }
  return { label: 'Mid-pack', color: '#A6A5A9' }
}

function MemberRow({ row, isMe, expanded, onClick }) {
  const personality = PERSONALITY_META[row.personality]
  const accent = isMe
    ? '#EEB765'
    : (row.position === 1 ? '#F2C778' : (row.position >= 5 ? '#FC8181' : '#A6A5A9'))
  return (
    <motion.button
      layout
      onClick={onClick}
      className="w-full text-left px-3 py-2 transition-colors"
      style={{
        background: isMe ? 'rgba(238,183,101,0.10)' : (expanded ? 'rgba(255,255,255,0.04)' : 'transparent'),
        borderLeft: isMe ? '3px solid #EEB765' : '3px solid transparent',
        borderBottom: '1px solid #181D22',
      }}
    >
      <div className="flex items-center gap-2.5">
        <div
          className="w-6 text-right tabular-nums"
          style={{
            color: accent,
            fontFamily: 'JetBrains Mono, monospace',
            fontSize: 12,
            fontWeight: row.position === 1 || isMe ? 600 : 400,
          }}
        >
          #{row.position}
        </div>
        <div className="flex-1 min-w-0">
          <div
            className="truncate"
            style={{
              color: isMe ? '#FCFBFA' : '#D3D2D2',
              fontFamily: 'Playfair Display, serif',
              fontSize: 13,
              fontWeight: isMe ? 600 : 400,
            }}
          >
            {row.name}
            {isMe && (
              <span
                className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded-full align-middle"
                style={{ color: '#F2C778', background: 'rgba(238,183,101,0.15)', border: '1px solid rgba(238,183,101,0.30)' }}
              >
                YOU
              </span>
            )}
          </div>
          {personality && !isMe && (
            <div className="text-[9px]" style={{ color: '#85858A', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
              {personality.label}
            </div>
          )}
        </div>
        <div className="text-right">
          <div
            className="tabular-nums"
            style={{
              color: row.return >= 0 ? '#48BB78' : '#FC8181',
              fontFamily: 'JetBrains Mono, monospace',
              fontSize: 11,
              fontWeight: 600,
            }}
          >
            {pctReturn(row.return)}
          </div>
          <div className="text-[9px]" style={{ color: '#85858A', fontFamily: 'JetBrains Mono, monospace' }}>
            score {row.score.toFixed(2)}
          </div>
        </div>
      </div>
      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden mt-2 text-[11px]"
            style={{ color: '#D3D2D2', lineHeight: 1.5 }}
          >
            <div className="px-1 py-1.5 rounded" style={{ background: 'rgba(0,0,0,0.18)' }}>
              <div className="flex justify-between gap-2">
                <span style={{ color: '#85858A' }}>Equity</span>
                <span className="tabular-nums" style={{ color: '#FCFBFA', fontFamily: 'JetBrains Mono, monospace' }}>{fmtUSD(row.equity, { decimals: 0 })}</span>
              </div>
              <div className="flex justify-between gap-2 mt-1">
                <span style={{ color: '#85858A' }}>Quarters in band</span>
                <span className="tabular-nums" style={{ color: '#FCFBFA', fontFamily: 'JetBrains Mono, monospace' }}>{row.quartersInBand || 0}</span>
              </div>
              {!isMe && personality && (
                <div className="mt-1.5 italic" style={{ color: '#A6A5A9', fontFamily: 'Playfair Display, serif' }}>
                  Style: {personality.label.toLowerCase()} — daily vol ±{(personality.dailyVol * 100).toFixed(1)}%, drawdown ratio {personality.ddImpliedRatio.toFixed(1)}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export default function CohortSidebar() {
  const { state } = useStore()
  const cohort = state.careerCohort
  const [openId, setOpenId] = useState(null)

  const ranked = useMemo(() => cohort ? rankedCohort(cohort) : [], [cohort])
  const myRow = ranked.find(r => r.isPlayer)
  const status = statusForPosition(myRow?.position, ranked.length)

  if (!cohort || ranked.length === 0) return null

  return (
    <div
      className="rounded-2xl overflow-hidden"
      style={{
        background: '#071017',
        border: '1px solid #282D33',
      }}
    >
      {/* Header / status */}
      <div className="px-3 py-2.5" style={{ borderBottom: '1px solid #181D22' }}>
        <div className="flex items-baseline justify-between">
          <span style={{ color: '#F2C778', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
            Your cohort
          </span>
          <span className="text-[9px]" style={{ color: '#85858A', fontFamily: 'JetBrains Mono, monospace' }}>
            {ranked.length} traders
          </span>
        </div>
        {myRow && (
          <div className="mt-1.5 text-[11px]" style={{ color: '#D3D2D2' }}>
            You are <span style={{ color: status.color, fontWeight: 600 }}>#{myRow.position} of {ranked.length}</span> ·{' '}
            <span style={{ color: status.color }}>{status.label}</span>
          </div>
        )}
      </div>

      {/* Member list */}
      <div>
        {ranked.map(row => (
          <MemberRow
            key={row.memberId}
            row={row}
            isMe={row.isPlayer}
            expanded={openId === row.memberId}
            onClick={() => setOpenId(openId === row.memberId ? null : row.memberId)}
          />
        ))}
      </div>

      <div className="px-3 py-1.5 text-[9px] italic" style={{ color: '#5F6165', borderTop: '1px solid #181D22' }}>
        Cohort updates daily. Promotion gates land in v2 Phase 4.
      </div>
    </div>
  )
}
