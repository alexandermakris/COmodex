import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITY_LIST } from '../engine/commodities.js'

const CORRELATIONS = {
  'OIL-NATGAS':   0.72,
  'OIL-GOLD':     0.35,
  'OIL-COPPER':   0.41,
  'OIL-WHEAT':   -0.12,
  'OIL-CORN':    -0.08,
  'OIL-SILVER':   0.38,
  'OIL-COFFEE':  -0.05,
  'NATGAS-GOLD':  0.18,
  'NATGAS-WHEAT': 0.22,
  'NATGAS-CORN':  0.19,
  'GOLD-SILVER':  0.88,
  'GOLD-COPPER':  0.42,
  'COPPER-SILVER':0.55,
  'WHEAT-CORN':   0.79,
  'WHEAT-COFFEE': 0.31,
  'CORN-COFFEE':  0.28,
}

const SHORT = {
  OIL: 'OIL', CRUDE: 'OIL', NATGAS: 'GAS', GOLD: 'GLD',
  COPPER: 'CPR', WHEAT: 'WHT', CORN: 'CRN', SILVER: 'SLV', COFFEE: 'CFE',
}

// Canonical keys used in CORRELATIONS
const CORR_KEY = {
  OIL: 'OIL', GAS: 'NATGAS', GLD: 'GOLD', CPR: 'COPPER',
  WHT: 'WHEAT', CRN: 'CORN', SLV: 'SILVER', CFE: 'COFFEE',
}

function corr(a, b) {
  const key = [a, b].sort().join('-')
  return CORRELATIONS[key] ?? 0
}

function cellBg(val, isDiag) {
  if (isDiag) return 'bg-yellow-600/30'
  if (val > 0.6)  return 'bg-green-800/70'
  if (val >= 0.3) return 'bg-green-900/40'
  if (val > -0.3) return 'bg-bg-secondary'
  if (val >= -0.6) return 'bg-red-900/40'
  return 'bg-red-800/70'
}

function implication(aShort, bShort, val) {
  const aName = aShort
  const bName = bShort
  if (val >= 0.6)  return `${aName} ↑ often pulls ${bName} ↑ — watch for lag`
  if (val >= 0.3)  return `${aName} & ${bName} share a moderate positive link — use as a confirmation signal`
  if (val <= -0.6) return `${aName} ↑ tends to push ${bName} ↓ — a natural hedge pair`
  if (val <= -0.3) return `${aName} & ${bName} have a mild inverse relationship — partial hedge value`
  return `${aName} & ${bName} move largely independently`
}

function diversificationNote(aShort, bShort, val) {
  if (val >= 0.7) return `${aShort} & ${bShort} move together — diversifying between them adds little`
  return null
}

