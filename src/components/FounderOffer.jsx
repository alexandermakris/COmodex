// FounderOffer.jsx — Career v2 Phase 9: Boutique Founder transition.
//
// Visible only when isFounderEligible(state). The "stuck at VP for 4+
// years" release valve. Accepting hands the player off to Tycoon mode
// with a seeded firm.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { isFounderEligible, describeFounderOffer } from '../engine/boutiqueFounder.js'
import { fmtUSD } from '../utils/format.js'
import { sfx } from '../utils/sound.js'

export default function FounderOffer() {
  const { state, dispatch } = useStore()
  const eligible = useMemo(() => isFounderEligible(state), [state.rank, state.dayIndex, state.lastPromotionDay, state.founderOfferDeclinedAt])
  if (!eligible) return null
  const offer = describeFounderOffer(state)

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{
        background: 'linear-gradient(165deg, rgba(200,168,75,0.18) 0%, #0D1220 70%)',
        border: '1px solid rgba(200,168,75,0.55)',
        boxShadow: '0 12px 28px -16px rgba(200,168,75,0.40)',
      }}
    >
      <div className="px-3 py-2.5" style={{ borderBottom: '1px solid rgba(200,168,75,0.30)' }}>
        <span style={{ color: '#E8C56B', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          ✦ The Founder Offer
        </span>
      </div>
      <div className="px-3 py-3">
        <div className="text-[12px] italic mb-3" style={{ color: '#CBD5E0', fontFamily: 'Playfair Display, serif', lineHeight: 1.5 }}>
          {offer.pitch}
        </div>
        <div className="grid grid-cols-2 gap-1.5 text-[11px] mb-3">
          <div className="flex justify-between gap-2 px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
            <span style={{ color: '#8899AA' }}>Starting AUM</span>
            <span className="tabular-nums" style={{ color: '#E8C56B', fontFamily: 'JetBrains Mono, monospace' }}>{fmtUSD(offer.initialAum, { decimals: 0 })}</span>
          </div>
          <div className="flex justify-between gap-2 px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
            <span style={{ color: '#8899AA' }}>LPs</span>
            <span style={{ color: '#F7FAFC', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}>{offer.lps.length}</span>
          </div>
          <div className="flex justify-between gap-2 px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
            <span style={{ color: '#8899AA' }}>Salary give-up</span>
            <span className="tabular-nums" style={{ color: '#FC8181', fontFamily: 'JetBrains Mono, monospace' }}>−{fmtUSD(offer.salaryGiveUp, { decimals: 0 })}/y</span>
          </div>
          <div className="flex justify-between gap-2 px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
            <span style={{ color: '#8899AA' }}>Title</span>
            <span style={{ color: '#48BB78', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}>Founder + Partner</span>
          </div>
        </div>
        <div className="flex gap-1.5">
          <button
            onClick={() => { dispatch({ type: 'ACCEPT_FOUNDER_OFFER' }); sfx.cinematic() }}
            className="flex-1 px-3 py-2 rounded-lg text-[11px] font-medium"
            style={{ background: '#C8A84B', color: '#0A0E1A', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.06em', textTransform: 'uppercase' }}
          >
            Take the offer
          </button>
          <button
            onClick={() => { dispatch({ type: 'DECLINE_FOUNDER_OFFER' }); sfx.click() }}
            className="px-3 py-2 rounded-lg text-[11px]"
            style={{ background: 'rgba(255,255,255,0.04)', color: '#A0AEC0', border: '1px solid #2D3748', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.06em', textTransform: 'uppercase' }}
          >
            Wait
          </button>
        </div>
        <div className="mt-2 text-[10px] italic" style={{ color: '#5A6878' }}>
          Accepting transitions you to Tycoon mode as a founder. Career mode pauses; you can come back.
        </div>
      </div>
    </motion.div>
  )
}
