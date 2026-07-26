// LeagueTransferWindow.jsx — Online F9: Transfer Window
//
// A 24-hour mid-season window where players rebalance freely.
// Opt-in via twists.transfer_window. The panel surfaces:
//  - "next window opens in 2 days" (closed)
//  - "WINDOW OPEN — 14h left" (open)
//  - "window closed — what changed" (post)
//
// v1 announces the window; the actual no-fee rebalance is wired into
// the engine in a followup (currently every trade pays the standard fee).

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'

// Window opens at the halfway point of the league for 24h.
function computeWindow(league) {
  if (!league?.start_at || !league?.duration_days) return null
  const start = new Date(league.start_at).getTime()
  const total = league.duration_days * 24 * 60 * 60 * 1000
  const open = start + total * 0.5
  const close = open + 24 * 60 * 60 * 1000
  return { open, close }
}

function fmtRemaining(ms) {
  const h = Math.floor(ms / 3_600_000)
  const m = Math.floor((ms % 3_600_000) / 60_000)
  if (h > 24) return `${Math.floor(h / 24)}d ${h % 24}h`
  if (h >= 1) return `${h}h ${m}m`
  return `${m}m`
}

export default function LeagueTransferWindow({ league }) {
  if (!league?.config?.twists?.transfer_window) return null
  const window = useMemo(() => computeWindow(league), [league?.start_at, league?.duration_days])
  if (!window) return null

  const now = Date.now()
  const isOpen = now >= window.open && now < window.close
  const upcoming = now < window.open
  const closed = now >= window.close

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: isOpen ? `linear-gradient(165deg, ${st.warn}33 0%, ${surface.raised} 70%)` : surface.raised,
        border: `1px solid ${isOpen ? `${st.warn}88` : surface.borderHi}`,
      }}
    >
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>🔁</span>
          <span
            style={{
              color: isOpen ? st.warn : gold.warm,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            Transfer window
          </span>
        </div>
        {isOpen && (
          <span className="flex items-center gap-1 text-[10px]" style={{ color: st.warn, fontFamily: type_.mono }}>
            <span className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ background: st.warn }} />
            OPEN
          </span>
        )}
      </div>

      <div className="px-5 py-4">
        {upcoming && (
          <div className="text-[13px]" style={{ color: ink.body }}>
            Opens in <span style={{ color: ink.hi, fontFamily: type_.mono }}>{fmtRemaining(window.open - now)}</span>. 24-hour fee-free rebalance.
          </div>
        )}
        {isOpen && (
          <div className="text-[13px]" style={{ color: ink.hi }}>
            <strong style={{ color: st.warn }}>WINDOW IS OPEN.</strong> Closes in <span style={{ fontFamily: type_.mono }}>{fmtRemaining(window.close - now)}</span>.
            Rebalance everything, fee-free. Visible to the league.
          </div>
        )}
        {closed && (
          <div className="text-[13px]" style={{ color: ink.body }}>
            Window closed <span style={{ color: ink.muted, fontFamily: type_.mono }}>{fmtRemaining(now - window.close)} ago</span>. Final stretch — no more transfers.
          </div>
        )}
        <div className="mt-2 text-[10px] italic" style={{ color: ink.ghost }}>
          v1: announces the window. Fee-waiver lands with the engine pass.
        </div>
      </div>
    </motion.div>
  )
}
