// CohortPromotionStatus.jsx — Career v2 Phase 4: cohort-relative
// promotion status. Diagnostic panel that explains what's blocking
// the player's next promotion. Visible at all times so the player
// always knows where they stand.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { checkCohortPromotion, checkManageOut, nextRankAfter, COHORT_PROMOTION } from '../engine/cohortPromotion.js'

function StatusBadge({ status }) {
  const map = {
    ready:     { label: 'PROMOTABLE', colour: '#48BB78', bg: 'rgba(72,187,120,0.12)' },
    waiting:   { label: 'WAITING',    colour: '#F2C778', bg: 'rgba(232,197,107,0.12)' },
    building:  { label: 'BUILDING',   colour: '#63B3ED', bg: 'rgba(99,179,237,0.12)' },
    at_risk:   { label: 'AT RISK',    colour: '#FC8181', bg: 'rgba(252,129,129,0.12)' },
    terminal:  { label: 'PARTNER',    colour: '#EEB765', bg: 'rgba(238,183,101,0.12)' },
  }
  const s = map[status] || map.building
  return (
    <span
      className="px-2 py-0.5 rounded-full text-[9px] font-bold"
      style={{ color: s.colour, background: s.bg, border: `1px solid ${s.colour}55`, letterSpacing: '0.16em' }}
    >
      {s.label}
    </span>
  )
}

function PromotionGate({ label, current, required, unit, ok }) {
  return (
    <div className="flex items-baseline justify-between text-[11px]" style={{ color: '#D3D2D2' }}>
      <span>{label}</span>
      <span className="tabular-nums" style={{ color: ok ? '#48BB78' : '#A6A5A9', fontFamily: 'JetBrains Mono, monospace' }}>
        {current}{unit ? ` ${unit}` : ''} <span style={{ color: '#5F6165' }}>/ {required}{unit ? ` ${unit}` : ''}</span>
      </span>
    </div>
  )
}

export default function CohortPromotionStatus() {
  const { state } = useStore()
  const rankId = state.rank || 'intern'
  const next = nextRankAfter(rankId)
  if (!next) {
    return (
      <div className="rounded-2xl p-3" style={{ background: '#071017', border: '1px solid #282D33' }}>
        <div className="flex items-baseline justify-between mb-1">
          <span style={{ color: '#F2C778', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
            Rank
          </span>
          <StatusBadge status="terminal" />
        </div>
        <div style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif', fontSize: 15 }}>
          Partner — terminal.
        </div>
      </div>
    )
  }

  const result = checkCohortPromotion(state)
  const cfg = COHORT_PROMOTION[rankId]
  const manageOut = checkManageOut(state)

  let status = 'building'
  if (result.eligible) status = 'ready'
  else if (result.blockedBy === 'waiting_for_slot') status = 'waiting'
  if (manageOut.atRisk && manageOut.severity !== 'safe') status = 'at_risk'

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl p-3"
      style={{ background: '#071017', border: status === 'at_risk' ? '1px solid rgba(252,129,129,0.5)' : '1px solid #282D33' }}
    >
      <div className="flex items-baseline justify-between mb-1.5">
        <span style={{ color: '#F2C778', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          → {next.label}
        </span>
        <StatusBadge status={status} />
      </div>

      {result.eligible ? (
        <div style={{ color: '#48BB78', fontSize: 12, fontFamily: 'Playfair Display, serif', fontStyle: 'italic' }}>
          You're in line. The Call should come at the next quarterly review.
        </div>
      ) : (
        <div className="flex flex-col gap-1 mt-1">
          {cfg && (
            <PromotionGate
              label="Cohort position"
              current={result.position ? `#${result.position}` : '—'}
              required={`top ${cfg.topN}`}
              ok={result.position && result.position <= cfg.topN}
            />
          )}
          {cfg && (
            <PromotionGate
              label="Tenure in rank"
              current={result.daysInRank || (state.dayIndex - (state.lastPromotionDay || 0))}
              required={cfg.minTenureDays}
              unit="d"
              ok={(result.daysInRank || (state.dayIndex - (state.lastPromotionDay || 0))) >= cfg.minTenureDays}
            />
          )}
          {cfg && (
            <PromotionGate
              label="Consecutive quarters"
              current={state.cohortQuartersInBand || 0}
              required={cfg.consecutiveQuarters}
              ok={(state.cohortQuartersInBand || 0) >= cfg.consecutiveQuarters}
            />
          )}
          {cfg?.slotOpenPerYear != null && (
            <PromotionGate
              label="Slot above"
              current={state.cohortSlotOpen ? 'OPEN' : 'taken'}
              required="open"
              ok={!!state.cohortSlotOpen}
            />
          )}
        </div>
      )}

      {manageOut.atRisk && manageOut.severity !== 'safe' && (
        <div
          className="mt-2 px-2 py-1.5 rounded-md text-[11px] italic flex items-start gap-1.5"
          style={{
            background: 'rgba(252,129,129,0.10)',
            border: '1px solid rgba(252,129,129,0.30)',
            color: '#FEB2B2',
            fontFamily: 'Playfair Display, serif',
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 mt-0.5">
            <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          <span>
            {manageOut.severity === 'fired' && 'Performance Improvement Plan failed. The MD wants a meeting.'}
            {manageOut.severity === 'pip'    && 'On formal PIP. ' + manageOut.quartersAtBottom + ' quarters at the bottom of the cohort.'}
            {manageOut.severity === 'talked' && 'The MD has flagged your trajectory. Quiet conversation pending.'}
          </span>
        </div>
      )}
    </motion.div>
  )
}
