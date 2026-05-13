// Trade post-mortem — F2
// Shown after the TradeCloseFlash is dismissed. Gives the player a clear
// breakdown of: what drove the price, their decision score, and what the
// variable actually did vs what they expected.
// Triggered via a "See Breakdown" button on the flash screen.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES, PRICE_COEFFS } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'

export default function TradePostMortem({ flash, onClose }) {
  const { state } = useStore()
  if (!flash) return null

  const c = COMMODITIES[flash.commodityId]
  const positive = flash.pnl >= 0
  const retro = flash.retrospective

  // Find the top price driver for this commodity
  const coeffs = PRICE_COEFFS[flash.commodityId] || {}
  const drivers = Object.entries(coeffs)
    .map(([varKey, coeff]) => {
      const curVal  = state.variables?.[varKey] ?? 0
      // We don't have old vars for this, use retro if available or estimate
      return { varKey, coeff, curVal }
    })
    .sort((a, b) => Math.abs(b.coeff) - Math.abs(a.coeff))
    .slice(0, 4)

  const holdDays = flash.holdingDays ?? (flash.exitDay - flash.entryDay)

  return (
    <div className="fixed inset-0 z-[55] bg-black/70 flex items-center justify-center px-4"
      onClick={onClose}>
      <motion.div
        initial={{ scale: 0.94, opacity: 0, y: 10 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        exit={{ opacity: 0 }}
        className="card w-full max-w-xl p-6 space-y-5"
        onClick={e => e.stopPropagation()}>

        <div className="flex items-start justify-between">
          <div>
            <div className="text-text-secondary text-micro uppercase tracking-wider">Trade Post-Mortem</div>
            <div className="text-h font-semibold mt-1">{c?.name}</div>
          </div>
          <button onClick={onClose} className="text-text-secondary hover:text-text-primary">✕</button>
        </div>

        {/* Entry / exit summary */}
        <div className="grid grid-cols-3 gap-3 text-center">
          <KpiBox label="Entry" value={flash.entryPrice?.toFixed(2) ?? '—'} />
          <KpiBox label="Exit"  value={flash.exitPrice?.toFixed(2) ?? '—'}
            colour={positive ? 'text-profit' : 'text-loss'} />
          <KpiBox label={`Held ${holdDays}d`}
            value={fmtUSD(flash.pnl, { sign: true, decimals: 0 })}
            colour={positive ? 'text-profit' : 'text-loss'} />
        </div>

        {/* Decision quality */}
        {retro && (
          <div className="p-3 rounded-lg border border-border bg-bg-secondary">
            <div className="text-micro text-text-secondary uppercase tracking-wider mb-2">Decision Quality</div>
            <div className="flex items-center gap-3">
              <div className="text-h font-semibold text-gold mono">+{retro.score?.toFixed(1) ?? '0.0'}</div>
              <div className="text-data text-text-secondary leading-snug">
                {retro.variable
                  ? `${retro.variable} moved ${retro.delta > 0 ? 'up' : 'down'} ${Math.abs(retro.delta).toFixed(2)} — your thesis ${retro.score > 1 ? 'was validated' : 'partially aligned'}.`
                  : 'No specific variable matched your reasoning — broaden your thesis next time.'}
              </div>
            </div>
          </div>
        )}

        {/* Your reasoning */}
        {flash.reasoning && (
          <div className="p-3 rounded-lg border-l-2 border-gold/50">
            <div className="text-micro text-text-secondary uppercase tracking-wider mb-1">Your Thesis</div>
            <div className="text-data italic text-text-secondary leading-relaxed">"{flash.reasoning}"</div>
          </div>
        )}

        {/* Top price drivers for this commodity */}
        <div>
          <div className="text-micro text-text-secondary uppercase tracking-wider mb-2">Key Price Drivers — {c?.symbol}</div>
          <div className="space-y-2">
            {drivers.map(d => {
              const impact = d.coeff > 0 ? 'bullish' : 'bearish'
              const cur = d.curVal
              return (
                <div key={d.varKey} className="flex items-center justify-between text-data">
                  <span className="text-text-secondary mono">{d.varKey}</span>
                  <div className="flex items-center gap-2">
                    <span className="mono text-text-primary">{Number.isFinite(cur) ? cur.toFixed(1) : '—'}</span>
                    <span className={`text-micro ${d.coeff > 0 ? 'text-profit' : 'text-loss'}`}>
                      ({impact} when high)
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <button onClick={onClose} className="btn w-full">Close breakdown</button>
      </motion.div>
    </div>
  )
}

function KpiBox({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-3 border border-border">
      <div className="text-micro text-text-secondary">{label}</div>
      <div className={`mono text-data mt-1 ${colour || ''}`}>{value}</div>
    </div>
  )
}
