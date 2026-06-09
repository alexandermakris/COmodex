// RivalWatch.jsx — Marcus Webb rival tracker panel
// Bloomberg-terminal-style weekly head-to-head comparison

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const WEBB_AHEAD_COMMENTS = [
  "Still in the learning phase, are we?",
  "Your thesis was interesting. Wrong, but interesting.",
  "I closed CRUDE at the top this week. Did you hold through the reversal?",
  "Another week, another gap.",
  "You're getting better. Slowly.",
]

const PLAYER_AHEAD_COMMENTS = [
  "Enjoy it. Markets are mean-reverting.",
  "Bold call on that position. Let's see if it holds.",
  "I was on the wrong side this week. Won't happen again.",
  "You had information I didn't, or you got lucky. I'm betting on lucky.",
  "Nice week. I'll be watching Monday.",
]

function formatPnl(val) {
  const abs = Math.abs(Math.round(val))
  const sign = val >= 0 ? '+' : '-'
  return `${sign}£${abs.toLocaleString()}`
}

function formatPct(val) {
  return `${val >= 0 ? '+' : ''}${val.toFixed(1)}%`
}

export default function RivalWatch() {
  const { state } = useStore()

  const dayIndex = state.dayIndex || 0
  const week = Math.floor(dayIndex / 5) + 1
  const weekProgress = Math.min((dayIndex % 5) / 5, 1)

  const marcus = (state.rivals || []).find(r => r.name === 'Marcus Webb')

  // No Marcus yet — show teaser
  if (!marcus) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        className="card"
        style={{
          background: 'linear-gradient(135deg, #FCF8EE 0%, #EBE0C6 100%)',
          border: '1px solid #1F2937',
          borderRadius: 8,
          padding: '16px 20px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
          <span style={{ color: '#A07D18', fontFamily: 'monospace', fontSize: 11, fontWeight: 700, letterSpacing: 2 }}>
            RIVAL WATCH
          </span>
          <span style={{ color: '#374151', fontFamily: 'monospace', fontSize: 10 }}>—</span>
          <span style={{ color: '#4B5563', fontFamily: 'monospace', fontSize: 10 }}>
            WEEK {week}
          </span>
        </div>
        <p style={{ color: '#6B7280', fontFamily: 'monospace', fontSize: 11, margin: 0, lineHeight: 1.6 }}>
          A rival has been watching your P&amp;L from across the desk.
          <br />
          <span style={{ color: '#9CA3AF' }}>They haven't introduced themselves yet.</span>
        </p>
        <div style={{ marginTop: 12, borderTop: '1px solid #1F2937', paddingTop: 10 }}>
          <span style={{ color: '#374151', fontFamily: 'monospace', fontSize: 10, letterSpacing: 1 }}>
            SIGNAL DETECTED — IDENTITY UNKNOWN
          </span>
        </div>
      </motion.div>
    )
  }

  // Compute P&L figures
  const startingEquity = state.startingEquity || 10000
  const playerCash = state.portfolio?.cash ?? startingEquity
  const playerPnl = playerCash - startingEquity
  const webbPnl = marcus.pnl || 0

  const playerAhead = playerPnl > webbPnl
  const gap = playerPnl - webbPnl           // positive = player leads
  const gapAbs = Math.abs(gap)

  // Gap as % of the loser's position (avoid /0)
  const base = Math.max(Math.abs(Math.min(playerPnl, webbPnl)), 100)
  const gapPct = (gapAbs / base) * 100

  // Progress bar: how much of the week has closed
  const progressPct = Math.round(weekProgress * 100)

  // Cycle comment by week index
  const commentPool = playerAhead ? PLAYER_AHEAD_COMMENTS : WEBB_AHEAD_COMMENTS
  const commentIdx = Math.floor(dayIndex / 5) % commentPool.length
  const comment = commentPool[commentIdx]

  // Approximate win rate from closed trades
  const closed = state.closedTrades || []
  const wins = closed.filter(t => t.pnl > 0).length
  const winRate = closed.length > 0 ? Math.round((wins / closed.length) * 100) : null

  const GOLD = '#A07D18'
  const GREEN = '#2E9D5A'
  const AMBER = '#F6AD55'
  const DIM = '#4B5563'
  const TEXT = '#2E3C30'
  const MUTED = '#9CA3AF'
  const CARD_BG = 'linear-gradient(135deg, #FCF8EE 0%, #EBE0C6 100%)'
  const BORDER = '#1F2937'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      style={{
        background: CARD_BG,
        border: `1px solid ${BORDER}`,
        borderRadius: 8,
        overflow: 'hidden',
        fontFamily: 'monospace',
      }}
    >
      {/* Header */}
      <div style={{
        padding: '10px 16px',
        borderBottom: `1px solid ${BORDER}`,
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: GOLD, fontSize: 11, fontWeight: 700, letterSpacing: 2 }}>
            RIVAL WATCH
          </span>
          <span style={{ color: DIM, fontSize: 10 }}>—</span>
          <span style={{ color: MUTED, fontSize: 10, letterSpacing: 1 }}>WEEK {week}</span>
        </div>
        <span style={{ color: DIM, fontSize: 10 }}>
          "Marcus Webb is watching your P&amp;L"
        </span>
      </div>

      {/* Head-to-head row */}
      <div style={{
        padding: '14px 16px',
        display: 'grid',
        gridTemplateColumns: '1fr auto 1fr',
        alignItems: 'center',
        gap: 8,
        borderBottom: `1px solid ${BORDER}`,
      }}>
        {/* Player column */}
        <div>
          <div style={{ color: MUTED, fontSize: 9, letterSpacing: 2, marginBottom: 4 }}>YOU</div>
          <div style={{
            color: playerAhead ? GREEN : '#BE3A2B',
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: -0.5,
          }}>
            {formatPnl(playerPnl)}
          </div>
          <div style={{ color: MUTED, fontSize: 10, marginTop: 3 }}>{state.rank || 'Analyst'}</div>
          {winRate !== null && (
            <div style={{ color: DIM, fontSize: 9, marginTop: 2 }}>
              Win rate: <span style={{ color: MUTED }}>{winRate}%</span>
            </div>
          )}
        </div>

        {/* vs. divider */}
        <div style={{ color: DIM, fontSize: 12, fontWeight: 700, textAlign: 'center' }}>vs.</div>

        {/* Webb column */}
        <div style={{ textAlign: 'right' }}>
          <div style={{ color: MUTED, fontSize: 9, letterSpacing: 2, marginBottom: 4 }}>MARCUS WEBB</div>
          <div style={{
            color: playerAhead ? '#BE3A2B' : GOLD,
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: -0.5,
          }}>
            {formatPnl(webbPnl)}
          </div>
          <div style={{ color: MUTED, fontSize: 10, marginTop: 3 }}>{marcus.rank || 'Junior'}</div>
          <div style={{ color: DIM, fontSize: 9, marginTop: 2 }}>
            Win rate: <span style={{ color: MUTED }}>~</span>
          </div>
        </div>
      </div>

      {/* Gap + progress */}
      <div style={{
        padding: '12px 16px',
        borderBottom: `1px solid ${BORDER}`,
      }}>
        {/* Gap line */}
        <div style={{ marginBottom: 10 }}>
          {playerAhead ? (
            <span style={{ color: GREEN, fontSize: 11, fontWeight: 600 }}>
              You lead by {formatPnl(gapAbs)}{' '}
              <span style={{ color: DIM, fontWeight: 400 }}>({formatPct(gapPct)})</span>
            </span>
          ) : gap === 0 ? (
            <span style={{ color: MUTED, fontSize: 11 }}>Dead even.</span>
          ) : (
            <span style={{ color: AMBER, fontSize: 11, fontWeight: 600 }}>
              Gap: Webb leads by {formatPnl(gapAbs)}{' '}
              <span style={{ color: DIM, fontWeight: 400 }}>({formatPct(gapPct)})</span>
            </span>
          )}
        </div>

        {/* Week progress bar */}
        <div>
          <div style={{
            width: '100%',
            height: 6,
            background: '#1F2937',
            borderRadius: 3,
            overflow: 'hidden',
          }}>
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.6, ease: 'easeOut', delay: 0.1 }}
              style={{
                height: '100%',
                background: playerAhead
                  ? 'linear-gradient(90deg, #276749, #2E9D5A)'
                  : 'linear-gradient(90deg, #744210, #A07D18)',
                borderRadius: 3,
              }}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 4 }}>
            <span style={{ color: DIM, fontSize: 9, letterSpacing: 1 }}>WEEK OPEN</span>
            <span style={{ color: MUTED, fontSize: 9 }}>{progressPct}% closed</span>
            <span style={{ color: DIM, fontSize: 9, letterSpacing: 1 }}>WEEK CLOSE</span>
          </div>
        </div>
      </div>

      {/* Webb status line */}
      <div style={{
        padding: '8px 16px',
        borderBottom: `1px solid ${BORDER}`,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}>
        {playerAhead ? (
          <>
            <span style={{
              display: 'inline-block',
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: GREEN,
              flexShrink: 0,
            }} />
            <span style={{ color: GREEN, fontSize: 10, fontWeight: 600, letterSpacing: 1 }}>
              Webb is rattled.
            </span>
          </>
        ) : (
          <>
            <span style={{
              display: 'inline-block',
              width: 6,
              height: 6,
              borderRadius: '50%',
              background: AMBER,
              flexShrink: 0,
            }} />
            <span style={{ color: AMBER, fontSize: 10, fontWeight: 600, letterSpacing: 1 }}>
              Webb is watching you sweat.
            </span>
          </>
        )}
      </div>

      {/* Webb comment */}
      <div style={{ padding: '12px 16px' }}>
        <div style={{ color: DIM, fontSize: 9, letterSpacing: 2, marginBottom: 6 }}>
          WEBB'S DESK COMMENT THIS WEEK
        </div>
        <div style={{
          color: TEXT,
          fontSize: 11,
          lineHeight: 1.6,
          borderLeft: `2px solid ${playerAhead ? GREEN : GOLD}`,
          paddingLeft: 10,
          fontStyle: 'italic',
        }}>
          "{comment}"
        </div>
      </div>
    </motion.div>
  )
}

