// ResearchArm.jsx
// Career bible Feature 15 — The Research Arm.
//
// Player commissions a research note on a commodity (costs 8 energy);
// the note resolves the next day with a directional call (long/short/
// neutral) + an "expected" price move. After resolution, the hit-rate
// across all commissioned notes is shown — so the player can calibrate
// how much to trust their research arm over time.
//
// State lives in state.researchNotes (array). Engine resolves notes in
// STEP_MARKET; this component is the player-facing interface.

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITY_LIST, COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'

const ENERGY_COST = 8

function pickRecommended(state) {
  // Suggest the player's top-traded commodities first
  const counts = {}
  for (const t of (state.closedTrades || [])) {
    counts[t.commodityId] = (counts[t.commodityId] || 0) + 1
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 5).map(e => e[0])
  // Fill with majors
  const majors = ['CRUDE', 'BRENT', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']
  const out = [...top]
  for (const m of majors) {
    if (out.length >= 6) break
    if (!out.includes(m)) out.push(m)
  }
  return out.slice(0, 6)
}

export default function ResearchArm() {
  const { state, dispatch } = useStore()
  const [picked, setPicked] = useState(null)
  // Uses commissionedResearch (Feature 15) — distinct from the older
  // state.researchNotes which is used by a different weekly scoring system.
  const notes = state.commissionedResearch || []
  const recommended = useMemo(() => pickRecommended(state), [state.closedTrades?.length])

  const pending = notes.filter(n => !n.resolved)
  const resolved = notes.filter(n => n.resolved)
  const totalResolved = resolved.length
  const hits = resolved.filter(n => n.correct).length
  const hitRate = totalResolved > 0 ? Math.round((hits / totalResolved) * 100) : null
  const canCommission =
    (state.energy ?? 0) >= ENERGY_COST &&
    pending.length === 0  // one open at a time

  function commission() {
    if (!picked || !canCommission) return
    dispatch({ type: 'COMMISSION_RESEARCH', commodityId: picked })
    setPicked(null)
  }

  return (
    <div
      className="rounded-2xl p-5"
      style={{
        background: 'linear-gradient(165deg, #14110A 0%, #071017 100%)',
        border: '1px solid rgba(99,179,237,0.30)',
      }}
    >
      <div className="flex items-baseline justify-between mb-3">
        <div style={{ color: '#63B3ED', fontSize: 10, fontWeight: 700, letterSpacing: '0.32em', textTransform: 'uppercase' }}>
          Research arm
        </div>
        {hitRate != null && (
          <div className="text-[11px]" style={{ color: '#85858A', fontFamily: "'JetBrains Mono', monospace" }}>
            Hit-rate {hitRate}% · {totalResolved} note{totalResolved === 1 ? '' : 's'}
          </div>
        )}
      </div>

      {/* Pending note */}
      {pending.length > 0 && (
        <div
          className="rounded-xl px-4 py-3 mb-4"
          style={{
            background: 'rgba(99,179,237,0.10)',
            border: '1px dashed rgba(99,179,237,0.40)',
          }}
        >
          <div className="text-[11px]" style={{ color: '#63B3ED', letterSpacing: '0.16em', textTransform: 'uppercase' }}>
            Pending · {pending[0].commodityId}
          </div>
          <div className="text-[13px] italic" style={{ color: '#D3D2D2', fontFamily: "'Playfair Display', serif", marginTop: 4 }}>
            Analyst is working. The note lands tomorrow.
          </div>
        </div>
      )}

      {/* Commission form */}
      {pending.length === 0 && (
        <>
          <div className="text-[13px] mb-3" style={{ color: '#D3D2D2', lineHeight: 1.5 }}>
            Pick a commodity. Your analyst returns a directional call by tomorrow's open.
          </div>
          <div className="flex flex-wrap gap-1.5 mb-4">
            {recommended.map(cid => {
              const c = COMMODITIES[cid]
              const active = picked === cid
              return (
                <button
                  key={cid}
                  onClick={() => setPicked(cid)}
                  className="rounded-full text-[11px] font-semibold px-3 py-1.5 transition-colors"
                  style={{
                    background: active ? `${c?.colour || '#63B3ED'}26` : '#050B13',
                    color: active ? (c?.colour || '#63B3ED') : '#A6A5A9',
                    border: `1px solid ${active ? (c?.colour || '#63B3ED') : '#282D33'}`,
                    fontFamily: "'JetBrains Mono', monospace",
                  }}
                >
                  {c?.symbol || cid}
                </button>
              )
            })}
          </div>
          <button
            onClick={commission}
            disabled={!picked || !canCommission}
            className="w-full rounded-full font-semibold transition-all"
            style={{
              padding: '11px 18px',
              fontSize: 13,
              background: picked && canCommission ? 'linear-gradient(180deg, #63B3ED, #4299E1)' : '#181D22',
              color: picked && canCommission ? '#FFFFFF' : '#5F6165',
              border: 'none',
              cursor: picked && canCommission ? 'pointer' : 'not-allowed',
            }}
          >
            {!canCommission && (state.energy ?? 0) < ENERGY_COST
              ? `Need ${ENERGY_COST} energy`
              : picked
              ? `Commission research on ${picked} (−${ENERGY_COST} energy)`
              : 'Pick a commodity to commission'}
          </button>
        </>
      )}

      {/* Resolved notes (last 3) */}
      {resolved.length > 0 && (
        <div className="mt-5 pt-5" style={{ borderTop: '1px solid #181D22' }}>
          <div className="text-[10px] mb-2" style={{ color: '#85858A', letterSpacing: '0.16em', textTransform: 'uppercase' }}>
            Recent notes
          </div>
          <div className="space-y-2">
            <AnimatePresence initial={false}>
              {resolved.slice(-3).reverse().map((n, i) => (
                <motion.div
                  key={`${n.commodityId}-${n.commissionedDay}`}
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  className="rounded-lg px-3 py-2"
                  style={{
                    background: '#050B13',
                    border: `1px solid ${n.correct ? 'rgba(72,187,120,0.30)' : 'rgba(252,129,129,0.30)'}`,
                  }}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className="text-[10px] font-bold px-1.5 py-0.5 rounded"
                        style={{
                          color: n.direction === 'long' ? '#48BB78' : n.direction === 'short' ? '#FC8181' : '#A6A5A9',
                          background: n.direction === 'long' ? 'rgba(72,187,120,0.10)' : n.direction === 'short' ? 'rgba(252,129,129,0.10)' : 'rgba(160,174,192,0.10)',
                        }}
                      >
                        {n.direction.toUpperCase()}
                      </span>
                      <span style={{ color: '#D3D2D2', fontFamily: "'JetBrains Mono', monospace", fontSize: 12 }}>
                        {n.commodityId}
                      </span>
                    </div>
                    <span
                      className="text-[10px] font-bold"
                      style={{ color: n.correct ? '#48BB78' : '#FC8181' }}
                    >
                      {n.correct ? '✓ Hit' : '✗ Miss'}
                    </span>
                  </div>
                  {n.actualMove != null && (
                    <div className="text-[11px] mt-1" style={{ color: '#85858A', fontFamily: "'JetBrains Mono', monospace" }}>
                      Called: {n.expectedDirection || n.direction} · Actual move: {(n.actualMove * 100).toFixed(2)}%
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      )}

      <div className="text-[11px] mt-4 italic text-center" style={{ color: '#85858A', fontFamily: "'Playfair Display', serif" }}>
        Research is an edge if the hit-rate is real. Track it, calibrate it.
      </div>
    </div>
  )
}
