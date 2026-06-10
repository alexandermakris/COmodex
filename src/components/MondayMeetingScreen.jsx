// MondayMeetingScreen.jsx — Weekly blocking screen shown when state.mondayMeeting
// is non-null. The MD reviews desk performance before the player begins the week.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'

export default function MondayMeetingScreen() {
  const { state, dispatch } = useStore()
  const meeting = state.mondayMeeting

  if (!meeting) return null

  const {
    weekLabel,
    playerPnl,
    deskAvgPnl,
    playerRank,
    deskSize,
    weekWinRate,
    mdComment,
    mdSentiment,
    challengeForWeek,
  } = meeting

  const mdName = state.flags?.mdName ?? 'Your MD'
  const sentimentClass =
    mdSentiment === 'positive' ? 'text-profit' :
    mdSentiment === 'negative' ? 'text-loss' :
    'text-gold'
  const sentimentLabel =
    mdSentiment === 'positive' ? 'Positive' :
    mdSentiment === 'negative' ? 'Concerned' :
    'Neutral'

  // Bar widths: normalise both P&Ls to a max of 100%
  const maxPnl = Math.max(Math.abs(playerPnl), Math.abs(deskAvgPnl), 1)
  const playerBarPct = Math.round((Math.abs(playerPnl) / maxPnl) * 100)
  const deskBarPct   = Math.round((Math.abs(deskAvgPnl) / maxPnl) * 100)

  function dismiss() {
    dispatch({ type: 'DISMISS_MONDAY_MEETING' })
  }

  return (
    <div className="fixed inset-0 z-40 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
        className="card max-w-3xl w-full mx-auto p-8 space-y-6"
      >
        {/* Header */}
        <div>
          <div className="text-micro uppercase tracking-[0.35em] text-text-secondary">
            Monday Morning
          </div>
          <div className="text-h font-semibold text-gold">{weekLabel}</div>
        </div>

        {/* Two-column top section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left — P&L + Win Rate */}
          <div className="bg-bg-secondary border border-border rounded-xl p-5 space-y-3">
            <div className="text-micro uppercase text-text-secondary tracking-wider">
              Your P&L This Week
            </div>
            <div className={`mono text-cinema font-bold ${pnlColour(playerPnl)}`}>
              {fmtUSD(playerPnl, { sign: true, decimals: 0 })}
            </div>
            <div className="flex items-center gap-3">
              <div className="text-micro text-text-secondary uppercase">Win Rate</div>
              <div className={`mono text-data font-semibold ${weekWinRate >= 0.5 ? 'text-profit' : 'text-loss'}`}>
                {fmtPct(weekWinRate, { sign: false, decimals: 0 })}
              </div>
            </div>
          </div>

          {/* Right — Desk ranking */}
          <div className="bg-bg-secondary border border-border rounded-xl p-5 space-y-3">
            <div className="text-micro uppercase text-text-secondary tracking-wider">
              Desk Ranking
            </div>
            <div className="text-h font-semibold text-text-primary">
              <span className="text-gold mono">{playerRank}</span>
              <span className="text-text-secondary"> of {deskSize}</span>
            </div>
            {/* Rank dots */}
            <div className="flex gap-1.5 flex-wrap">
              {Array.from({ length: deskSize }).map((_, i) => {
                const pos = i + 1
                const isPlayer = pos === playerRank
                const isAbove = pos < playerRank
                return (
                  <div
                    key={pos}
                    title={isPlayer ? 'You' : `Desk member #${pos}`}
                    className="w-4 h-4 rounded-full border transition-all"
                    style={{
                      backgroundColor: isPlayer ? '#C8A84B' : isAbove ? '#48BB7855' : '#2A3444',
                      borderColor:     isPlayer ? '#C8A84B' : '#2A3444',
                    }}
                  />
                )
              })}
            </div>
            <div className="text-micro text-text-secondary">
              {playerRank === 1 ? 'Top of the desk' : `${playerRank - 1} trader${playerRank - 1 !== 1 ? 's' : ''} ahead of you`}
            </div>
          </div>
        </div>

        {/* Desk comparison bars */}
        <div className="bg-bg-secondary border border-border rounded-xl p-5 space-y-4">
          <div className="text-micro uppercase text-text-secondary tracking-wider mb-1">
            Week P&L vs Desk Average
          </div>

          {/* Player bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-micro">
              <span className="text-gold">You</span>
              <span className={`mono ${pnlColour(playerPnl)}`}>{fmtUSD(playerPnl, { sign: true, decimals: 0 })}</span>
            </div>
            <div className="h-2.5 bg-black/30 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${playerBarPct}%`,
                  backgroundColor: playerPnl >= 0 ? '#48BB78' : '#FC8181',
                }}
              />
            </div>
          </div>

          {/* Desk average bar */}
          <div className="space-y-1">
            <div className="flex justify-between text-micro">
              <span className="text-text-secondary">Desk Avg</span>
              <span className={`mono ${pnlColour(deskAvgPnl)}`}>{fmtUSD(deskAvgPnl, { sign: true, decimals: 0 })}</span>
            </div>
            <div className="h-2.5 bg-black/30 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${deskBarPct}%`,
                  backgroundColor: deskAvgPnl >= 0 ? '#48BB7855' : '#FC818155',
                }}
              />
            </div>
          </div>
        </div>

        {/* MD Comment */}
        <div className="border-l-4 border-gold pl-5 space-y-2 py-1">
          <div className="flex items-center gap-3">
            <div className="text-data font-semibold text-text-primary">{mdName}</div>
            <span
              className="chip text-micro font-semibold"
              style={{
                color: mdSentiment === 'positive' ? '#68D391' : mdSentiment === 'negative' ? '#FC8181' : '#F6E05E',
                backgroundColor: mdSentiment === 'positive' ? '#68D39122' : mdSentiment === 'negative' ? '#FC818122' : '#F6E05E22',
                border: `1px solid ${mdSentiment === 'positive' ? '#68D39155' : mdSentiment === 'negative' ? '#FC818155' : '#F6E05E55'}`,
              }}
            >
              {sentimentLabel}
            </span>
          </div>
          <div className="text-data italic leading-relaxed text-text-primary">
            "{mdComment}"
          </div>
        </div>

        {/* Focus for this week */}
        <div className="bg-bg-secondary border border-border rounded-xl p-5 space-y-2">
          <div className="text-micro uppercase tracking-wider text-text-secondary">
            Focus for this week
          </div>
          <div className="text-data text-text-primary leading-relaxed">
            {challengeForWeek}
          </div>
        </div>

        {/* Dismiss */}
        <div className="flex justify-end pt-1">
          <button className="btn-primary text-data px-6 py-3" onClick={dismiss}>
            Begin the week →
          </button>
        </div>
      </motion.div>
    </div>
  )
}
