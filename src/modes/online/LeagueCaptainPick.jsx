// LeagueCaptainPick.jsx — Online F10: Captain Pick
//
// Sidebar panel surfacing the player's current week's captain. If no
// pick is set, prompts them. Once set, shows the multiplier badge.
//
// Persistence is localStorage-per-league for v1 — the captain pick
// belongs to the player's local view; broadcasting to other members
// arrives later via the league_members.captain_pick jsonb column.

import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { COMMODITIES } from '../../engine/commodities.js'
import { captainEnabled, currentWeekStartUtc, CAPTAIN_MULTIPLIER } from '../../engine/leagueExtras.js'
import { sfx } from '../../utils/sound.js'

function captainKey(leagueId, weekStart) {
  return `commodex_captain_pick_${leagueId}_${weekStart}`
}

function readPick(leagueId, weekStart) {
  try {
    const raw = localStorage.getItem(captainKey(leagueId, weekStart))
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function writePick(leagueId, weekStart, commodityId) {
  try {
    localStorage.setItem(
      captainKey(leagueId, weekStart),
      JSON.stringify({ commodity_id: commodityId, picked_at: Date.now() }),
    )
  } catch {}
}

export default function LeagueCaptainPick({ league }) {
  const weekStart = useMemo(() => currentWeekStartUtc(), [])
  const [pick, setPick] = useState(() => readPick(league?.id, weekStart))
  const [open, setOpen] = useState(false)

  useEffect(() => { setPick(readPick(league?.id, weekStart)) }, [league?.id, weekStart])

  if (!captainEnabled(league)) return null

  const commodityIds = league.config?.commodities || Object.keys(COMMODITIES).slice(0, 6)
  const picked = pick ? COMMODITIES[pick.commodity_id] : null

  function choose(id) {
    writePick(league.id, weekStart, id)
    setPick({ commodity_id: id, picked_at: Date.now() })
    setOpen(false)
    sfx.achievement()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: pick
          ? `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 70%)`
          : surface.raised,
        border: `1px solid ${pick ? gold.edge : surface.borderHi}`,
      }}
    >
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>⭐</span>
          <span
            style={{
              color: gold.warm,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
            }}
          >
            Captain pick
          </span>
        </div>
        <span
          className="text-[10px] tabular-nums"
          style={{ color: ink.faint, fontFamily: type_.mono }}
        >
          {CAPTAIN_MULTIPLIER}× this week
        </span>
      </div>

      <div className="px-5 py-4">
        {picked ? (
          <div className="flex items-center justify-between">
            <div>
              <div
                className="mb-0.5"
                style={{
                  color: ink.hi,
                  fontFamily: type_.serif,
                  fontSize: 17,
                }}
              >
                {picked.name}
              </div>
              <div className="text-[11px]" style={{ color: ink.faint }}>
                Locked for the week
              </div>
            </div>
            <button
              onClick={() => setOpen(true)}
              className="text-[11px] px-2.5 py-1 rounded-full transition-colors"
              style={{
                color: ink.muted,
                border: `1px solid ${surface.borderHi}`,
                background: surface.deep,
              }}
              title="Change pick (only valid before Monday open in v2)"
            >
              Change
            </button>
          </div>
        ) : (
          <button
            onClick={() => setOpen(true)}
            className="w-full px-4 py-3 rounded-xl text-[13px] font-medium transition-colors"
            style={{
              background: gold.base,
              color: surface.deep,
              fontFamily: type_.mono,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = gold.warm }}
            onMouseLeave={(e) => { e.currentTarget.style.background = gold.base }}
          >
            Pick your captain
          </button>
        )}
      </div>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
            style={{ borderTop: `1px solid ${surface.border}` }}
          >
            <div className="px-3 py-3 flex flex-wrap gap-1.5">
              {commodityIds.map(id => {
                const c = COMMODITIES[id]
                if (!c) return null
                const active = pick?.commodity_id === id
                return (
                  <button
                    key={id}
                    onClick={() => choose(id)}
                    className="px-3 py-1.5 rounded-full text-[12px] transition-colors"
                    style={{
                      background: active ? gold.faint : surface.deep,
                      color: active ? gold.warm : ink.body,
                      border: `1px solid ${active ? gold.edge : surface.borderHi}`,
                      fontFamily: type_.mono,
                    }}
                  >
                    {c.name}
                  </button>
                )
              })}
            </div>
            <div
              className="px-5 py-2 text-[11px] italic"
              style={{ color: ink.ghost, borderTop: `1px solid ${surface.border}` }}
            >
              {CAPTAIN_MULTIPLIER}× P&L on your pick. Visible to the league at Monday open.
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
