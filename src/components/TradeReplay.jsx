// TradeReplay — end-of-session cinematic highlight of the biggest trade.
//
// When the player exits Career back to the menu, if at least one notable
// trade closed during this session, show a 4-second chart replay with a
// two-line voice-over caption. Pure motion, designed to be screenshotted.

import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD } from '../utils/format.js'

// Pick the biggest |P&L| trade closed during this session.
// sessionStartTradeCount = how many closedTrades existed when the session began.
export function pickHighlightTrade(closedTrades, sessionStartTradeCount) {
  if (!Array.isArray(closedTrades)) return null
  const sessionTrades = closedTrades.slice(sessionStartTradeCount)
  if (sessionTrades.length === 0) return null
  return sessionTrades.reduce(
    (best, t) => (Math.abs(t.pnl || 0) > Math.abs(best?.pnl || 0) ? t : best),
    null,
  )
}

function captionFor(trade, playerName) {
  const c = COMMODITIES[trade.commodityId] || {}
  const sym = c.symbol || trade.commodityId
  const profitable = (trade.pnl || 0) > 0
  const days = (trade.exitDay || 0) - (trade.openedDay || 0)
  const directionWord = (trade.direction || trade.side) === 'short' ? 'short' : 'long'
  if (profitable) {
    return [
      `${playerName} ${directionWord} ${sym} at ${(trade.entryPrice || 0).toFixed(2)}, closed at ${(trade.exitPrice || 0).toFixed(2)}.`,
      `${fmtUSD(trade.pnl, { sign: true, decimals: 0 })} P&L · ${days} day${days === 1 ? '' : 's'} held · the call landed.`,
    ]
  }
  return [
    `${playerName} ${directionWord} ${sym} at ${(trade.entryPrice || 0).toFixed(2)}, closed at ${(trade.exitPrice || 0).toFixed(2)}.`,
    `${fmtUSD(trade.pnl, { sign: true, decimals: 0 })} P&L · ${days} day${days === 1 ? '' : 's'} held · the desk took the hit.`,
  ]
}

// Compact chart that animates from entry → exit over 3 seconds. Reads the
// player's actual price history if available; falls back to a synthesized
// line between entry and exit prices.
function ReplayChart({ trade, history }) {
  const c = COMMODITIES[trade.commodityId] || {}
  const colour = c.colour || '#A07D18'
  const points = useMemo(() => {
    const open = trade.openedDay || 0
    const exit = trade.exitDay || 0
    const slice = (history || [])
      .filter(p => p && p.day >= open && p.day <= exit)
      .map(p => ({ day: p.day, price: p.price }))
    if (slice.length >= 2) return slice
    // Fallback — straight line entry → exit
    return [
      { day: open, price: trade.entryPrice },
      { day: exit, price: trade.exitPrice },
    ]
  }, [trade, history])

  const minP = Math.min(...points.map(p => p.price))
  const maxP = Math.max(...points.map(p => p.price))
  const range = Math.max(0.0001, maxP - minP)
  const path = points
    .map((p, i) => {
      const x = (i / (points.length - 1)) * 360
      const y = 100 - ((p.price - minP) / range) * 90
      return `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)} ${y.toFixed(2)}`
    })
    .join(' ')

  return (
    <svg viewBox="0 0 360 100" className="w-full h-32" preserveAspectRatio="none">
      <motion.path
        d={path}
        fill="none"
        stroke={colour}
        strokeWidth="2.2"
        initial={{ pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 3, ease: 'easeOut' }}
      />
      {/* Entry dot */}
      <motion.circle
        cx={0}
        cy={100 - ((trade.entryPrice - minP) / range) * 90}
        r="4"
        fill="#1F7A43"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
      />
      {/* Exit dot */}
      <motion.circle
        cx={360}
        cy={100 - ((trade.exitPrice - minP) / range) * 90}
        r="4"
        fill={(trade.pnl || 0) >= 0 ? '#1F7A43' : '#BE3A2B'}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 3.2 }}
      />
    </svg>
  )
}

export default function TradeReplay({ trade, playerName, history, onDismiss }) {
  const [showCaption, setShowCaption] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setShowCaption(true), 2500)
    return () => clearTimeout(t)
  }, [])
  if (!trade) return null
  const caption = captionFor(trade, playerName)
  const c = COMMODITIES[trade.commodityId] || {}
  const accent = c.colour || '#A07D18'

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center px-6"
      >
        <motion.div
          initial={{ scale: 0.94, opacity: 0, y: 12 }}
          animate={{ scale: 1, opacity: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 280, damping: 26 }}
          className="w-full max-w-lg bg-gradient-to-b from-[#F3E9CE] via-[#FCF8EE] to-[#F5EEDC] border rounded-3xl p-7 shadow-2xl"
          style={{ borderColor: `${accent}44` }}
        >
          <div className="text-[10px] tracking-[0.4em] uppercase mb-1" style={{ color: `${accent}b3` }}>
            Trade of the session
          </div>
          <h2
            className="text-2xl mb-4 text-[#17271B]"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {c.name || trade.commodityId}
          </h2>

          <ReplayChart trade={trade} history={history} />

          <AnimatePresence>
            {showCaption && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6 }}
                className="mt-5 space-y-2"
              >
                <p className="text-[14px] text-[#17271B] leading-relaxed">{caption[0]}</p>
                <p className="text-[12px] text-[#586A5B] leading-relaxed italic">{caption[1]}</p>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-center justify-between gap-3 mt-6">
            <div className="text-[10px] text-[#7B8B7C] tracking-widest uppercase">
              COmodex · {playerName}
            </div>
            <button
              onClick={onDismiss}
              className="px-5 py-2 rounded-lg text-[#17271B] text-sm font-semibold transition-transform active:scale-95"
              style={{ background: accent }}
            >
              Close
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
