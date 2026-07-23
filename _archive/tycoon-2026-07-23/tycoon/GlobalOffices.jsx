// GlobalOffices.jsx — Tycoon T18: Global Offices
// Surfaces 3 international desk options once AUM ≥ $25M. Each desk
// costs a one-time setup + unlocks a specialty bonus.

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { sfx } from '../../utils/sound.js'

const DESKS = [
  { id: 'singapore', city: 'Singapore', perk: '+15% returns on metals + softs',  setup: 2_000_000 },
  { id: 'houston',   city: 'Houston',   perk: '+20% returns on energy',          setup: 1_500_000 },
  { id: 'sao_paulo', city: 'São Paulo', perk: '+15% returns on grains + softs',  setup: 1_200_000 },
]

const KEY = (id) => `commodex_global_offices_${id || 'default'}`

function readOpen(id) {
  try { return JSON.parse(localStorage.getItem(KEY(id)) || '[]') } catch { return [] }
}
function writeOpen(id, list) {
  try { localStorage.setItem(KEY(id), JSON.stringify(list)) } catch {}
}

function dollars(n) {
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`
  return `$${Math.round(n / 1000)}k`
}

export default function GlobalOffices({ state }) {
  const aum = (state.lps || []).reduce((s, l) => s + l.allocation, 0) + (state.retained || 0)
  const [opened, setOpened] = useState(() => readOpen(state.id))

  if (aum < 25_000_000) return null

  function open(deskId) {
    if (opened.includes(deskId)) return
    const next = [...opened, deskId]
    setOpened(next); writeOpen(state.id, next); sfx.achievement()
  }

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
      <div className="px-5 py-3 flex items-baseline justify-between" style={{ borderBottom: `1px solid ${surface.border}` }}>
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🌐</span>
          <span style={{ color: gold.warm, fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono }}>
            Global offices
          </span>
        </div>
        <span className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          {opened.length} / {DESKS.length}
        </span>
      </div>
      <div className="p-3 flex flex-col gap-2">
        {DESKS.map(d => {
          const isOpen = opened.includes(d.id)
          return (
            <div key={d.id} className="px-3 py-2 rounded-lg flex items-center justify-between" style={{ background: surface.deep, border: `1px solid ${isOpen ? gold.edge : surface.border}` }}>
              <div className="min-w-0">
                <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 13 }}>{d.city}</div>
                <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>{d.perk}</div>
              </div>
              {isOpen ? (
                <span className="px-2 py-0.5 rounded-full text-[10px]" style={{ color: gold.warm, background: gold.faint, border: `1px solid ${gold.edge}`, fontFamily: type_.mono }}>Open</span>
              ) : (
                <button onClick={() => open(d.id)} className="px-2.5 py-1 rounded-full text-[10px]" style={{ background: surface.raisedHi, color: ink.body, border: `1px solid ${surface.borderHi}`, fontFamily: type_.mono }}>
                  Open · {dollars(d.setup)}
                </button>
              )}
            </div>
          )
        })}
      </div>
      <div className="px-5 py-2 text-[10px] italic" style={{ color: ink.ghost, borderTop: `1px solid ${surface.border}` }}>
        v1: cosmetic. Engine pass adds desk-specific return bonuses.
      </div>
    </div>
  )
}
