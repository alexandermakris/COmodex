// Social Calendar — networking events that appear 1-2x/week.
// Attending costs energy but builds relationships, surfaces intel, boosts social capital.
// Declining is free. Player chooses once per event.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

export default function SocialEventCard({ onDone }) {
  const { state, dispatch } = useStore()
  const ev = state.socialEventToday
  if (!ev) return null

  const attend = () => {
    dispatch({ type: 'ATTEND_SOCIAL_EVENT', event: ev })
    onDone?.()
  }

  const decline = () => {
    dispatch({ type: 'DECLINE_SOCIAL_EVENT', event: ev })
    onDone?.()
  }

  const energyLabel = ev.energyCost ? `−${ev.energyCost}⚡` : 'Free'

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
      className="card p-6 animate-dealIn border-l-4"
      style={{ borderLeftColor: '#9AE6B4' }}
    >
      <div className="flex items-center gap-2 mb-1">
        <span className="text-micro mono uppercase tracking-[0.3em] text-[#9AE6B4]">Social Calendar</span>
        <span className="text-micro text-text-secondary">· {ev.type || 'Invitation'}</span>
      </div>
      <div className="text-h font-semibold mt-2">{ev.title}</div>
      <p className="mt-3 text-body leading-relaxed text-text-secondary">{ev.description}</p>

      {/* Benefits preview */}
      <div className="mt-4 flex flex-wrap gap-2">
        {ev.energyCost > 0 && (
          <span className="chip text-micro border-yellow-500/40 text-yellow-400">{energyLabel} energy</span>
        )}
        {ev.relBonus > 0 && (
          <span className="chip text-micro border-profit/40 text-profit">+{ev.relBonus} relationships</span>
        )}
        {ev.socialBonus > 0 && (
          <span className="chip text-micro border-[#9AE6B4]/40 text-[#9AE6B4]">+{ev.socialBonus} social capital</span>
        )}
        {ev.intelChance && (
          <span className="chip text-micro border-blue-400/40 text-blue-300">🔎 intel chance</span>
        )}
        {ev.knowledgeBonus > 0 && (
          <span className="chip text-micro border-gold/40 text-gold">+{ev.knowledgeBonus} knowledge</span>
        )}
      </div>

      <div className="mt-5 flex gap-3">
        <button onClick={decline} className="btn flex-1">
          Decline — stay at the desk
        </button>
        <button
          onClick={attend}
          disabled={ev.energyCost > 0 && state.energy < ev.energyCost}
          className="btn-primary flex-1 disabled:opacity-50"
        >
          Attend ({energyLabel})
        </button>
      </div>
      {ev.energyCost > 0 && state.energy < ev.energyCost && (
        <div className="text-micro text-loss mt-2 text-center">Not enough energy to attend.</div>
      )}
    </motion.div>
  )
}
