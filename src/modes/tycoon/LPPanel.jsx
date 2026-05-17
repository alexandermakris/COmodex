// LPPanel — the cap table. Lists every active limited partner with their
// allocation, mandate, and current drawdown headroom relative to their
// (tier-adjusted) threshold. The fragility bar visualises how close the
// firm is to triggering a redemption letter from each LP.

import React from 'react'
import { motion } from 'framer-motion'
import { activeLps, totalLpCapital, retainedEarnings, effectiveDdThreshold } from './lps.js'
import { difficultyTier } from './difficulty.js'
import { fmtCash } from '../../engine/firmEngine.js'

export default function LPPanel({ state, onClose }) {
  const lps = activeLps(state)
  const lpCap = totalLpCapital(state)
  const retained = retainedEarnings(state)
  const peak = state.peakAum || state.aum || 0
  const drawdown = peak > 0 ? Math.max(0, (peak - state.aum) / peak) : 0
  const tier = difficultyTier(state.aum || 0)

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center px-4 py-10 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.95, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-2xl bg-[#0D1220] border border-[#C8A84B]/30 rounded-3xl overflow-hidden"
        style={{ boxShadow: '0 40px 100px rgba(0,0,0,0.6)' }}
      >
        <div className="px-6 py-5 border-b border-[#1a1f2e] flex items-start justify-between">
          <div>
            <div className="text-[10px] tracking-[0.5em] text-[#C8A84B]/70 uppercase">
              Cap table
            </div>
            <h2
              className="text-2xl mt-1"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              {state.firmName}
            </h2>
            <div className="text-[10px] text-[#8899AA] mt-2 tracking-widest uppercase">
              Tier · <span style={{ color: '#C8A84B' }}>{tier.label}</span> ·
              drawdown thresholds tighten as you grow
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-[#A0AEC0] hover:text-[#F7FAFC] text-lg leading-none"
          >
            ✕
          </button>
        </div>

        <div className="px-6 py-4 grid grid-cols-3 gap-3 border-b border-[#1a1f2e]">
          <Summary label="LP capital"    value={fmtCash(lpCap, { decimals: 0 })}     colour="#C8A84B" />
          <Summary label="Retained"      value={fmtCash(retained, { decimals: 0 })}  colour="#48BB78" />
          <Summary label="Drawdown"      value={`${(drawdown * 100).toFixed(1)}%`}   colour={drawdown > 0.05 ? '#FC8181' : '#A0AEC0'} />
        </div>

        <div className="px-4 py-3 max-h-[60vh] overflow-y-auto">
          {lps.length === 0 && (
            <div className="text-center py-10 text-[#8899AA] text-sm">
              No LPs yet. Build prestige to attract allocations.
            </div>
          )}
          <div className="space-y-2">
            {lps.map(({ id, allocation, def }) => {
              const eff = effectiveDdThreshold(def, state.aum || 0)
              // Fragility: 0 = comfortable, 1 = at threshold
              const fragility = Math.min(1, drawdown / eff)
              const colour = fragility >= 0.9 ? '#FC8181'
                            : fragility >= 0.6 ? '#F2C75A'
                            : '#48BB78'
              const share = lpCap > 0 ? allocation / lpCap : 0
              return (
                <div
                  key={id}
                  className="rounded-xl border border-[#1a1f2e] bg-[#0A0E1A] px-4 py-3"
                  style={{ borderLeft: `3px solid ${def.accent}` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline gap-2 flex-wrap">
                        <span
                          className="text-base text-[#F7FAFC]"
                          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
                        >
                          {def.name}
                        </span>
                        <span className="text-[10px] text-[#8899AA] uppercase tracking-widest">
                          {(share * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="text-[11px] text-[#A0AEC0] mt-0.5 italic">
                        {def.personality}
                      </div>
                      <div className="text-[10px] text-[#8899AA] mt-1">
                        {def.mandate}
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <div className="font-mono text-sm text-[#C8A84B]">
                        {fmtCash(allocation, { decimals: 0 })}
                      </div>
                      <div className="text-[9px] text-[#8899AA] uppercase tracking-widest mt-1">
                        Threshold {(eff * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>
                  <div className="mt-2">
                    <div className="h-1 rounded-full bg-[#1a1f2e] overflow-hidden">
                      <div
                        className="h-full transition-all"
                        style={{
                          width: `${fragility * 100}%`,
                          background: colour,
                          boxShadow: `0 0 6px ${colour}80`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

function Summary({ label, value, colour }) {
  return (
    <div className="bg-[#0A0E1A] border border-[#1a1f2e] rounded-lg px-3 py-2">
      <div className="text-[9px] text-[#8899AA] uppercase tracking-widest">{label}</div>
      <div className="font-mono text-base mt-0.5" style={{ color: colour || '#F7FAFC' }}>{value}</div>
    </div>
  )
}
