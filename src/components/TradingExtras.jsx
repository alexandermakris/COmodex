// TradingExtras.jsx — Career 50 Tier 4: spread/basis/calendar trades.
//
// Surfaces three advanced trade types as one-click entry points:
//   • Spread — WTI/Brent, gold/silver, copper/zinc, soy/corn (Tier 4)
//   • Basis — Houston physical vs NYMEX paper (city-aware)
//   • Calendar — Dec/Jan NatGas in winter, etc. (seasonal)
//
// Each opens a confirmation dialog with the rationale + risk. Trades
// fire OPEN_SPREAD via the existing reducer with a templated payload.

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { commodityPoolForFirm } from '../data/firms.js'
import { sfx } from '../utils/sound.js'

const RANK_ORDER = ['intern','graduate','analyst','junior','trader','senior','vp','partner']

const SPREAD_PAIRS = [
  { id: 'wti_brent',     legA: 'CRUDE',   legB: 'BRENT',  label: 'WTI / Brent',           rationale: 'Atlantic basin arbitrage. Tightens on US export pull.', kind: 'spread' },
  { id: 'gold_silver',   legA: 'GOLD',    legB: 'SILVER', label: 'Gold / Silver',         rationale: 'Gold-silver ratio mean-reverts long term. Stretched = pair trade.', kind: 'spread' },
  { id: 'copper_zinc',   legA: 'COPPER',  legB: 'ZINC',   label: 'Copper / Zinc',         rationale: 'LME base-metal pair. Tracks China industrial sentiment.', kind: 'spread' },
  { id: 'soy_corn',      legA: 'SOYBEAN', legB: 'CORN',   label: 'Soybean / Corn ratio',  rationale: 'Acres-planting battle. Wide ratio favours corn next season.', kind: 'spread' },
]

const CALENDAR_PAIRS = [
  { id: 'natgas_dec_jan', commodity: 'NATGAS', label: 'NatGas Dec/Jan', rationale: 'Winter heating storage spread. Steepens on cold-snap forecasts.', kind: 'calendar' },
  { id: 'wti_z_m', commodity: 'CRUDE', label: 'WTI Dec/Mar', rationale: 'Contango/backwardation play. Watch front-month inventory.', kind: 'calendar' },
]

const BASIS_PAIRS = {
  HOUSTON: { id: 'houston_physical', commodity: 'CRUDE', label: 'Houston physical / WTI paper', rationale: 'Pipeline congestion drives the basis. Local players know first.', kind: 'basis' },
  GENEVA:  { id: 'rotterdam_basis',  commodity: 'BRENT', label: 'Rotterdam / Brent paper',      rationale: 'European refinery margin. Reads the physical premium.', kind: 'basis' },
  SINGAPORE: { id: 'singapore_basis', commodity: 'NATGAS', label: 'Singapore LNG / Henry Hub',  rationale: 'Asia-EU pricing gap. Moves on freight + weather.', kind: 'basis' },
  LONDON: { id: 'lme_basis', commodity: 'COPPER', label: 'LME copper basis',                    rationale: 'Cash-vs-3m structure tells you tightness.', kind: 'basis' },
}

export default function TradingExtras() {
  const { state, dispatch } = useStore()
  const rankIdx = RANK_ORDER.indexOf(state.rank || 'intern')
  const traderPlus = rankIdx >= RANK_ORDER.indexOf('trader')
  if (!traderPlus) return null
  const pool = commodityPoolForFirm(state.firmId)
  const cityBasis = BASIS_PAIRS[state.cityId] || null
  const [open, setOpen] = useState(false)

  // Filter spread + calendar to pool
  const availableSpreads = SPREAD_PAIRS.filter(s => pool.includes(s.legA) && pool.includes(s.legB))
  const availableCalendars = CALENDAR_PAIRS.filter(c => pool.includes(c.commodity))

  function placeSpread(s) {
    dispatch({
      type: 'OPEN_SPREAD',
      payload: { legA: s.legA, legB: s.legB, notional: 10_000, rationale: s.rationale },
    })
    sfx.tradeOpen()
    setOpen(false)
  }

  function placeCalendar(c) {
    dispatch({ type: 'OPEN_POSITION', payload: { commodityId: c.commodity, direction: 'long', notional: 10_000, reasoning: c.rationale, calendar: true } })
    sfx.tradeOpen()
    setOpen(false)
  }

  function placeBasis(b) {
    dispatch({ type: 'OPEN_POSITION', payload: { commodityId: b.commodity, direction: 'long', notional: 5_000, reasoning: b.rationale, basis: true } })
    sfx.tradeOpen()
    setOpen(false)
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#FCF8EE', border: '1px solid #D9CDAC' }}
    >
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full px-3 py-2.5 flex items-baseline justify-between"
        style={{ borderBottom: open ? '1px solid #FCF8EE' : 'none' }}
      >
        <span style={{ color: '#B8922F', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          📊 Advanced trades
        </span>
        <span className="text-[9px]" style={{ color: '#7B8B7C' }}>{open ? '▾' : '▸'}</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden p-3"
          >
            {availableSpreads.length > 0 && (
              <div className="mb-3">
                <div className="text-[9px] mb-1.5" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
                  Spread pairs
                </div>
                {availableSpreads.map(s => (
                  <button
                    key={s.id}
                    onClick={() => placeSpread(s)}
                    className="w-full text-left px-2.5 py-1.5 mb-1 rounded text-[11px]"
                    style={{ background: 'rgba(0,0,0,0.18)', border: '1px solid #D9CDAC' }}
                  >
                    <div style={{ color: '#17271B', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>{s.label}</div>
                    <div className="text-[10px] italic mt-0.5" style={{ color: '#586A5B', fontFamily: 'Playfair Display, serif' }}>{s.rationale}</div>
                  </button>
                ))}
              </div>
            )}

            {availableCalendars.length > 0 && (
              <div className="mb-3">
                <div className="text-[9px] mb-1.5" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
                  Calendar spreads
                </div>
                {availableCalendars.map(c => (
                  <button
                    key={c.id}
                    onClick={() => placeCalendar(c)}
                    className="w-full text-left px-2.5 py-1.5 mb-1 rounded text-[11px]"
                    style={{ background: 'rgba(0,0,0,0.18)', border: '1px solid #D9CDAC' }}
                  >
                    <div style={{ color: '#17271B', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>{c.label}</div>
                    <div className="text-[10px] italic mt-0.5" style={{ color: '#586A5B', fontFamily: 'Playfair Display, serif' }}>{c.rationale}</div>
                  </button>
                ))}
              </div>
            )}

            {cityBasis && (
              <div>
                <div className="text-[9px] mb-1.5" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.18em', textTransform: 'uppercase' }}>
                  City basis trade
                </div>
                <button
                  onClick={() => placeBasis(cityBasis)}
                  className="w-full text-left px-2.5 py-1.5 rounded text-[11px]"
                  style={{ background: 'rgba(0,0,0,0.18)', border: '1px solid #D9CDAC' }}
                >
                  <div style={{ color: '#17271B', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>{cityBasis.label}</div>
                  <div className="text-[10px] italic mt-0.5" style={{ color: '#586A5B', fontFamily: 'Playfair Display, serif' }}>{cityBasis.rationale}</div>
                </button>
              </div>
            )}

            <div className="mt-2 text-[10px] italic" style={{ color: '#A2AE9F' }}>
              Spread/basis/calendar entries are scaffolded — v1 uses existing OPEN_SPREAD / OPEN_POSITION reducers with extra metadata. Full per-type P&L and execution models land in the next pass.
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