export default function CommodityInterconnectionMap() {
  const { state } = useStore()
  const [selectedCommodity, setSelectedCommodity] = useState(null)

  if (state.dayIndex < 10) return null

  // Build list of short labels from COMMODITY_LIST ids
  const labels = COMMODITY_LIST
    .map(c => SHORT[c.id])
    .filter(Boolean)
    .filter((v, i, arr) => arr.indexOf(v) === i) // dedupe

  // Ensure standard order
  const ORDER = ['OIL', 'GAS', 'GLD', 'CPR', 'WHT', 'CRN', 'SLV', 'CFE']
  const commodities = ORDER.filter(s => labels.includes(s) || CORR_KEY[s])

  // For correlation lookups, map short label -> CORR_KEY
  function corrByLabel(a, b) {
    return corr(CORR_KEY[a], CORR_KEY[b])
  }

  let insights = null
  if (selectedCommodity) {
    const others = commodities.filter(c => c !== selectedCommodity)
    const pairs = others.map(c => ({ label: c, val: corrByLabel(selectedCommodity, c) }))
    pairs.sort((a, b) => b.val - a.val)
    const topPos = pairs.filter(p => p.val > 0).slice(0, 2)
    const topNeg = pairs.filter(p => p.val < 0).slice(0, 2)

    insights = { topPos, topNeg }
  }

  return (
    <div className="card p-4">
      <h3 className="text-h mb-3">Commodity Correlations</h3>

      <div className="overflow-x-auto">
        <table className="border-collapse">
          <thead>
            <tr>
              <th className="w-8 h-6" />
              {commodities.map(col => (
                <th key={col} className="w-6 h-6 text-center">
                  <span className="text-micro text-text-secondary mono">{col}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {commodities.map(row => {
              const isSelected = selectedCommodity === row
              return (
                <tr
                  key={row}
                  onClick={() => setSelectedCommodity(isSelected ? null : row)}
                  className={`cursor-pointer ${isSelected ? 'opacity-100' : 'opacity-90 hover:opacity-100'}`}
                >
                  <td className="pr-1 text-right">
                    <span className={`text-micro mono ${isSelected ? 'text-gold' : 'text-text-secondary'}`}>
                      {row}
                    </span>
                  </td>
                  {commodities.map(col => {
                    const isDiag = row === col
                    const val = isDiag ? 1 : corrByLabel(row, col)
                    const bg = cellBg(val, isDiag)
                    return (
                      <td key={col} className="p-px">
                        <div
                          className={`w-6 h-6 flex items-center justify-center rounded-sm ${bg}`}
                          title={isDiag ? '1.00' : val.toFixed(2)}
                        >
                          {!isDiag && val !== 0 && (
                            <span className="text-micro mono leading-none opacity-80">
                              {val.toFixed(2).replace('0.', '.').replace('-0.', '-.') }
                            </span>
                          )}
                        </div>
                      </td>
                    )
                  })}
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="flex gap-3 mt-3 flex-wrap">
        {[
          { bg: 'bg-green-800/70', label: 'Strong +' },
          { bg: 'bg-green-900/40', label: 'Moderate +' },
          { bg: 'bg-bg-secondary border border-border', label: 'Neutral' },
          { bg: 'bg-red-900/40', label: 'Moderate −' },
          { bg: 'bg-red-800/70', label: 'Strong −' },
        ].map(({ bg, label }) => (
          <div key={label} className="flex items-center gap-1">
            <div className={`w-3 h-3 rounded-sm ${bg}`} />
            <span className="text-micro text-text-secondary">{label}</span>
          </div>
        ))}
      </div>

      {/* Insights panel */}
      {selectedCommodity && insights && (
        <div className="mt-4 border-t border-border pt-3 space-y-2">
          <p className="text-micro text-text-secondary mb-1">
            Correlations for <span className="text-gold mono">{selectedCommodity}</span>
          </p>

          {insights.topPos.length > 0 && (
            <div className="space-y-1">
              {insights.topPos.map(({ label, val }) => {
                const note = diversificationNote(selectedCommodity, label, val)
                return (
                  <div key={label} className="flex items-start gap-2">
                    <span className="chip text-micro text-profit">+{val.toFixed(2)}</span>
                    <span className="text-micro text-text-secondary">
                      {note ?? implication(selectedCommodity, label, val)}
                    </span>
                  </div>
                )
              })}
            </div>
          )}

          {insights.topNeg.length > 0 && (
            <div className="space-y-1">
              {insights.topNeg.map(({ label, val }) => (
                <div key={label} className="flex items-start gap-2">
                  <span className="chip text-micro text-loss">{val.toFixed(2)}</span>
                  <span className="text-micro text-text-secondary">
                    {implication(selectedCommodity, label, val)}
                  </span>
                </div>
              ))}
            </div>
          )}

          {insights.topPos.length === 0 && insights.topNeg.length === 0 && (
            <p className="text-micro text-text-secondary">No notable correlations found.</p>
          )}
        </div>
      )}

      {!selectedCommodity && (
        <p className="text-micro text-text-secondary mt-3">Click a row to see correlation insights.</p>
      )}
    </div>
  )
}
