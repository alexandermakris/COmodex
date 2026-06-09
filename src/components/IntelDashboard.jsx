import { useState } from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITY_INTEL = {
  CRUDE:  { label: 'Crude Oil',    colour: '#BE3A2B', vars: ['opec','eia','refinery','geo'],            icon: '🛢️' },
  NATGAS: { label: 'Natural Gas',  colour: '#63B3ED', vars: ['storage','hdd','lng','indDemand'],        icon: '🔥' },
  GOLD:   { label: 'Gold',         colour: '#A07D18', vars: ['realRate','cbBuying','inflation','usd'],  icon: '🥇' },
  COPPER: { label: 'Copper',       colour: '#F6AD55', vars: ['pmi','infra','mineDisrupt','ev'],         icon: '🔧' },
  WHEAT:  { label: 'Wheat',        colour: '#9AE6B4', vars: ['blackSea','harvest','foodAlert'],         icon: '🌾' },
}

const VAR_META = {
  opec:       { label: 'OPEC Compliance',  unit: '%',     min: 60,  max: 100, mean: 85,   bullHigh: true  },
  eia:        { label: 'EIA Inventory Δ',  unit: 'mbbl',  min: -5,  max: 5,   mean: 0,    bullHigh: false },
  refinery:   { label: 'Refinery Util.',   unit: '%',     min: 75,  max: 95,  mean: 87,   bullHigh: true  },
  geo:        { label: 'Geopolitical Risk',unit: '',      min: 0,   max: 15,  mean: 2,    bullHigh: true  },
  storage:    { label: 'Storage vs 5Y',    unit: '%',     min: -30, max: 30,  mean: 0,    bullHigh: false },
  hdd:        { label: 'Heating Deg. Days',unit: '',      min: 0,   max: 40,  mean: 18,   bullHigh: true  },
  lng:        { label: 'LNG Utilisation',  unit: '%',     min: 70,  max: 100, mean: 88,   bullHigh: true  },
  indDemand:  { label: 'Industrial Demand',unit: '',      min: 80,  max: 120, mean: 100,  bullHigh: true  },
  realRate:   { label: 'Real Rate',        unit: '%',     min: -2,  max: 4,   mean: 1.2,  bullHigh: false },
  cbBuying:   { label: 'CB Buying',        unit: 't/yr',  min: 0,   max: 800, mean: 400,  bullHigh: true  },
  inflation:  { label: 'Inflation Exp.',   unit: '%',     min: 1,   max: 4,   mean: 2.3,  bullHigh: true  },
  pmi:        { label: 'China PMI',        unit: '',      min: 45,  max: 55,  mean: 50,   bullHigh: true  },
  infra:      { label: 'Infra Spending',   unit: '',      min: 80,  max: 120, mean: 100,  bullHigh: true  },
  mineDisrupt:{ label: 'Mine Disruption',  unit: '',      min: 0,   max: 20,  mean: 3,    bullHigh: true  },
  ev:         { label: 'EV Adoption',      unit: '',      min: 0,   max: 100, mean: 45,   bullHigh: true  },
  blackSea:   { label: 'Black Sea Risk',   unit: '',      min: 0,   max: 10,  mean: 1.5,  bullHigh: true  },
  harvest:    { label: 'Harvest Yield',    unit: '',      min: 70,  max: 110, mean: 95,   bullHigh: true  },
  foodAlert:  { label: 'Food Alert',       unit: '',      min: 0,   max: 5,   mean: 1,    bullHigh: true  },
  usd:        { label: 'USD Index',        unit: '',      min: 90,  max: 115, mean: 100,  bullHigh: false },
  risk:       { label: 'Risk Sentiment',   unit: '',      min:-100, max: 100, mean: 0,    bullHigh: true  },
  freight:    { label: 'Freight Index',    unit: '',      min: 80,  max: 160, mean: 100,  bullHigh: false },
}

const BULL_COLOR    = '#2E9D5A'
const BEAR_COLOR    = '#BE3A2B'
const NEUTRAL_COLOR = '#586A5B'

function getSignal(key, value) {
  const meta = VAR_META[key]
  if (!meta || value == null) return 'neutral'
  const deviation = value - meta.mean
  const range      = meta.max - meta.min
  const threshold  = range * 0.12   // ±12% of range counts as meaningful

  if (meta.bullHigh) {
    if (deviation > threshold)  return 'bullish'
    if (deviation < -threshold) return 'bearish'
  } else {
    if (deviation < -threshold) return 'bullish'
    if (deviation > threshold)  return 'bearish'
  }
  return 'neutral'
}

function getBarColor(key, value) {
  const signal = getSignal(key, value)
  if (signal === 'bullish') return BULL_COLOR
  if (signal === 'bearish') return BEAR_COLOR
  return NEUTRAL_COLOR
}

