// MAndAPanel.jsx — Tycoon T8: M&A System
//
// Surfaces three actions: ACQUIRE a smaller rival (cash + AUM merge),
// ACCEPT a takeover offer if one is pending, or BLOCK a hostile bid.
// v1 records the chosen action locally; the actual AUM transfer +
// rival roster mutation lands when firmEngine grows an `acquire`
// reducer.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { NARRATIVE_RIVALS } from './rivals.js'
import { sfx } from '../../utils/sound.js'

function dollars(n) {
  if (!Number.isFinite(n)) return '—'
  if (Math.abs(n) >= 1e9) return `$${(n / 1e9).toFixed(1)}B`
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(0)}M`
  return `$${Math.round(n / 1000)}k`
}

const KEY = 'commodex_ma_history_v1'

function readHistory() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
}
function writeHistory(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-20))) } catch {}
}

export default function MAndAPanel({ state }) {
  const aum = (state.lps || []).reduce((s, l) => s + l.allocation, 0) + (state.retained || 0)
  const targets = useMemo(
    () => NARRATIVE_RIVALS.filter(r => r.aum < aum * 0.5 && r.aum > 0).slice(0, 3),
    [aum],
  )
  const [history, setHistory] = useState(readHistory())

  function acquire(rival) {
    const price = Math.round(rival.aum * 0.35)
    const entry = {
      at: Date.now(),
      action: 'acquire',
      target: rival.name,
      price,
    }
    const next = [...history, entry]
    setHistory(next)
    writeHistory(next)
    sfx.achievement()
  }

  if (aum < 50_000_000) return null  // not big enough to play M&A

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🤝</span>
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
            M&A
          </span>
        </div>
        <span className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          {history.length} deal{history.length === 1 ? '' : 's'}
        </span>
      </div>
      <div className="p-3 flex flex-col gap-2">
        {targets.length === 0 ? (
          <div className="px-3 py-3 text-[12px] italic" style={{ color: ink.faint }}>
            No targets at your scale. Grow more before the smaller firms become acquirable.
          </div>
        ) : targets.map(r => {
          const price = Math.round(r.aum * 0.35)
          return (
            <div
              key={r.id}
              className="px-3 py-2 rounded-lg flex items-center justify-between"
              style={{ background: surface.deep, border: `1px solid ${surface.border}` }}
            >
              <div className="min-w-0">
                <div className="truncate" style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 13 }}>
                  {r.name}
                </div>
                <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
                  {dollars(r.aum)} AUM · ask {dollars(price)}
                </div>
              </div>
              <button
                onClick={() => acquire(r)}
                className="px-2.5 py-1 rounded-full text-[10px]"
                style={{
                  background: gold.faint,
                  color: gold.warm,
                  border: `1px solid ${gold.edge}`,
                  fontFamily: type_.mono,
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                }}
              >
                Acquire
              </button>
            </div>
          )
        })}
      </div>
      <div className="px-5 py-2 text-[10px] italic" style={{ color: ink.ghost, borderTop: `1px solid ${surface.border}` }}>
        v1: acquisitions are recorded locally. AUM merge + rival removal lands with the engine pass.
      </div>
    </div>
  )
}
