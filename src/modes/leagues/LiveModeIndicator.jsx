// LiveModeIndicator.jsx — Online F16: Real-Time Co-Trading
//
// A live-mode chip that lights up during shock events and the last
// 30 minutes of league close. Shows a pulsing badge + member-count
// chip ("4 of 8 trading right now"). The real chart-with-cursors
// surface lands when the realtime trade channel ships; this is the
// in-app entry point that signals "be here now".

import React, { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'

function shouldGoLive(league) {
  if (!league?.end_at) return false
  const remaining = new Date(league.end_at).getTime() - Date.now()
  // Last 30 minutes of league.
  if (remaining > 0 && remaining < 30 * 60_000) return true
  return false
}

export default function LiveModeIndicator({ league, members, activeShock }) {
  const [, setTick] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 30_000)
    return () => clearInterval(id)
  }, [])

  const closing = shouldGoLive(league)
  const live = closing || !!activeShock
  if (!live) return null
  const activeMembers = (members || []).filter(m => m.equity != null).length

  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: `linear-gradient(165deg, ${st.warn}33 0%, ${surface.raised} 80%)`,
        border: `1px solid ${st.warn}88`,
      }}
    >
      <div className="px-5 py-4 flex items-center gap-3">
        <span
          className="w-2.5 h-2.5 rounded-full animate-pulse shrink-0"
          style={{ background: st.warn }}
        />
        <div className="flex-1">
          <div
            className="mb-0.5"
            style={{
              color: st.warn,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            Live mode
          </div>
          <div style={{ color: ink.hi, fontSize: 13 }}>
            {closing ? 'Final 30 minutes — the chart is alive.' : 'Shock event — every trade prints in real time.'}
          </div>
          <div className="text-[11px] mt-0.5" style={{ color: ink.faint, fontFamily: type_.mono }}>
            {activeMembers} {activeMembers === 1 ? 'member' : 'members'} at the desk
          </div>
        </div>
      </div>
    </motion.div>
  )
}
