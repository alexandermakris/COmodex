// OfficeMap — the firm's geographic footprint at a glance.
// Each city shows: status (open / unlocked-but-pending / locked), the AUM
// threshold needed to unlock, headcount on that desk, and revenue share.
// Tabbed view inside the firm-panel overlay surfaced from the header.

import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { OFFICE_UNLOCKS } from './officeUnlocks.js'
import { officeByKey } from '../../data/officeCatalog.js'
import { fmtCash, traderRevPerSec } from '../../engine/firmEngine.js'

export default function OfficeMap({ state, onClose }) {
  const [tab, setTab] = useState('map') // map | list

  const openKeys = new Set((state.offices || []).map(o => o.key))
  const pending = state.pendingOfficeUnlock?.key
  const aum = state.aum || 0
  // All knowable cities (london is starter; not in OFFICE_UNLOCKS).
  const cities = [
    { key: 'london', aumThreshold: 0, region: 'Home desk' },
    ...OFFICE_UNLOCKS,
  ].map(c => {
    const catalog = officeByKey(c.key)
    const status = openKeys.has(c.key) ? 'open'
                  : c.key === pending ? 'pending'
                  : aum >= (c.aumThreshold || 0) ? 'pending'
                  : 'locked'
    const desk = (state.traders || []).filter(t => (t.officeKey || state.offices?.[0]?.key) === c.key)
    const headcount = desk.length
    const revPerSec = desk.reduce((s, t) => s + traderRevPerSec(t, state), 0)
    return { ...c, ...catalog, status, headcount, revPerSec }
  })

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-start justify-center px-4 py-10 overflow-y-auto"
    >
      <motion.div
        initial={{ scale: 0.95, y: 12, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="w-full max-w-2xl bg-[#FCF8EE] border border-[#A07D18]/30 rounded-3xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#1a1f2e] flex items-start justify-between">
          <div>
            <div className="text-[10px] tracking-[0.5em] text-[#A07D18]/70 uppercase">
              Network
            </div>
            <h2 className="text-2xl mt-1" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
              {(state.offices || []).length} {(state.offices || []).length === 1 ? 'desk' : 'desks'} open
            </h2>
          </div>
          <button onClick={onClose} className="text-[#586A5B] hover:text-[#17271B] text-lg">✕</button>
        </div>

        <div className="px-6 pt-3 border-b border-[#1a1f2e]">
          <div className="flex gap-3">
            <TabButton active={tab === 'map'}  onClick={() => setTab('map')}>Map</TabButton>
            <TabButton active={tab === 'list'} onClick={() => setTab('list')}>List</TabButton>
          </div>
        </div>

        <div className="px-4 py-4 max-h-[60vh] overflow-y-auto">
          {tab === 'map' && <MapView cities={cities} />}
          {tab === 'list' && <ListView cities={cities} aum={aum} />}
        </div>
      </motion.div>
    </motion.div>
  )
}

function TabButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={`text-[11px] uppercase tracking-widest pb-2 transition-colors ${active ? 'text-[#A07D18] border-b border-[#A07D18]' : 'text-[#586A5B] hover:text-[#17271B] border-b border-transparent'}`}
    >
      {children}
    </button>
  )
}

// Simple coordinate-mapped world view. Cities sit on an abstract world band
// (x: longitude-ish, y: latitude-ish) drawn against a dark backdrop. Glyph
// colour = status. This isn't geo-accurate; it's a flavour map.
const COORDS = {
  london:    { x: 48, y: 36, label: 'London' },
  newyork:   { x: 28, y: 40, label: 'NYC' },
  houston:   { x: 24, y: 50, label: 'Houston' },
  geneva:    { x: 50, y: 38, label: 'Geneva' },
  singapore: { x: 76, y: 58, label: 'SGP' },
  dubai:     { x: 62, y: 50, label: 'Dubai' },
}

