// Crisis Mode overlay — shown when book drawdown exceeds 15% from peak equity.
// A 5-day recovery window activates. If not recovered, the MD calls a formal review.
// Visible in the right sidebar throughout the crisis window.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

export default function CrisisOverlay() {
  const { state } = useStore()
  const crisis = state.crisisMode
  if (!crisis) return null

  const equity = totalEquity(state)
  const daysLeft = crisis.recoveryDeadline - state.dayIndex
  const drawdown = (crisis.peakEquity - equity) / crisis.peakEquity
  const recoveryTarget = crisis.peakEquity * 0.90
  const recoveryPct = Math.min(1, equity / recoveryTarget)
  const isTerminal = daysLeft <= 0
  const isCritical = daysLeft <= 1

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className={`card p-3 border ${isTerminal ? 'border-loss bg-loss/10' : isCritical ? 'border-loss/80 bg-loss/8' : 'border-loss/50 bg-loss/5'}`}
    >
      <div className="flex items-center gap-2">
        <div className={`w-2 h-2 rounded-full ${isTerminal ? 'bg-loss animate-pulse' : 'bg-loss'}`} />
        <div className="text-micro mono uppercase tracking-wider text-loss">
          {isTerminal ? 'Formal Review Triggered' : 'Crisis Mode — Recovery Window'}
        </div>
      </div>

      {isTerminal ? (
        <>
          <div className="text-data font-semibold text-text-primary mt-2">MD has called a meeting.</div>
          <div className="text-micro text-text-secondary mt-1 leading-relaxed">
            The book didn't recover. A formal performance review is scheduled. Trade carefully today.
          </div>
        </>
      ) : (
        <>
          <div className="text-data font-semibold text-text-primary mt-2">
            {fmtPct(-drawdown)} drawdown from peak
          </div>
          <div className="text-micro text-text-secondary mt-1">
            Recover to {fmtUSD(recoveryTarget, { decimals: 0 })} within <span className={isCritical ? 'text-loss font-semibold' : 'text-gold'}>{daysLeft} day{daysLeft !== 1 ? 's' : ''}</span> or face review.
          </div>

          {/* Recovery progress bar */}
          <div className="mt-2 space-y-1">
            <div className="flex justify-between text-micro text-text-secondary">
              <span>Recovery</span>
              <span className="mono">{fmtUSD(equity, { decimals: 0 })} / {fmtUSD(recoveryTarget, { decimals: 0 })}</span>
            </div>
            <div className="stat-bar">
              <div
                className="h-full rounded-full transition-all"
                style={{
                  width: `${Math.min(100, recoveryPct * 100).toFixed(0)}%`,
                  background: recoveryPct >= 0.8 ? '#48BB78' : recoveryPct >= 0.5 ? '#EEB765' : '#FC8181',
                  opacity: 0.8
                }}
              />
            </div>
          </div>

          {/* Countdown pips */}
          <div className="flex gap-1 mt-2">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className={`flex-1 h-1 rounded-full ${i < daysLeft ? 'bg-loss opacity-70' : 'bg-bg-secondary'}`}
              />
            ))}
          </div>
          <div className="text-micro text-text-secondary mt-1">{daysLeft}/5 days remaining</div>
        </>
      )}
    </motion.div>
  )
}
