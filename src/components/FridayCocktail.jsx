// FridayCocktail.jsx
// Career bible Feature 9 — the Spotify-Wrapped-style weekly card.
// Fires on Friday EOD. Vertical narrative: headline, P&L line, best trade,
// worst trade, theme, MD take, desk take. Dismissible. Shareable later.

import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { composeWeeklyDigest } from '../engine/weeklyDigestComposer.js'
import { sfx } from '../utils/sound.js'

export default function FridayCocktail({ onClose }) {
  const { state, dispatch } = useStore()
  const digest = useMemo(() => composeWeeklyDigest(state), [state])
  const [copied, setCopied] = useState(false)

  useEffect(() => { if (digest) sfx.cinematic() }, [!!digest])
  if (!digest) return null

  const pnlGood = digest.weekPnL >= 0
  const pnlAccent = pnlGood ? '#48BB78' : '#FC8181'

  function dismiss() {
    dispatch({ type: 'MARK_COCKTAIL_SEEN', day: state.dayIndex })
    if (onClose) onClose()
  }

  function copyShareText() {
    const text =
      `COmodex · ${digest.headline}\n` +
      `${digest.playerName} · this week: ${digest.weekPnLLabel} on ${digest.tradeCount} trades\n` +
      (digest.bestTrade ? `Best: ${digest.bestTrade.direction} ${digest.bestTrade.commodityId} ${digest.bestTrade.pnlLabel}\n` : '') +
      (digest.worstTrade && digest.worstTrade.pnl < 0
        ? `Worst: ${digest.worstTrade.direction} ${digest.worstTrade.commodityId} ${digest.worstTrade.pnlLabel}\n`
        : '') +
      `"${digest.mdTake}" — MD`
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {})
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.35 }}
      className="fixed inset-0 z-[80] overflow-y-auto"
      style={{
        background:
          `radial-gradient(ellipse at top, ${pnlAccent}14 0%, #050B13 50%, #050810 100%)`,
      }}
    >
      <div className="max-w-xl mx-auto px-6 py-12 sm:py-16">
        {/* Eyebrow */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, duration: 0.4 }}
          style={{
            color: '#F2C778',
            fontSize: 11,
            fontWeight: 600,
            letterSpacing: '0.36em',
            textTransform: 'uppercase',
            textAlign: 'center',
            marginBottom: 24,
          }}
        >
          The Friday Cocktail · {digest.playerName}
        </motion.div>

        {/* Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.55 }}
          style={{
            color: '#EEB765',
            fontFamily: "'Playfair Display', Georgia, serif",
            fontSize: 'clamp(36px, 6vw, 56px)',
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            fontWeight: 500,
            textAlign: 'center',
            marginBottom: 14,
          }}
        >
          {digest.headline}
        </motion.h1>

        {/* Theme line */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
          style={{
            color: '#D3D2D2',
            fontSize: 16,
            fontFamily: "'Playfair Display', Georgia, serif",
            fontStyle: 'italic',
            textAlign: 'center',
            lineHeight: 1.5,
            marginBottom: 48,
          }}
        >
          {digest.theme}
        </motion.div>

        {/* The P&L number — hero */}
        <motion.div
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.7, type: 'spring', stiffness: 220, damping: 22 }}
          style={{ textAlign: 'center', marginBottom: 48 }}
        >
          <div style={{ color: '#A6A5A9', fontSize: 11, letterSpacing: '0.24em', textTransform: 'uppercase', marginBottom: 12 }}>
            P&L this week
          </div>
          <div
            style={{
              color: pnlAccent,
              fontFamily: "'JetBrains Mono', ui-monospace, monospace",
              fontSize: 'clamp(52px, 9vw, 88px)',
              fontWeight: 700,
              lineHeight: 1,
              letterSpacing: '-0.02em',
              textShadow: `0 8px 40px ${pnlAccent}55`,
            }}
          >
            {digest.weekPnLLabel}
          </div>
          <div style={{ color: '#A6A5A9', fontSize: 13, marginTop: 12, fontFamily: "'JetBrains Mono', ui-monospace, monospace" }}>
            {digest.tradeCount} trade{digest.tradeCount === 1 ? '' : 's'} closed
          </div>
        </motion.div>

        {/* Best trade */}
        {digest.bestTrade && digest.bestTrade.pnl > 0 && (
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.95, duration: 0.45 }}
            className="mb-5 rounded-2xl p-5"
            style={{
              background: 'rgba(72,187,120,0.08)',
              border: '1px solid rgba(72,187,120,0.30)',
            }}
          >
            <div style={{ color: '#48BB78', fontSize: 11, fontWeight: 600, letterSpacing: '0.24em', textTransform: 'uppercase', marginBottom: 10 }}>
              Best trade
            </div>
            <div style={{ color: '#FCFBFA', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 24, fontWeight: 500, marginBottom: 4 }}>
              {digest.bestTrade.direction === 'long' ? 'Long' : 'Short'} {digest.bestTrade.commodityId}
            </div>
            <div style={{ color: '#48BB78', fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 28, fontWeight: 700, marginBottom: 8 }}>
              {digest.bestTrade.pnlLabel}
            </div>
            {digest.bestTrade.thesis && (
              <div style={{ color: '#D3D2D2', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 14, fontStyle: 'italic', lineHeight: 1.5 }}>
                "{digest.bestTrade.thesis}"
              </div>
            )}
          </motion.div>
        )}

        {/* Worst trade */}
        {digest.worstTrade && digest.worstTrade.pnl < 0 && (
          <motion.div
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 1.1, duration: 0.45 }}
            className="mb-5 rounded-2xl p-5"
            style={{
              background: 'rgba(252,129,129,0.08)',
              border: '1px solid rgba(252,129,129,0.30)',
            }}
          >
            <div style={{ color: '#FC8181', fontSize: 11, fontWeight: 600, letterSpacing: '0.24em', textTransform: 'uppercase', marginBottom: 10 }}>
              Worst trade
            </div>
            <div style={{ color: '#FCFBFA', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 24, fontWeight: 500, marginBottom: 4 }}>
              {digest.worstTrade.direction === 'long' ? 'Long' : 'Short'} {digest.worstTrade.commodityId}
            </div>
            <div style={{ color: '#FC8181', fontFamily: "'JetBrains Mono', ui-monospace, monospace", fontSize: 28, fontWeight: 700 }}>
              {digest.worstTrade.pnlLabel}
            </div>
          </motion.div>
        )}

        {/* MD + desk takes */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.3, duration: 0.5 }}
          className="mt-8 mb-8 grid grid-cols-1 sm:grid-cols-2 gap-4"
        >
          <div
            className="rounded-2xl p-5"
            style={{
              background: 'rgba(238,183,101,0.06)',
              border: '1px solid rgba(238,183,101,0.30)',
            }}
          >
            <div style={{ color: '#F2C778', fontSize: 10, fontWeight: 600, letterSpacing: '0.24em', textTransform: 'uppercase', marginBottom: 8 }}>
              MD's take
            </div>
            <div style={{ color: '#FCFBFA', fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic', fontSize: 15, lineHeight: 1.45 }}>
              "{digest.mdTake}"
            </div>
          </div>
          <div
            className="rounded-2xl p-5"
            style={{
              background: 'rgba(160,174,192,0.06)',
              border: '1px solid rgba(160,174,192,0.20)',
            }}
          >
            <div style={{ color: '#A6A5A9', fontSize: 10, fontWeight: 600, letterSpacing: '0.24em', textTransform: 'uppercase', marginBottom: 8 }}>
              The desk
            </div>
            <div style={{ color: '#D3D2D2', fontFamily: "'Playfair Display', Georgia, serif", fontStyle: 'italic', fontSize: 15, lineHeight: 1.45 }}>
              "{digest.deskTake}"
            </div>
          </div>
          {digest.cohortDelta && (
            <div className="mt-3 px-3 py-2 rounded-lg" style={{ background: 'rgba(238,183,101,0.08)', border: '1px solid rgba(238,183,101,0.30)' }}>
              <div style={{ color: '#F2C778', fontSize: 10, fontWeight: 600, letterSpacing: '0.24em', textTransform: 'uppercase', marginBottom: 6 }}>
                Cohort · this week
              </div>
              <div style={{ color: '#D3D2D2', fontFamily: "'Playfair Display', Georgia, serif", fontSize: 13, lineHeight: 1.45 }}>
                {digest.cohortDelta.line}
              </div>
            </div>
          )}
        </motion.div>

        {/* CTAs */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.55, duration: 0.5 }}
          className="flex flex-col sm:flex-row gap-3 mt-6"
        >
          <button
            onClick={copyShareText}
            className="flex-1 rounded-full font-semibold transition-colors"
            style={{
              padding: '14px 22px',
              background: 'rgba(238,183,101,0.12)',
              color: '#F2C778',
              border: '1px solid rgba(238,183,101,0.40)',
              fontSize: 14,
            }}
          >
            {copied ? '✓ Copied' : 'Copy share text'}
          </button>
          <button
            onClick={dismiss}
            className="flex-1 rounded-full font-semibold"
            style={{
              padding: '14px 22px',
              background: 'linear-gradient(180deg, #F2C778, #EEB765)',
              color: '#050B13',
              border: 'none',
              fontSize: 14,
              boxShadow: '0 12px 36px -8px rgba(238,183,101,0.40)',
            }}
          >
            Onwards →
          </button>
        </motion.div>
      </div>
    </motion.div>
  )
}