function MapView({ cities }) {
  return (
    <div className="relative bg-[#04060B] rounded-xl border border-[#1a1f2e] overflow-hidden" style={{ paddingBottom: '52%' }}>
      {/* Abstract longitude grid */}
      <svg className="absolute inset-0 w-full h-full opacity-20" preserveAspectRatio="none" viewBox="0 0 100 52">
        {[15, 30, 45, 60, 75].map(x => (
          <line key={x} x1={x} y1={0} x2={x} y2={52} stroke="#2D3748" strokeWidth="0.2" />
        ))}
        {[15, 26, 37, 48].map(y => (
          <line key={y} x1={0} y1={y} x2={100} y2={y} stroke="#2D3748" strokeWidth="0.2" />
        ))}
      </svg>

      {/* Connection lines between open desks */}
      <svg className="absolute inset-0 w-full h-full pointer-events-none" preserveAspectRatio="none" viewBox="0 0 100 52">
        {cities.filter(c => c.status === 'open').flatMap((a, i, arr) =>
          arr.slice(i + 1).filter(b => b.status === 'open').map(b => {
            const ca = COORDS[a.key], cb = COORDS[b.key]
            if (!ca || !cb) return null
            return (
              <line
                key={`${a.key}-${b.key}`}
                x1={ca.x} y1={ca.y} x2={cb.x} y2={cb.y}
                stroke="#C8A84B" strokeWidth="0.15" strokeOpacity="0.5" strokeDasharray="0.6 0.6"
              />
            )
          }),
        )}
      </svg>

      {/* City markers */}
      {cities.map(c => {
        const coord = COORDS[c.key]
        if (!coord) return null
        const colour = c.status === 'open'    ? '#48BB78'
                      : c.status === 'pending' ? '#C8A84B'
                      :                          '#4a5568'
        return (
          <div
            key={c.key}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
            style={{ left: `${coord.x}%`, top: `${(coord.y / 52) * 100}%` }}
          >
            <div
              className="w-2.5 h-2.5 rounded-full"
              style={{
                background: colour,
                boxShadow: c.status !== 'locked' ? `0 0 10px ${colour}` : 'none',
                animation: c.status === 'pending' ? 'comodex-map-pulse 1.6s ease-in-out infinite' : 'none',
              }}
            />
            <div
              className="mt-1 text-[9px] uppercase tracking-widest whitespace-nowrap"
              style={{ color: colour, opacity: c.status === 'locked' ? 0.5 : 1 }}
            >
              {coord.label}
            </div>
          </div>
        )
      })}

      <style>{`
        @keyframes comodex-map-pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: 0.4; transform: scale(1.3); } }
      `}</style>
    </div>
  )
}

function ListView({ cities, aum }) {
  return (
    <div className="space-y-2">
      {cities.map(c => {
        const colour = c.status === 'open'    ? '#48BB78'
                      : c.status === 'pending' ? '#C8A84B'
                      :                          '#4a5568'
        const tag = c.status === 'open'    ? 'OPEN'
                  : c.status === 'pending'  ? 'AVAILABLE'
                  :                          'LOCKED'
        const aumLeft = Math.max(0, (c.aumThreshold || 0) - aum)
        return (
          <div
            key={c.key}
            className="rounded-xl border border-[#1a1f2e] bg-[#F5EEDC] px-4 py-3"
            style={{ borderLeft: `3px solid ${colour}` }}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-2 flex-wrap">
                  <span className="text-base" style={{ color: colour }}>{c.emoji}</span>
                  <span className="text-base" style={{ fontFamily: "'Playfair Display', Georgia, serif" }}>
                    {c.label}
                  </span>
                  <span className="text-[9px] uppercase tracking-widest" style={{ color: colour }}>{tag}</span>
                </div>
                <div className="text-[11px] text-[#586A5B] mt-0.5">
                  {c.region || ''} · spec <span style={{ color: '#C8A84B' }}>{c.specialization}</span>
                </div>
                {c.headline && c.status !== 'open' && (
                  <div className="text-[11px] text-[#7B8B7C] mt-1 italic">{c.headline}</div>
                )}
              </div>
              <div className="text-right text-[11px] flex-shrink-0">
                {c.status === 'open' ? (
                  <>
                    <div className="text-[#586A5B]">{c.headcount} on desk</div>
                    <div className="font-mono text-[#48BB78] mt-0.5">+£{c.revPerSec.toFixed(2)}/s</div>
                  </>
                ) : c.status === 'pending' ? (
                  <div className="text-[#A07D18] font-mono">letter is waiting</div>
                ) : (
                  <div className="text-[#586A5B] font-mono">
                    {fmtCash(aumLeft, { decimals: 0 })} to go
                  </div>
                )}
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}
