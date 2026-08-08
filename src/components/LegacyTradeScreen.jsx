// LegacyTradeScreen — career-defining cinematic for Partner rank.
// Offers a high-stakes "Legacy Trade" and presents the final result.

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'

const BG_GRADIENT = 'radial-gradient(ellipse at 50% 30%, rgba(238,183,101,0.30), rgba(0,0,0,0.95))'

const GOLD_GLOW = {
  boxShadow: '0 0 48px rgba(238,183,101,0.25), 0 0 120px rgba(238,183,101,0.10)',
  borderColor: 'rgba(238,183,101,0.60)',
}

// ---- Offer Phase ----

function OfferPhase({ offer, dispatch }) {
  const commodity = COMMODITIES?.[offer.commodity] ?? { name: offer.commodity }

  return (
    <motion.div
      key="offer"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      transition={{ duration: 0.55, ease: 'easeOut' }}
      className="flex flex-col items-center justify-center min-h-screen w-full px-4 py-12"
      style={{ background: BG_GRADIENT }}
    >
      {/* Ambient particles / glow strip */}
      <div
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(238,183,101,0.6), transparent)' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.18, duration: 0.5 }}
        className="card w-full max-w-lg border p-8 flex flex-col gap-6 relative"
        style={GOLD_GLOW}
      >
        {/* Eyebrow */}
        <div className="text-center">
          <span className="text-micro uppercase tracking-[0.6em] text-gold">
            Your Legacy Trade
          </span>
        </div>

        {/* Trade name */}
        <div className="text-center">
          <div className="text-cinema font-bold italic text-gold leading-tight">
            {offer.tradeName}
          </div>
        </div>

        {/* Commodity + direction badge */}
        <div className="flex items-center justify-center gap-3">
          <span className="chip mono text-data">{commodity.name ?? offer.commodity}</span>
          <span
            className="chip mono text-data font-semibold"
            style={{ color: offer.direction === 'long' ? '#48BB78' : '#FC8181' }}
          >
            {offer.direction === 'long' ? '▲ LONG' : '▼ SHORT'}
          </span>
        </div>

        {/* Narrative */}
        <p className="text-text-secondary text-data leading-relaxed text-center">
          {offer.narrative}
        </p>

        {/* Stake */}
        <div
          className="rounded-lg border p-4 text-center"
          style={{ borderColor: 'rgba(238,183,101,0.30)', background: 'rgba(238,183,101,0.07)' }}
        >
          <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">At stake</div>
          <div className="text-h font-bold text-gold">
            {fmtPct(offer.stake)} of your total career equity
          </div>
        </div>

        {/* Buttons */}
        <div className="flex flex-col gap-3">
          <button
            className="btn btn-primary w-full text-data font-semibold py-3"
            onClick={() => dispatch({ type: 'ACCEPT_LEGACY_TRADE' })}
          >
            Accept — make your mark
          </button>
          <button
            className="btn w-full text-data py-3"
            onClick={() => dispatch({ type: 'DECLINE_LEGACY_TRADE' })}
          >
            Decline — play it safe
          </button>
        </div>

        {/* Expiry notice */}
        <div className="text-center text-micro text-text-secondary">
          This offer expires Day {offer.deadline}
        </div>
      </motion.div>
    </motion.div>
  )
}

// ---- Result Phase ----

function ResultPhase({ result, dispatch }) {
  const isWin = result.won
  const pnlColour = isWin ? 'text-profit' : 'text-loss'
  const pnlSign = result.pnl >= 0 ? '+' : ''
  const scoreWidth = `${Math.min(100, Math.max(0, result.legacyScore))}%`

  return (
    <motion.div
      key="result"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      className="flex flex-col items-center justify-center min-h-screen w-full px-4 py-12"
      style={{ background: BG_GRADIENT }}
    >
      <div
        className="absolute inset-x-0 top-0 h-1"
        style={{ background: 'linear-gradient(90deg, transparent, rgba(238,183,101,0.6), transparent)' }}
      />

      <motion.div
        initial={{ opacity: 0, y: 32 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.55 }}
        className="card w-full max-w-lg border p-8 flex flex-col gap-6"
        style={GOLD_GLOW}
      >
        {/* Header */}
        <div className="text-center">
          <span className="text-micro uppercase tracking-[0.6em] text-gold">
            Legacy Trade Settled
          </span>
        </div>

        {/* Trade name */}
        <div className="text-cinema font-bold italic text-gold text-center leading-tight">
          {result.tradeName}
        </div>

        {/* P&L */}
        <div className="text-center">
          <div className={`text-cinema font-bold ${pnlColour}`}>
            {pnlSign}{fmtUSD(result.pnl)}
          </div>
          <div className="text-micro text-text-secondary mt-1">
            Market move: {result.move >= 0 ? '+' : ''}{fmtPct(result.move)}
          </div>
        </div>

        {/* Legacy Score */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-micro text-text-secondary uppercase tracking-wider">Legacy Score</span>
            <span className="mono text-data text-gold font-semibold">{result.legacyScore} / 100</span>
          </div>
          <div className="stat-bar">
            <motion.div
              className="h-full rounded-full"
              initial={{ width: '0%' }}
              animate={{ width: scoreWidth }}
              transition={{ delay: 0.4, duration: 0.9, ease: 'easeOut' }}
              style={{
                background: result.legacyScore >= 70
                  ? 'linear-gradient(90deg, #EEB765, #F0D080)'
                  : result.legacyScore >= 40
                  ? 'linear-gradient(90deg, #ED8936, #EEB765)'
                  : 'linear-gradient(90deg, #FC8181, #ED8936)',
              }}
            />
          </div>
        </div>

        {/* Epitaph */}
        {result.epitaph && (
          <div
            className="rounded-lg border p-4"
            style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(255,255,255,0.03)' }}
          >
            <p className="text-text-secondary text-data italic text-center leading-relaxed">
              "{result.epitaph}"
            </p>
          </div>
        )}

        {/* CTA */}
        <button
          className="btn btn-primary w-full text-data font-semibold py-3"
          onClick={() => dispatch({ type: 'DISMISS_LEGACY_TRADE_RESULT' })}
        >
          Write the final chapter
        </button>
      </motion.div>
    </motion.div>
  )
}

// ---- Main export ----

export default function LegacyTradeScreen() {
  const { state, dispatch } = useStore()
  const offer = state.legacyTradeOffer ?? null
  const result = state.legacyTradeResult ?? null

  if (!offer && !result) return null

  return (
    <div className="fixed inset-0 z-50 overflow-auto">
      <AnimatePresence mode="wait">
        {offer && !result ? (
          <OfferPhase key="offer" offer={offer} dispatch={dispatch} />
        ) : result ? (
          <ResultPhase key="result" result={result} dispatch={dispatch} />
        ) : null}
      </AnimatePresence>
    </div>
  )
}
