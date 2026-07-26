// SharedPortfolioInvite.jsx — Online F18: Shared Portfolio
//
// Opt-in via twists.pair_entries. The panel offers the player a way
// to pair up with a friend — they share one portfolio, both can
// trade, ranked as one. v1 surfaces the invite + records the
// pairing locally. The real shared-trading session waits on the
// shared_portfolios table.

import React, { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_,
} from '../../styles/tokens.js'

const KEY = (leagueId) => `commodex_shared_pair_${leagueId}`

export default function SharedPortfolioInvite({ league, members, meId }) {
  if (!league?.config?.twists?.pair_entries) return null
  const [pair, setPair] = useState(() => {
    try { return JSON.parse(localStorage.getItem(KEY(league.id)) || 'null') } catch { return null }
  })
  const [open, setOpen] = useState(false)
  const [target, setTarget] = useState(null)

  const others = (members || []).filter(m => m.user_id !== meId)

  function lock() {
    if (!target) return
    const t = others.find(m => m.user_id === target)
    const next = { partner_id: target, partner_name: t?.display_name, locked_at: Date.now() }
    setPair(next)
    setOpen(false)
    try { localStorage.setItem(KEY(league.id), JSON.stringify(next)) } catch {}
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: pair
          ? `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 70%)`
          : surface.raised,
        border: `1px solid ${pair ? gold.edge : surface.borderHi}`,
      }}
    >
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>👥</span>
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
            Shared portfolio
          </span>
        </div>
        <span className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
          Pair mode
        </span>
      </div>

      <div className="px-5 py-4">
        {pair ? (
          <div>
            <div className="text-[13px]" style={{ color: ink.hi }}>
              Paired with <span style={{ color: gold.warm, fontFamily: type_.serif }}>{pair.partner_name}</span>
            </div>
            <div className="text-[11px] mt-1" style={{ color: ink.faint }}>
              You share one portfolio + one rank. Both can trade. v2 syncs the desk live.
            </div>
          </div>
        ) : (
          <>
            <div className="text-[13px] mb-2" style={{ color: ink.body }}>
              Pair up with one league member. Same portfolio, same rank, same chat.
            </div>
            <button
              onClick={() => setOpen(v => !v)}
              className="px-3 py-2 rounded-lg text-[11px] font-medium"
              style={{
                background: gold.base,
                color: surface.deep,
                fontFamily: type_.mono,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              Pick a partner
            </button>
            <AnimatePresence>
              {open && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden mt-3 flex flex-wrap gap-1.5"
                >
                  {others.length === 0 ? (
                    <span style={{ color: ink.ghost, fontSize: 12, fontStyle: 'italic' }}>
                      Waiting on others to join…
                    </span>
                  ) : (
                    <>
                      {others.map(m => {
                        const active = target === m.user_id
                        return (
                          <button
                            key={m.user_id}
                            onClick={() => setTarget(m.user_id)}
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
                      <button
                        onClick={lock}
                        disabled={!target}
                        className="px-3 py-1.5 rounded-full text-[11px] disabled:opacity-40"
                        style={{
                          background: surface.raisedHi,
                          color: gold.warm,
                          border: `1px solid ${gold.edge}`,
                          fontFamily: type_.mono,
                        }}
                      >
                        Lock in pair
                      </button>
                    </>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
        <div className="mt-2 text-[10px] italic" style={{ color: ink.ghost }}>
          v1: pairing recorded locally. Shared-trade session lands with the shared_portfolios table.
        </div>
      </div>
    </motion.div>
  )
}
