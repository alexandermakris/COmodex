// CohortSocialPanel.jsx — Career 50 #5, #8: gossip + lunch + drinks.
// Surfaces pending cohort social events as a stacked-card panel in
// the sidebar.

import React from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { sfx } from '../utils/sound.js'

function GossipCard({ gossip, onDismiss }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className="rounded-xl px-3 py-2.5"
      style={{ background: 'rgba(159,122,234,0.08)', border: '1px solid rgba(159,122,234,0.30)' }}
    >
      <div style={{ color: '#9F7AEA', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, marginBottom: 4 }}>
        💬 Desk gossip
      </div>
      <div style={{ color: '#CBD5E0', fontFamily: 'Playfair Display, serif', fontSize: 12, lineHeight: 1.45, fontStyle: 'italic' }}>
        {gossip.text}
      </div>
      <button onClick={onDismiss} className="mt-2 text-[10px] uppercase" style={{ color: '#8899AA', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
        Dismiss
      </button>
    </motion.div>
  )
}

function LunchCard({ lunch, onAccept, onDecline }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className="rounded-xl px-3 py-2.5"
      style={{ background: 'rgba(72,187,120,0.08)', border: '1px solid rgba(72,187,120,0.30)' }}
    >
      <div style={{ color: '#48BB78', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, marginBottom: 4 }}>
        🥪 Lunch
      </div>
      <div style={{ color: '#CBD5E0', fontFamily: 'Playfair Display, serif', fontSize: 12, lineHeight: 1.45, fontStyle: 'italic' }}>
        {lunch.text}
      </div>
      <div className="flex gap-1.5 mt-2">
        <button onClick={onAccept} className="px-2.5 py-1 rounded text-[10px] uppercase" style={{ background: '#48BB78', color: '#0A0E1A', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
          Go
        </button>
        <button onClick={onDecline} className="px-2.5 py-1 rounded text-[10px] uppercase" style={{ background: 'transparent', color: '#8899AA', border: '1px solid #2D3748', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
          Pass
        </button>
      </div>
    </motion.div>
  )
}

function NightOutCard({ night, onAccept, onDecline }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className="rounded-xl px-3 py-2.5"
      style={{ background: 'rgba(232,197,107,0.10)', border: '1px solid rgba(232,197,107,0.35)' }}
    >
      <div style={{ color: '#E8C56B', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, marginBottom: 4 }}>
        🍻 Drinks tonight
      </div>
      <div style={{ color: '#CBD5E0', fontFamily: 'Playfair Display, serif', fontSize: 12, lineHeight: 1.45, fontStyle: 'italic' }}>
        {night.text}
      </div>
      <div className="flex gap-1.5 mt-2">
        <button onClick={onAccept} className="px-2.5 py-1 rounded text-[10px] uppercase" style={{ background: '#E8C56B', color: '#0A0E1A', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
          In
        </button>
        <button onClick={onDecline} className="px-2.5 py-1 rounded text-[10px] uppercase" style={{ background: 'transparent', color: '#8899AA', border: '1px solid #2D3748', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
          Skip
        </button>
      </div>
    </motion.div>
  )
}

function LifeEventCard({ event, onDismiss }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
      className="rounded-xl px-3 py-2.5"
      style={{ background: 'rgba(99,179,237,0.08)', border: '1px solid rgba(99,179,237,0.30)' }}
    >
      <div style={{ color: '#63B3ED', fontSize: 9, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', fontWeight: 700, marginBottom: 4 }}>
        🎈 Cohort news
      </div>
      <div style={{ color: '#CBD5E0', fontFamily: 'Playfair Display, serif', fontSize: 12, lineHeight: 1.45, fontStyle: 'italic' }}>
        {event.text}
      </div>
      <button onClick={onDismiss} className="mt-2 text-[10px] uppercase" style={{ color: '#8899AA', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
        Dismiss
      </button>
    </motion.div>
  )
}

export default function CohortSocialPanel() {
  const { state, dispatch } = useStore()
  const gossip = state.pendingGossip
  const lunch = state.pendingLunch
  const night = state.pendingNightOut
  const life = state.cohortNpcLifeEvent
  if (!gossip && !lunch && !night && !life) return null
  return (
    <div className="flex flex-col gap-2">
      <AnimatePresence>
        {life && (
          <LifeEventCard
            key={life.id}
            event={life}
            onDismiss={() => { dispatch({ type: 'CLEAR_NPC_LIFE_EVENT' }); sfx.click() }}
          />
        )}
        {gossip && (
          <GossipCard
            key={gossip.id}
            gossip={gossip}
            onDismiss={() => { dispatch({ type: 'CLEAR_GOSSIP' }); sfx.click() }}
          />
        )}
        {lunch && (
          <LunchCard
            key={lunch.id}
            lunch={lunch}
            onAccept={() => { dispatch({ type: 'COHORT_LUNCH_ACCEPT', inviterId: lunch.inviterId, lunchId: lunch.id }); sfx.achievement() }}
            onDecline={() => { dispatch({ type: 'COHORT_LUNCH_DECLINE' }); sfx.click() }}
          />
        )}
        {night && (
          <NightOutCard
            key={night.id}
            night={night}
            onAccept={() => { dispatch({ type: 'COHORT_LUNCH_ACCEPT', inviterId: night.inviterId, lunchId: night.id }); sfx.achievement() }}
            onDecline={() => { dispatch({ type: 'COHORT_LUNCH_DECLINE' }); sfx.click() }}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
