// CrossTrainingPanel.jsx — Career v2 Phase 9: cross-training mechanic.
//
// At Senior+ rank the player can request to add a 7th-8th commodity
// to their personal book on top of their firm's standard pool. The
// commodity carries a 90-day learning curve (trades during that window
// pay 2× fee). After the window the commodity is fully unlocked for
// the player.

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES, COMMODITY_LIST } from '../engine/commodities.js'
import { commodityPoolForFirm } from '../data/firms.js'
import { sfx } from '../utils/sound.js'

const RANK_ORDER = ['intern','graduate','analyst','junior','trader','senior','vp','partner']

export default function CrossTrainingPanel() {
  const { state, dispatch } = useStore()
  const rankIdx = RANK_ORDER.indexOf(state.rank || 'intern')
  const isSeniorPlus = rankIdx >= RANK_ORDER.indexOf('senior')
  if (!isSeniorPlus) return null
  const [open, setOpen] = useState(false)

  const firmPool = commodityPoolForFirm(state.firmId)
  const crossTrained = state.crossTrained || []
  const available = COMMODITY_LIST.filter(c => !firmPool.includes(c.id) && !crossTrained.some(x => x.commodityId === c.id))
  const maxCross = 2  // can have up to 2 cross-trained commodities

  function startTraining(commodityId) {
    dispatch({ type: 'START_CROSS_TRAINING', commodityId })
    setOpen(false)
    sfx.achievement()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#071017', border: '1px solid #282D33' }}
    >
      <div className="px-3 py-2.5 flex items-baseline justify-between" style={{ borderBottom: '1px solid #181D22' }}>
        <span style={{ color: '#F2C778', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          📚 Cross-training
        </span>
        <span className="text-[9px]" style={{ color: '#85858A', fontFamily: 'JetBrains Mono, monospace' }}>
          {crossTrained.length}/{maxCross} extra
        </span>
      </div>
      <div className="p-2.5">
        {crossTrained.length > 0 && (
          <div className="flex flex-col gap-1.5 mb-2">
            {crossTrained.map(ct => {
              const c = COMMODITIES[ct.commodityId]
              const daysLeft = Math.max(0, 90 - ((state.dayIndex || 0) - (ct.startedDay || 0)))
              return (
                <div key={ct.commodityId} className="px-2 py-1.5 rounded-md" style={{ background: 'rgba(0,0,0,0.25)' }}>
                  <div className="flex items-baseline justify-between">
                    <span style={{ color: c?.colour || '#FCFBFA', fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }}>{c?.symbol || ct.commodityId}</span>
                    <span className="text-[10px]" style={{ color: daysLeft > 0 ? '#F6AD55' : '#48BB78', fontFamily: 'JetBrains Mono, monospace' }}>
                      {daysLeft > 0 ? `learning · ${daysLeft}d` : 'fully trained'}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        )}
        {crossTrained.length < maxCross && (
          <>
            <button
              onClick={() => setOpen(v => !v)}
              className="w-full px-3 py-2 rounded-lg text-[11px]"
              style={{ background: 'rgba(255,255,255,0.04)', color: '#F2C778', border: '1px solid rgba(238,183,101,0.30)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.06em', textTransform: 'uppercase' }}
            >
              + Add cross-trained commodity
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden mt-2 max-h-48 overflow-y-auto"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {available.map(c => (
                      <button
                        key={c.id}
                        onClick={() => startTraining(c.id)}
                        className="px-2 py-1 rounded text-[10px]"
                        style={{ background: 'rgba(0,0,0,0.25)', color: c.colour, border: '1px solid #282D33', fontFamily: 'JetBrains Mono, monospace' }}
                      >
                        {c.symbol}
                      </button>
                    ))}
                  </div>
                  <div className="mt-2 text-[10px] italic" style={{ color: '#5F6165' }}>
                    90-day learning curve. Trades during the window pay 2× fees. After that the commodity is fully open to you.
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
        {crossTrained.length === 0 && !open && (
          <div className="mt-2 text-[10px] italic" style={{ color: '#5F6165' }}>
            Add a commodity outside your firm's pool. 90-day learning curve.
          </div>
        )}
      </div>
    </motion.div>
  )
}
