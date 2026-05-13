import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

export default function ChallengeModeScreen() {
  const { state, dispatch } = useStore()
  if (!state.challengeFailed) return null

  const ct = state.closedTrades || []
  const wins = ct.filter(t => t.pnl > 0).length
  const winRate = ct.length > 0 ? wins / ct.length : 0
  const bestPnl = ct.reduce((m, t) => Math.max(m, t.pnl || 0), 0)
  const days = state.daysPlayed || 0

  const EPITAPH =
    days < 30  ? 'The market has no sentiment about newcomers.'
    : days < 90  ? 'Some careers end before they begin. The lesson is still worth having.'
    : days < 365 ? "A year is long enough to learn the market's first rule: it doesn't care about your thesis."
    :              'You built something. The market took it. That\'s the oldest story in finance.'

  const RANK_LABELS = { intern: 'Intern', graduate: 'Graduate', analyst: 'Analyst', junior: 'Junior Trader', trader: 'Trader', senior: 'Senior Trader', vp: 'Vice President', partner: 'Partner' }

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-black flex items-center justify-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
    >
      <div className="text-center max-w-lg w-full px-6">
        {/* Title */}
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
        >
          <div className="text-[#FC8181] text-[3rem] font-black tracking-[0.3em] uppercase mb-2">
            CAREER ENDED
          </div>
          <div className="text-text-secondary text-data mb-8">
            The 25% drawdown limit was breached. Challenge Mode over.
          </div>
        </motion.div>

        {/* Stats */}
        <motion.div
          className="grid grid-cols-2 gap-3 mb-6"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          {[
            { label: 'Days Survived', value: days },
            { label: 'Final Rank', value: RANK_LABELS[state.rank] || state.rank },
            { label: 'Total Trades', value: ct.length },
            { label: 'Win Rate', value: fmtPct(winRate) },
            { label: 'Best Single Day', value: fmtUSD(bestPnl, { sign: true, decimals: 0 }) },
            { label: 'Final Cash', value: fmtUSD(state.cash || 0, { decimals: 0 }) },
          ].map(s => (
            <div key={s.label} className="bg-[#0D1117] border border-[#2D3748] rounded-lg p-3 text-left">
              <div className="text-micro text-text-secondary uppercase tracking-wider">{s.label}</div>
              <div className="mono text-data text-text-primary mt-0.5">{s.value}</div>
            </div>
          ))}
        </motion.div>

        {/* Epitaph */}
        <motion.div
          className="border border-[#FC818144] rounded-lg p-4 mb-8 text-left"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
        >
          <div className="text-micro text-[#FC8181] uppercase tracking-widest mb-2">Epitaph</div>
          <p className="italic text-text-secondary text-data leading-relaxed">"{EPITAPH}"</p>
        </motion.div>

        {/* Actions */}
        <motion.div
          className="flex gap-3 justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.0 }}
        >
          <button
            className="btn text-data text-text-secondary hover:text-text-primary"
            onClick={() => dispatch({ type: 'DISMISS_CHALLENGE_FAILED' })}
          >
            View Stats
          </button>
          <button
            className="btn-primary text-data"
            onClick={() => dispatch({ type: 'WIPE_CAREER', slot: state.slot })}
          >
            Start New Career →
          </button>
        </motion.div>
      </div>
    </motion.div>
  )
}
