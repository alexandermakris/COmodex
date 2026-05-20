// LeagueDraft.jsx — Online F13: Pre-Season Draft (scaffolded)
//
// Opt-in via twists.draft. Shows a one-time picker letting the player
// claim a small set of commodities for the league. Picks save locally
// per league. v1 doesn't enforce exclusive access (would require engine
// integration); the UI surfaces the chosen roster on every load.

import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../../styles/tokens.js'
import { COMMODITIES } from '../../engine/commodities.js'
import { sfx } from '../../utils/sound.js'

const KEY = (leagueId) => `commodex_league_draft_${leagueId}`
const DRAFT_SIZE = 3

function readDraft(leagueId) {
  try {
    const raw = localStorage.getItem(KEY(leagueId))
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function writeDraft(leagueId, picks) {
  try { localStorage.setItem(KEY(leagueId), JSON.stringify({ picks, picked_at: Date.now() })) } catch {}
}

function draftEnabled(league) {
  return !!(league?.config?.twists?.draft)
}

export default function LeagueDraft({ league }) {
  const [draft, setDraft] = useState(() => readDraft(league?.id))
  const [open, setOpen] = useState(false)

  useEffect(() => { setDraft(readDraft(league?.id)) }, [league?.id])

  if (!draftEnabled(league)) return null

  const roster = league.config?.commodities || Object.keys(COMMODITIES).slice(0, 8)

  function togglePick(id) {
    const cur = new Set(draft?.picks || [])
    if (cur.has(id)) cur.delete(id)
    else if (cur.size < DRAFT_SIZE) cur.add(id)
    setDraft({ picks: Array.from(cur), picked_at: Date.now() })
  }

  function commit() {
    if (!draft || (draft.picks?.length || 0) === 0) return
    writeDraft(league.id, draft.picks)
    setOpen(false)
    sfx.achievement()
  }

  const haveDrafted = (draft?.picks?.length || 0) >= 1

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: surface.raised,
        border: `1px solid ${haveDrafted ? gold.edge : surface.borderHi}`,
      }}
    >
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🏈</span>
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
            Pre-season draft
          </span>
        </div>
        <span
          className="text-[10px] tabular-nums"
          style={{ color: ink.faint, fontFamily: type_.mono }}
        >
          Pick {DRAFT_SIZE}
        </span>
      </div>

      <div className="px-5 py-4">
        {haveDrafted && !open ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(draft.picks || []).map(id => {
                const c = COMMODITIES[id]
                return (
                  <span
                    key={id}
                    className="px-3 py-1 rounded-full text-[12px]"
                    style={{
                      background: gold.faint,
                      color: gold.warm,
                      border: `1px solid ${gold.edge}`,
                      fontFamily: type_.mono,
                    }}
                  >
                    {c?.name || id}
                  </span>
                )
              })}
            </div>
            <button
              onClick={() => setOpen(true)}
              className="self-start text-[11px] px-2.5 py-1 rounded-full"
              style={{
                color: ink.muted,
                border: `1px solid ${surface.borderHi}`,
                background: surface.deep,
              }}
            >
              Re-draft
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-1.5 mb-3">
              {roster.map(id => {
                const c = COMMODITIES[id]
                if (!c) return null
                const active = (draft?.picks || []).includes(id)
                return (
                  <button
                    key={id}
                    onClick={() => togglePick(id)}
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
            <button
              onClick={commit}
              disabled={!draft || (draft.picks?.length || 0) === 0}
              className="w-full px-4 py-2.5 rounded-xl text-[12px] font-medium transition-colors disabled:opacity-40"
              style={{
                background: gold.base,
                color: surface.deep,
                fontFamily: type_.mono,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              Lock in {(draft?.picks?.length || 0)} pick{(draft?.picks?.length || 0) === 1 ? '' : 's'}
            </button>
          </>
        )}
        <div
          className="mt-2 text-[10px] italic"
          style={{ color: ink.ghost }}
        >
          v1: cosmetic — full peer-exclusive enforcement lands with the draft RPC.
        </div>
      </div>
    </motion.div>
  )
}