// ─── Compact inline badge ────────────────────────────────────────────────────
// Usage: <RivalWatchBadge /> anywhere in StatsPage / DailyLoop

export function RivalWatchBadge() {
  const { state } = useStore()

  const marcus = (state.rivals || []).find(r => r.name === 'Marcus Webb')
  if (!marcus) {
    return (
      <span style={{
        fontFamily: 'monospace',
        fontSize: 10,
        color: '#4B5563',
        letterSpacing: 1,
      }}>
        RIVAL WATCH — pending
      </span>
    )
  }

  const startingEquity = state.startingEquity || 10000
  const playerCash = state.portfolio?.cash ?? startingEquity
  const playerPnl = playerCash - startingEquity
  const webbPnl = marcus.pnl || 0
  const gap = playerPnl - webbPnl

  const GREEN = '#2E9D5A'
  const AMBER = '#F6AD55'
  const GOLD = '#A07D18'
  const MUTED = '#9CA3AF'

  return (
    <span style={{ fontFamily: 'monospace', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <span style={{ color: GOLD, fontWeight: 700, letterSpacing: 1 }}>Webb:</span>
      <span style={{ color: webbPnl >= 0 ? GREEN : '#BE3A2B' }}>
        {webbPnl >= 0 ? '+' : ''}£{Math.round(webbPnl).toLocaleString()}
      </span>
      <span style={{ color: '#374151' }}>|</span>
      <span style={{ color: MUTED }}>You:</span>
      <span style={{ color: playerPnl >= 0 ? GREEN : '#BE3A2B' }}>
        {playerPnl >= 0 ? '+' : ''}£{Math.round(playerPnl).toLocaleString()}
      </span>
      {gap !== 0 && (
        <span style={{ color: gap > 0 ? GREEN : AMBER, fontWeight: 600 }}>
          {gap > 0
            ? `▲ £${Math.round(gap).toLocaleString()} ahead`
            : `▼ £${Math.round(Math.abs(gap)).toLocaleString()} behind`}
        </span>
      )}
    </span>
  )
}
