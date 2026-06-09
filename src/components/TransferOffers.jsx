// TransferOffers.jsx — Career v2 Phase 7: firm transfer UI.
//
// Surfaces pending transfer offers as a tap-to-expand panel in the
// DailyLoop sidebar. Visible only when state.pendingTransferOffers
// has entries. Each offer expands to show salary/bonus/book + accept/
// decline. Accepting fires the ACCEPT_TRANSFER reducer; declining
// just removes that offer from the list.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { FIRMS } from '../data/firms.js'
import { fmtUSD } from '../utils/format.js'
import { sfx } from '../utils/sound.js'

const TYPE_LABEL = {
  lateral_within_city: 'Lateral',
  lateral_across_cities: 'Cross-city',
  partner_shortcut: 'Partner shortcut',
}

const TYPE_ACCENT = {
  lateral_within_city: '#63B3ED',
  lateral_across_cities: '#9F7AEA',
  partner_shortcut: '#A07D18',
}

export default function TransferOffers() {
  const { state, dispatch } = useStore()
  const offers = state.pendingTransferOffers || []
  const [openId, setOpenId] = useState(null)
  if (offers.length === 0) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#FCF8EE', border: '1px solid #D9CDAC' }}
    >
      <div className="px-3 py-2.5" style={{ borderBottom: '1px solid #FCF8EE' }}>
        <div className="flex items-baseline justify-between">
          <span style={{ color: '#B8922F', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
            ✉️ Transfer offers
          </span>
          <span className="text-[9px]" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace' }}>
            {offers.length} pending
          </span>
        </div>
      </div>

      <div className="p-2 flex flex-col gap-2">
        {offers.map(o => {
          const firm = FIRMS[o.targetFirmId]
          if (!firm) return null
          const isOpen = openId === o.id
          const accent = TYPE_ACCENT[o.type] || '#586A5B'
          return (
            <div
              key={o.id}
              className="rounded-xl overflow-hidden"
              style={{ background: '#F5EEDC', border: `1px solid ${accent}33` }}
            >
              <button
                onClick={() => setOpenId(isOpen ? null : o.id)}
                className="w-full px-3 py-2 text-left transition-colors flex items-center gap-2"
              >
                <span className="text-[9px] px-1.5 py-0.5 rounded-full uppercase tracking-widest" style={{ color: accent, background: `${accent}1a`, border: `1px solid ${accent}55` }}>
                  {TYPE_LABEL[o.type] || 'Offer'}
                </span>
                <span className="flex-1 truncate" style={{ color: '#17271B', fontFamily: 'Playfair Display, serif', fontSize: 13 }}>
                  {firm.shortName}
                </span>
                <span className="text-[10px]" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace' }}>
                  {isOpen ? '▾' : '▸'}
                </span>
              </button>
              <AnimatePresence>
                {isOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="px-3 pb-3 flex flex-col gap-1.5">
                      <div className="text-[11px] italic" style={{ color: '#2E3C30', fontFamily: 'Playfair Display, serif', lineHeight: 1.4 }}>
                        "{o.pitch}"
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 mt-1 text-[11px]">
                        <div className="flex justify-between gap-2 px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
                          <span style={{ color: '#7B8B7C' }}>Salary</span>
                          <span className="tabular-nums" style={{ color: '#17271B', fontFamily: 'JetBrains Mono, monospace' }}>{fmtUSD(o.salary, { decimals: 0 })}</span>
                        </div>
                        <div className="flex justify-between gap-2 px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
                          <span style={{ color: '#7B8B7C' }}>Signing</span>
                          <span className="tabular-nums" style={{ color: '#1F7A43', fontFamily: 'JetBrains Mono, monospace' }}>{fmtUSD(o.signingBonus, { decimals: 0 })}</span>
                        </div>
                        <div className="flex justify-between gap-2 px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
                          <span style={{ color: '#7B8B7C' }}>Book</span>
                          <span className="tabular-nums" style={{ color: '#17271B', fontFamily: 'JetBrains Mono, monospace' }}>{fmtUSD(o.bookSize, { decimals: 0 })}</span>
                        </div>
                        <div className="flex justify-between gap-2 px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
                          <span style={{ color: '#7B8B7C' }}>Specialty</span>
                          <span style={{ color: '#B8922F', fontFamily: 'JetBrains Mono, monospace', fontSize: 10 }}>{o.specialty}</span>
                        </div>
                      </div>
                      <div className="flex gap-1.5 mt-2">
                        <button
                          onClick={() => { dispatch({ type: 'ACCEPT_TRANSFER', offerId: o.id }); sfx.achievement() }}
                          className="flex-1 px-3 py-2 rounded-lg text-[11px] font-medium"
                          style={{ background: accent, color: '#F5EEDC', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.06em', textTransform: 'uppercase' }}
                        >
                          Accept
                        </button>
                        <button
                          onClick={() => { dispatch({ type: 'DECLINE_TRANSFER', offerId: o.id }); sfx.click() }}
                          className="px-3 py-2 rounded-lg text-[11px]"
                          style={{ background: 'rgba(255,255,255,0.04)', color: '#586A5B', border: '1px solid #D9CDAC', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.06em', textTransform: 'uppercase' }}
                        >
                          Decline
                        </button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )
        })}
      </div>
    </motion.div>
  )
}
