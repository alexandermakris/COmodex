// FirmPressSection.jsx — Tycoon T5: CommodTimes Press Section for Firms
//
// A "press shelf" for the firm — composes 3 templated CommodTimes
// articles based on recent firm state (top trader, biggest win,
// biggest LP, founder profile). Refreshes when the underlying state
// changes. Shareable, screenshottable.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../../styles/tokens.js'

function dollars(n) {
  if (!Number.isFinite(n)) return '—'
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(1)}B`
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(0)}M`
  return `$${Math.round(n / 1000)}k`
}

function articles(state) {
  const firmName = state.firmName || 'The firm'
  const founder = state.founderProfile?.name || 'The founder'
  const aum = (state.lps || []).reduce((s, l) => s + l.allocation, 0) + (state.retained || 0)
  const traders = state.traders || []
  const topTrader = [...traders].sort((a, b) => (b.weekPnl || 0) - (a.weekPnl || 0))[0]
  const lpCount = (state.lps || []).length

  const out = []

  if (aum > 0) {
    out.push({
      eyebrow: 'Profile',
      title: `${firmName} crosses ${dollars(aum)} mark`,
      body: `${founder}'s firm passed ${dollars(aum)} in assets under management this week, drawing capital from ${lpCount} named LP${lpCount === 1 ? '' : 's'}. Industry observers note the firm's ${state.strategyKey || 'generalist'} positioning has proven resilient through the recent market rotation.`,
    })
  }
  if (topTrader) {
    out.push({
      eyebrow: 'Talent',
      title: `${topTrader.name} emerges as ${firmName}'s standout`,
      body: `${topTrader.name}, ${firmName}'s ${topTrader.specialty || 'generalist'} desk lead, has been the firm's top performer this quarter — a profile lifted further by ${founder}'s public praise of the trader in a recent letter.`,
    })
  }
  out.push({
    eyebrow: 'Position',
    title: `${firmName}: '${founder}' on the path ahead`,
    body: `In a written response to questions, ${founder} said the firm intends to "keep doing what we've been doing — finding mispriced spots in commodities and being patient about it." No commentary on raising new capital was provided.`,
  })
  return out.slice(0, 3)
}

export default function FirmPressSection({ state }) {
  const items = useMemo(() => articles(state), [state.firmName, state.retained, state.lps?.length, state.traders?.length])
  if (items.length === 0) return null
  return (
    <div className="rounded-3xl overflow-hidden" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>📰</span>
          <span
            style={{
              color: gold.warm,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            CommodTimes · firm press
          </span>
        </div>
      </div>
      <div className="p-3 flex flex-col gap-2">
        {items.map((a, i) => (
          <motion.div
            key={i}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="px-4 py-3 rounded-xl"
            style={{ background: surface.deep, border: `1px solid ${surface.border}` }}
          >
            <div
              className="mb-1"
              style={{
                color: gold.warm,
                fontSize: 9,
                letterSpacing: '0.22em',
                textTransform: 'uppercase',
                fontFamily: type_.mono,
              }}
            >
              {a.eyebrow}
            </div>
            <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 15, fontWeight: 500, lineHeight: 1.2, marginBottom: 6 }}>
              {a.title}
            </div>
            <div style={{ color: ink.body, fontSize: 12, lineHeight: 1.5 }}>
              {a.body}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
