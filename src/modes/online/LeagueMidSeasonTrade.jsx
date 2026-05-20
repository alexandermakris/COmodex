// LeagueMidSeasonTrade.jsx — Online F14: Mid-Season Trade (scaffolded)
//
// One voucher per league. Player taps "Propose trade" → picks a target
// member + a position from theirs + offers one of theirs. v1 stores
// proposals locally as outgoing offers; nothing actually swaps. v2
// wires the proposal table + accept/reject flow.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../../styles/tokens.js'

const KEY = (leagueId) => `commodex_midseason_trade_${leagueId}`

function readState(leagueId) {
  try {
    const raw = localStorage.getItem(KEY(leagueId))
    return raw ? JSON.parse(raw) : { voucher_used: false, proposals: [] }
  } catch { return { voucher_used: false, proposals: [] } }
}

function writeState(leagueId, state) {
  try { localStorage.setItem(KEY(leagueId), JSON.stringify(state)) } catch {}
}

export default function LeagueMidSeasonTrade({ league, members, meId }) {
  const [s, setS] = useState(() => readState(league?.id))
  const [open, setOpen] = useState(false)
  const [targetId, setTargetId] = useState(null)
  const [note, setNote] = useState('')

  useEffect(() => { setS(readState(league?.id)) }, [league?.id])

  const others = (members || []).filter(m => m.user_id !== meId)
  const used = s.voucher_used

  function propose() {
    if (!targetId) return
    const target = others.find(m => m.user_id === targetId)
    const next = {
      voucher_used: true,
      proposals: [
        ...(s.proposals || []),
        {
          id: `tr_${Date.now()}`,
          target_id: targetId,
          target_name: target?.display_name,
          note: note.trim(),
          status: 'pending',
          created_at: Date.now(),
        },
      ],
    }
    setS(next)
    writeState(league.id, next)
    setOpen(false)
    setTargetId(null)
    setNote('')
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: surface.raised,
        border: `1px solid ${used ? surface.borderHi : gold.edge}`,
      }}
    >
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
            Mid-season trade
          </span>
        </div>
        <span className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          {used ? '0 vouchers' : '1 voucher'}
        </span>
      </div>

      <div className="px-5 py-4">
        {used ? (
          <div>
            <div className="text-[13px] mb-2" style={{ color: ink.body }}>
              Voucher used this league.
            </div>
            <div className="flex flex-col gap-1.5">
              {(s.proposals || []).map(p => (
                <div
                  key={p.id}
                  className="px-3 py-2 rounded-lg text-[12px]"
                  style={{ background: surface.deep, border: `1px solid ${surface.border}` }}
                >
                  <div style={{ color: ink.hi }}>
                    To <span style={{ color: gold.warm }}>{p.target_name || 'a member'}</span> · status {p.status}
                  </div>
                  {p.note && (
                    <div className="italic mt-1" style={{ color: ink.muted, fontFamily: type_.serif }}>
                      "{p.note}"
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            <button
              onClick={() => setOpen(v => !v)}
              className="w-full px-4 py-2.5 rounded-xl text-[12px] font-medium transition-colors"
              style={{
                background: gold.base,
                color: surface.deep,
                fontFamily: type_.mono,
                letterSpacing: '0.04em',
                textTransform: 'uppercase',
              }}
            >
              Propose a trade
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden mt-3 flex flex-col gap-2"
                >
                  <div className="flex flex-wrap gap-1.5">
                    {others.length === 0 ? (
                      <span style={{ color: ink.ghost, fontSize: 12, fontStyle: 'italic' }}>
                        Waiting on other members to join…
                      </span>
                    ) : others.map(m => {
                      const active = targetId === m.user_id
                      return (
                        <button
                          key={m.user_id}
                          onClick={() => setTargetId(m.user_id)}
                          className="px-3 py-1.5 rounded-full text-[12px]"
                          style={{
                            background: active ? gold.faint : surface.deep,
                            color: active ? gold.warm : ink.body,
                            border: `1px solid ${active ? gold.edge : surface.borderHi}`,
                            fontFamily: type_.mono,
                          }}
                        >
                          {m.display_name}
                        </button>
                      )
                    })}
                  </div>
                  <input
                    value={note}
                    onChange={e => setNote(e.target.value)}
                    placeholder="Optional note — what are you offering?"
                    className="rounded-lg px-3 py-2 outline-none text-[12px]"
                    style={{
                      background: surface.deep,
                      border: `1px solid ${surface.borderHi}`,
                      color: ink.hi,
                    }}
                  />
                  <button
                    onClick={propose}
                    disabled={!targetId}
                    className="px-3 py-2 rounded-lg text-[11px] disabled:opacity-40"
                    style={{
                      background: surface.raisedHi,
                      color: gold.warm,
                      border: `1px solid ${gold.edge}`,
                      fontFamily: type_.mono,
                      letterSpacing: '0.06em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Send proposal (uses voucher)
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
        <div className="mt-2 text-[10px] italic" style={{ color: ink.ghost }}>
          v1: proposals saved locally. Counterparty accept/reject lands with the trade RPC.
        </div>
      </div>
    </motion.div>
  )
}
