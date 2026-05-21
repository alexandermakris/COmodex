// CityWorldPanel.jsx — Career 50 Tier 5: city + world UI.
// Surfaces active annual event, travel destinations, apartments.

import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { activeCityEvent, travelDestinationsFor, travelPayload, apartmentsFor } from '../engine/cityWorld.js'
import { fmtUSD } from '../utils/format.js'
import { sfx } from '../utils/sound.js'

const RANK_ORDER = ['intern','graduate','analyst','junior','trader','senior','vp','partner']

export default function CityWorldPanel() {
  const { state, dispatch } = useStore()
  const [tab, setTab] = useState('events')
  const event = activeCityEvent(state)
  const rankIdx = RANK_ORDER.indexOf(state.rank || 'intern')
  const canTravel = rankIdx >= RANK_ORDER.indexOf('senior')
  const destinations = travelDestinationsFor(state.cityId)
  const apartments = apartmentsFor(state.cityId)
  const ownedApartment = state.apartment

  function bookTravel(destId) {
    const p = travelPayload(state.cityId, destId)
    dispatch({ type: 'BOOK_TRAVEL', payload: p })
    sfx.achievement()
  }
  function buyApartment(apt) {
    if ((state.personalWealth || 0) < apt.cost) return
    dispatch({ type: 'BUY_APARTMENT', apartment: apt })
    sfx.achievement()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#0D1220', border: '1px solid #2D3748' }}
    >
      <div className="px-3 py-2.5 flex items-center justify-between" style={{ borderBottom: '1px solid #1C2333' }}>
        <span style={{ color: '#E8C56B', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          🌍 City + World
        </span>
        <div className="flex gap-1">
          {['events', 'travel', 'apt'].map(t => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className="text-[9px] px-1.5 py-0.5 rounded uppercase"
              style={{
                background: tab === t ? 'rgba(200,168,75,0.18)' : 'transparent',
                color: tab === t ? '#E8C56B' : '#8899AA',
                border: tab === t ? '1px solid rgba(200,168,75,0.45)' : '1px solid transparent',
                fontFamily: 'JetBrains Mono, monospace',
                letterSpacing: '0.08em',
              }}
            >
              {t === 'events' ? 'Events' : t === 'travel' ? 'Travel' : 'Apt'}
            </button>
          ))}
        </div>
      </div>

      <div className="p-3">
        {tab === 'events' && (
          event ? (
            <div className="px-2.5 py-2 rounded" style={{ background: 'rgba(200,168,75,0.10)', border: '1px solid rgba(200,168,75,0.35)' }}>
              <div className="text-[10px]" style={{ color: '#E8C56B', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.15em', textTransform: 'uppercase' }}>
                {event.upcoming ? `In ${event.daysUntil}d` : `${event.daysRemaining}d remaining`}
              </div>
              <div style={{ color: '#F7FAFC', fontFamily: 'Playfair Display, serif', fontSize: 14, marginTop: 4 }}>
                {event.label}
              </div>
              <div className="text-[10px] mt-1" style={{ color: '#48BB78', fontFamily: 'JetBrains Mono, monospace' }}>
                {event.boost.sector} desks +{Math.round((event.boost.multiplier - 1) * 100)}%
              </div>
            </div>
          ) : (
            <div className="text-[11px] italic" style={{ color: '#A0AEC0' }}>
              No active city events. The annual calendar fires once per year per city.
            </div>
          )
        )}

        {tab === 'travel' && (
          canTravel ? (
            destinations.length > 0 ? (
              <div className="flex flex-col gap-1">
                {destinations.map(dest => (
                  <button
                    key={dest}
                    onClick={() => bookTravel(dest)}
                    className="text-left px-2.5 py-1.5 rounded text-[11px]"
                    style={{ background: 'rgba(0,0,0,0.18)', border: '1px solid #2D3748' }}
                  >
                    <div style={{ color: '#F7FAFC' }}>3-day trip to {dest.replace('_', ' ')}</div>
                    <div className="text-[9px] mt-0.5" style={{ color: '#A0AEC0', fontFamily: 'JetBrains Mono, monospace' }}>
                      −15 energy · +2 knowledge · +5 LP rel
                    </div>
                  </button>
                ))}
              </div>
            ) : null
          ) : (
            <div className="text-[11px] italic" style={{ color: '#A0AEC0' }}>
              Travel unlocks at Senior Trader.
            </div>
          )
        )}

        {tab === 'apt' && (
          ownedApartment ? (
            <div>
              <div className="text-[11px] mb-1" style={{ color: '#CBD5E0' }}>
                You own: <strong style={{ color: '#F7FAFC' }}>{ownedApartment.label}</strong>
              </div>
              <div className="text-[10px]" style={{ color: '#A0AEC0', fontFamily: 'JetBrains Mono, monospace' }}>
                {fmtUSD(ownedApartment.cost, { decimals: 0 })} · +{ownedApartment.moodBoost} mood
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {apartments.map(apt => {
                const canAfford = (state.personalWealth || 0) >= apt.cost
                return (
                  <button
                    key={apt.id}
                    onClick={() => buyApartment(apt)}
                    disabled={!canAfford}
                    className="text-left px-2.5 py-1.5 rounded text-[11px] disabled:opacity-40"
                    style={{ background: 'rgba(0,0,0,0.18)', border: '1px solid #2D3748' }}
                  >
                    <div style={{ color: '#F7FAFC' }}>{apt.label}</div>
                    <div className="text-[9px] mt-0.5" style={{ color: canAfford ? '#48BB78' : '#FC8181', fontFamily: 'JetBrains Mono, monospace' }}>
                      {fmtUSD(apt.cost, { decimals: 0 })} · +{apt.moodBoost} mood
                    </div>
                  </button>
                )
              })}
            </div>
          )
        )}
      </div>
    </motion.div>
  )
}
