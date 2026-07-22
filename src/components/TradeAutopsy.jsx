// TradeAutopsy.jsx — the post-mortem card shown after a real loss.
//
// Three labeled sections: what you believed, what happened, the tell.
// Dismissing records the autopsy into state.lossBook so the Journal can
// surface a running loss book.

import React from 'react'
import { motion } from 'framer-motion'
import { gold, surface, text as ink, status as st } from '../styles/tokens.js'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { buildAutopsy } from '../engine/autopsy.js'
import { fmtUSD } from '../utils/format.js'

function Section({ label, children }) {
  return (
    <div className="space-y-1.5">
      <div
        className="text-[11px] font-medium uppercase tracking-wider"
        style={{ color: gold.base }}
      >
        {label}
      </div>
      <div className="text-[14px] leading-relaxed" style={{ color: ink.body }}>
        {children}
      </div>
    </div>
  )
}

export default function TradeAutopsy({ trade }) {
  const { state, dispatch } = useStore()
  if (!trade) return null

  const autopsy = buildAutopsy(trade, state)
  const { believed, happened, tell } = autopsy
  const c = COMMODITIES[trade.commodityId]
  const moveColour = happened.pctMove >= 0 ? st.profit : st.loss

  const dismiss = () => {
    dispatch({
      type: 'RECORD_AUTOPSY',
      autopsy: {
        day: state.dayIndex,
        tradeId: trade.id,
        believed,
        happened,
        tell,
      },
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border p-6 space-y-5"
      style={{ backgroundColor: surface.raised, borderColor: surface.borderHi }}
    >
      <div className="flex items-start justify-between">
        <div>
          <div
            className="text-[10px] uppercase tracking-[0.32em]"
            style={{ color: `${gold.base}99` }}
          >
            Trade autopsy
          </div>
          <div className="font-serif text-[20px] mt-1" style={{ color: ink.hi }}>
            {c ? c.name : trade.commodityId}
          </div>
        </div>
        <div className="text-right">
          <div className="mono text-[20px] font-semibold" style={{ color: st.loss }}>
            {fmtUSD(happened.pnl, { sign: true, decimals: 0 })}
          </div>
          <div className="text-[11px]" style={{ color: ink.faint }}>
            {happened.daysHeld} day{happened.daysHeld === 1 ? '' : 's'} held
          </div>
        </div>
      </div>

      <div className="h-px" style={{ backgroundColor: surface.border }} />

      <Section label="What you believed">
        <span
          className="uppercase text-[11px] font-semibold mr-2"
          style={{ color: believed.direction === 'long' ? st.profit : st.loss }}
        >
          {believed.direction}
        </span>
        {believed.thesis || believed.reasoning ? (
          <span className="italic">"{believed.thesis || believed.reasoning}"</span>
        ) : (
          <span style={{ color: ink.faint }}>No written thesis on this trade.</span>
        )}
      </Section>

      <Section label="What happened">
        Entry{' '}
        <span className="mono" style={{ color: ink.hi }}>
          {happened.entryPrice != null ? happened.entryPrice.toFixed(2) : '—'}
        </span>
        {' → exit '}
        <span className="mono" style={{ color: ink.hi }}>
          {happened.exitPrice != null ? happened.exitPrice.toFixed(2) : '—'}
        </span>
        {'  '}
        <span className="mono" style={{ color: moveColour }}>
          ({happened.pctMove >= 0 ? '+' : ''}{happened.pctMove.toFixed(2)}%)
        </span>
      </Section>

      <Section label="The tell">
        {tell ? (
          tell.text
        ) : (
          <span style={{ color: ink.faint }}>
            No single driver stands out over the holding window.
          </span>
        )}
      </Section>

      <button
        onClick={dismiss}
        className="w-full py-2.5 rounded-xl text-[14px] font-medium transition-colors"
        style={{ color: ink.body, border: `1px solid ${surface.borderHi}` }}
      >
        Log it and move on →
      </button>
    </motion.div>
  )
}
