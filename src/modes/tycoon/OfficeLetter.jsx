// OfficeLetter — letter card surfaced when AUM crosses a city's unlock
// threshold. Same typewritten visual language as LPLetter so all "decision
// cards" feel like part of the same correspondence channel.

import React from 'react'
import { motion } from 'framer-motion'
import { unlockByKey, enrichedUnlock } from './officeUnlocks.js'

export default function OfficeLetter({ pending, onAccept, onDecline }) {
  if (!pending) return null
  const u = enrichedUnlock(unlockByKey(pending.key))
  if (!u) return null

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center px-4 py-10 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.92, y: 20, opacity: 0, rotate: 1 }}
        animate={{ scale: 1, y: 0, opacity: 1, rotate: 0 }}
        exit={{ scale: 0.95, opacity: 0 }}
        transition={{ type: 'spring', stiffness: 180, damping: 22 }}
        className="w-full max-w-lg rounded-lg overflow-hidden relative"
        style={{
          background: 'linear-gradient(135deg, #F7F3E8 0%, #ECE5D2 100%)',
          color: '#2A2418',
          boxShadow: '0 30px 80px rgba(0,0,0,0.6)',
          borderLeft: '4px solid #C8A84B',
        }}
      >
        <div
          aria-hidden
          className="absolute inset-0 flex items-center justify-center pointer-events-none select-none overflow-hidden"
          style={{ fontFamily: "'Playfair Display', Georgia, serif", color: 'rgba(42,36,24,0.05)', fontSize: '8rem', transform: 'rotate(-12deg)', whiteSpace: 'nowrap' }}
        >
          {u.label}
        </div>

        <div className="relative px-7 py-6">
          <div className="flex items-baseline justify-between border-b border-[#2A2418]/20 pb-3 mb-4">
            <div>
              <div className="text-base" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                {u.label} · {u.specialization} desk
              </div>
              <div className="text-[10px] uppercase tracking-widest mt-0.5 opacity-60">
                {u.region}
              </div>
            </div>
            <div
              className="text-[9px] uppercase tracking-widest px-2 py-0.5 rounded-sm"
              style={{ background: '#C8A84B', color: '#0A0E1A' }}
            >
              Expansion
            </div>
          </div>

          <div
            className="text-2xl mb-3"
            style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
          >
            {u.headline}
          </div>

          <div className="space-y-2.5 text-[13px] leading-relaxed">
            <p>{u.blurb}</p>
            <p>
              The desk will open with <span className="font-semibold">{u.slots} seats</span>,
              specialising in {u.specialization}. Your first local hire is shortlisted: a{' '}
              <span className="italic">{u.localHire}</span>.
            </p>
            <p>
              Region-specific events will start landing on your desk: {humanizeBias(u.eventBias)}.
            </p>
          </div>

          <div className="mt-5 space-y-1.5">
            <button
              onClick={onAccept}
              className="w-full text-left px-3 py-2 rounded-md border transition-colors hover:bg-[#2A2418]/5"
              style={{ borderColor: '#48BB78' }}
            >
              <div className="text-[13px] font-semibold" style={{ color: '#2A2418' }}>
                Open the {u.label} desk
              </div>
              <div className="text-[10px] opacity-70 mt-0.5">
                {u.slots} new seats · +4 prestige · region-specific events unlock
              </div>
            </button>
            <button
              onClick={onDecline}
              className="w-full text-left px-3 py-2 rounded-md border transition-colors hover:bg-[#2A2418]/5"
              style={{ borderColor: 'rgba(42,36,24,0.25)' }}
            >
              <div className="text-[13px] font-semibold" style={{ color: '#2A2418' }}>
                Stay focused
              </div>
              <div className="text-[10px] opacity-70 mt-0.5">
                Pass for now. The offer will not come back.
              </div>
            </button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}

function humanizeBias(bias) {
  switch (bias) {
    case 'us_macro':         return 'Fed days, payrolls, treasury auctions'
    case 'physical_metals':  return 'refinery outages, vault audits, central-bank purchases'
    case 'asia_lng':         return 'cargo diversions, Chinese demand prints, Japanese restarts'
    case 'us_oil':           return 'Cushing draws, refining margins, pipeline pulls'
    case 'sanctions':        return 'sovereign moves, sanctions exemptions, Gulf politics'
    default:                 return 'region-specific market moves'
  }
}
