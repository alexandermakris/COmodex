// Market Regime Dashboard — F8
// Reads the 23-variable web and classifies the current market regime so the
// player can quickly orient their strategy without reading every raw number.
//
// Regimes: Risk-On · Risk-Off · Energy Crunch · Stagflation · Disinflation · Neutral

import React from 'react'
import { useStore } from '../state/store.jsx'

const REGIMES = [
  {
    id: 'energy_crunch',
    label: 'Energy Crunch',
    colour: '#F59E0B',
    test: v => v.opec > 88 || v.geo > 7 || v.eia < -2,
    hint: 'CRUDE & NATGAS historically outperform. Consider long energy.'
  },
  {
    id: 'risk_on',
    label: 'Risk-On',
    colour: '#48BB78',
    test: v => v.risk > 105 && v.usd < 103 && v.pmi > 51,
    hint: 'COPPER & CRUDE benefit from growth optimism. Momentum favoured.'
  },
  {
    id: 'risk_off',
    label: 'Risk-Off',
    colour: '#FC8181',
    test: v => v.risk < 95 || v.geo > 6,
    hint: 'GOLD and safe havens outperform. Reduce cyclical exposure.'
  },
  {
    id: 'stagflation',
    label: 'Stagflation',
    colour: '#B794F4',
    test: v => v.inflation > 3.5 && v.realRate < 0.5 && v.pmi < 50,
    hint: 'GOLD as inflation hedge. Avoid long COPPER on weak growth.'
  },
  {
    id: 'disinflation',
    label: 'Disinflation',
    colour: '#63B3ED',
    test: v => v.inflation < 1.5 && v.realRate > 2 && v.usd > 104,
    hint: 'Strong USD pressures all commodities. Selective longs only.'
  }
]

function classifyRegime(variables) {
  if (!variables) return null
  const v = variables
  // Priority order: energy crunch > stagflation > risk-off > disinflation > risk-on
  for (const r of REGIMES) {
    if (r.test(v)) return r
  }
  return { id: 'neutral', label: 'Neutral', colour: '#A6A5A9', hint: 'No dominant theme. Focus on individual commodity catalysts.' }
}

// Compute a simple strength score for key variable groups (0-100)
function regimeStrength(variables) {
  if (!variables) return []
  const v = variables
  return [
    { label: 'USD',         value: Math.round(Math.min(100, Math.max(0, (v.usd - 95) / 15 * 100))),         colour: '#63B3ED', reverse: true },
    { label: 'Risk',        value: Math.round(Math.min(100, Math.max(0, (v.risk - 85) / 30 * 100))),        colour: '#48BB78' },
    { label: 'Geopolitical',value: Math.round(Math.min(100, Math.max(0, (v.geo  -  0) /  10 * 100))),        colour: '#FC8181' },
    { label: 'Inflation',   value: Math.round(Math.min(100, Math.max(0, (v.inflation - 0) / 6 * 100))),     colour: '#F59E0B' },
    { label: 'OPEC',        value: Math.round(Math.min(100, Math.max(0, (v.opec - 70) / 30 * 100))),        colour: '#EEB765' }
  ]
}

export default function MarketRegime({ compact = false }) {
  const { state } = useStore()
  const regime = classifyRegime(state.variables)
  const bars   = regimeStrength(state.variables)

  if (!regime) return null

  if (compact) {
    return (
      <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg border"
        style={{ borderColor: regime.colour + '60', background: regime.colour + '12' }}>
        <span className="w-1.5 h-1.5 rounded-full flex-none" style={{ backgroundColor: regime.colour }} />
        <span className="text-micro mono uppercase tracking-wider" style={{ color: regime.colour }}>{regime.label}</span>
      </div>
    )
  }

  return (
    <div className="card p-4 space-y-3">
      <div className="text-text-secondary text-micro uppercase tracking-wider">Market Regime</div>

      {/* Regime badge */}
      <div className="flex items-center gap-3 p-3 rounded-xl border"
        style={{ borderColor: regime.colour + '60', background: regime.colour + '10' }}>
        <span className="w-2.5 h-2.5 rounded-full flex-none" style={{ backgroundColor: regime.colour }} />
        <div>
          <div className="text-data font-semibold" style={{ color: regime.colour }}>{regime.label}</div>
          <div className="text-micro text-text-secondary mt-0.5">{regime.hint}</div>
        </div>
      </div>

      {/* Variable strength bars */}
      <div className="space-y-2">
        {bars.map(b => (
          <div key={b.label}>
            <div className="flex justify-between text-micro text-text-secondary mb-0.5">
              <span>{b.label}</span>
              <span className="mono">{b.value}</span>
            </div>
            <div className="h-1.5 rounded-full bg-bg-secondary">
              <div className="h-full rounded-full transition-all"
                style={{ width: `${b.value}%`, background: b.colour, opacity: 0.75 }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