function SignalBadge({ signal }) {
  const styles = {
    bullish: { bg: '#2E9D5A22', color: '#2E9D5A', label: 'Bullish' },
    bearish: { bg: '#BE3A2B22', color: '#BE3A2B', label: 'Bearish' },
    neutral: { bg: '#586A5B22', color: '#586A5B', label: 'Neutral' },
  }
  const s = styles[signal] || styles.neutral
  return (
    <span
      className="text-micro px-1.5 py-0.5 rounded font-semibold"
      style={{ backgroundColor: s.bg, color: s.color }}
    >
      {s.label}
    </span>
  )
}

function VarRow({ varKey, value }) {
  const meta = VAR_META[varKey]
  if (!meta) return null

  const pct  = value != null
    ? Math.min(100, Math.max(0, (value - meta.min) / (meta.max - meta.min) * 100))
    : 0
  const barColor = getBarColor(varKey, value)
  const signal   = getSignal(varKey, value)
  const display  = value != null
    ? `${value % 1 === 0 ? value.toFixed(0) : value.toFixed(1)}${meta.unit ? ' ' + meta.unit : ''}`
    : '—'

  return (
    <div className="flex items-center gap-2 py-0.5">
      <span className="text-micro text-text-secondary w-32 shrink-0 truncate">{meta.label}</span>
      <div className="flex-1 h-1 rounded-full bg-bg-tertiary overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
      <span className="text-micro font-mono text-text-primary w-16 text-right shrink-0">{display}</span>
      <SignalBadge signal={signal} />
    </div>
  )
}

function CommoditySentimentChip({ commodityKey, variables }) {
  const { vars } = COMMODITY_INTEL[commodityKey]
  let bull = 0, bear = 0
  for (const v of vars) {
    const sig = getSignal(v, variables[v])
    if (sig === 'bullish') bull++
    else if (sig === 'bearish') bear++
  }
  const total = vars.length
  if (bull > bear) {
    return (
      <span className="text-micro px-1.5 py-0.5 rounded font-semibold ml-2" style={{ backgroundColor: '#2E9D5A22', color: '#2E9D5A' }}>
        {bull}/{total} Bull
      </span>
    )
  }
  if (bear > bull) {
    return (
      <span className="text-micro px-1.5 py-0.5 rounded font-semibold ml-2" style={{ backgroundColor: '#BE3A2B22', color: '#BE3A2B' }}>
        {bear}/{total} Bear
      </span>
    )
  }
  return (
    <span className="text-micro px-1.5 py-0.5 rounded font-semibold ml-2" style={{ backgroundColor: '#586A5B22', color: '#586A5B' }}>
      Mixed
    </span>
  )
}

export default function IntelDashboard() {
  const { state } = useStore()
  const variables = state?.variables || {}
  const positions = state?.positions || []

  // Find the commodity the player has the most positions in
  const posByComm = {}
  for (const p of positions) {
    posByComm[p.commodityId] = (posByComm[p.commodityId] || 0) + 1
  }
  const topComm = Object.entries(posByComm).sort((a, b) => b[1] - a[1])[0]?.[0] || null

  // Default: expand the top commodity, collapse the rest
  const [expanded, setExpanded] = useState(() => {
    const init = {}
    for (const key of Object.keys(COMMODITY_INTEL)) {
      init[key] = key === topComm
    }
    return init
  })

  function toggle(key) {
    setExpanded(prev => ({ ...prev, [key]: !prev[key] }))
  }

  return (
    <div className="card p-3 space-y-1">
      {/* Header */}
      <div className="mb-2">
        <p className="text-micro uppercase tracking-widest text-text-secondary font-semibold">Market Intelligence</p>
        <p className="text-micro text-text-secondary">Variables driving prices today</p>
      </div>

      {/* Commodity sections */}
      {Object.entries(COMMODITY_INTEL).map(([key, info]) => {
        const isOpen = !!expanded[key]
        return (
          <div key={key} className="border border-border rounded overflow-hidden">
            {/* Section header */}
            <button
              onClick={() => toggle(key)}
              className="w-full flex items-center justify-between px-3 py-2 hover:bg-bg-tertiary transition-colors"
            >
              <div className="flex items-center gap-2">
                <span className="text-sm">{info.icon}</span>
                <span
                  className="text-micro font-semibold"
                  style={{ color: info.colour }}
                >
                  {info.label}
                </span>
                <CommoditySentimentChip commodityKey={key} variables={variables} />
              </div>
              <span className="text-text-secondary text-micro">{isOpen ? '▲' : '▼'}</span>
            </button>

            {/* Variable rows */}
            {isOpen && (
              <div className="px-3 pb-2 pt-1 space-y-0.5 border-t border-border bg-bg-tertiary bg-opacity-30">
                {info.vars.map(varKey => (
                  <VarRow key={varKey} varKey={varKey} value={variables[varKey]} />
                ))}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
