import { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { gold, surface, text as ink, status, type as type_, cls } from '../styles/tokens.js'

const COMMODITY_INTEL = {
  CRUDE:  { label: 'Crude Oil',    colour: '#FC8181', vars: ['opec','eia','refinery','geo'] },
  NATGAS: { label: 'Natural Gas',  colour: '#63B3ED', vars: ['storage','hdd','lng','indDemand'] },
  GOLD:   { label: 'Gold',         colour: '#C8A84B', vars: ['realRate','cbBuying','inflation','usd'] },
  COPPER: { label: 'Copper',       colour: '#F6AD55', vars: ['pmi','infra','mineDisrupt','ev'] },
  WHEAT:  { label: 'Wheat',        colour: '#9AE6B4', vars: ['blackSea','harvest','foodAlert'] },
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

const SIGNAL_STYLES = {
  bullish: { color: status.profitHi, label: 'Bullish' },
  bearish: { color: status.loss,     label: 'Bearish' },
  neutral: { color: ink.muted,       label: 'Neutral' },
}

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

function SignalBadge({ signal }) {
  const s = SIGNAL_STYLES[signal] || SIGNAL_STYLES.neutral
  return (
    <span
      className="text-micro px-1.5 py-0.5 rounded font-semibold shrink-0"
      style={{ backgroundColor: `${s.color}22`, color: s.color }}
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
  const signal   = getSignal(varKey, value)
  const barColor = (SIGNAL_STYLES[signal] || SIGNAL_STYLES.neutral).color
  const display  = value != null
    ? `${value % 1 === 0 ? value.toFixed(0) : value.toFixed(1)}${meta.unit ? ' ' + meta.unit : ''}`
    : '—'

  return (
    <div className="flex items-center gap-2 py-1">
      <span
        className="text-micro w-28 sm:w-32 shrink-0 truncate"
        style={{ color: ink.muted }}
      >
        {meta.label}
      </span>
      <div
        className="flex-1 h-1 rounded-full overflow-hidden"
        style={{ backgroundColor: surface.borderHi }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
      </div>
      <span
        className="text-micro w-16 text-right shrink-0"
        style={{ fontFamily: type_.mono, color: ink.hi }}
      >
        {display}
      </span>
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
  const chip = bull > bear
    ? { color: status.profitHi, label: `${bull}/${total} Bull` }
    : bear > bull
      ? { color: status.loss, label: `${bear}/${total} Bear` }
      : { color: ink.muted, label: 'Mixed' }
  return (
    <span
      className="text-micro px-1.5 py-0.5 rounded font-semibold ml-2"
      style={{ backgroundColor: `${chip.color}22`, color: chip.color, fontFamily: type_.mono }}
    >
      {chip.label}
    </span>
  )
}

export default function IntelDashboard({ fullPage = false }) {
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

  const panel = (
    <div className={`${cls.card} p-3 sm:p-4 space-y-1.5`}>
      {/* Header */}
      <div className="mb-2">
        {fullPage ? (
          <>
            <h1
              className="text-xl tracking-tight"
              style={{ fontFamily: type_.serif, color: ink.hi }}
            >
              Market Intelligence
            </h1>
            <p className="text-micro mt-0.5" style={{ color: ink.muted }}>
              The numbers under the prices. Green helps the bulls, red doesn't.
            </p>
          </>
        ) : (
          <>
            <p className={cls.ceremonialLabel}>Market Intelligence</p>
            <p className="text-micro mt-0.5" style={{ color: ink.muted }}>
              The numbers under the prices.
            </p>
          </>
        )}
      </div>

      {/* Commodity sections */}
      {Object.entries(COMMODITY_INTEL).map(([key, info]) => {
        const isOpen = !!expanded[key]
        return (
          <div
            key={key}
            className="rounded-xl overflow-hidden"
            style={{
              border: `1px solid ${isOpen ? gold.edge : surface.borderHi}`,
              backgroundColor: isOpen ? surface.raisedHi : 'transparent',
            }}
          >
            {/* Section header */}
            <button
              onClick={() => toggle(key)}
              className="w-full min-h-[44px] flex items-center justify-between px-3 py-2.5 transition-colors hover:bg-white/[0.03]"
            >
              <div className="flex items-center">
                <span
                  className="text-sm font-semibold"
                  style={{ color: info.colour }}
                >
                  {info.label}
                </span>
                <CommoditySentimentChip commodityKey={key} variables={variables} />
              </div>
              <span className="text-micro" style={{ color: isOpen ? gold.base : ink.faint }}>
                {isOpen ? '▲' : '▼'}
              </span>
            </button>

            {/* Variable rows */}
            {isOpen && (
              <div
                className="px-3 pb-2.5 pt-1.5 space-y-0.5"
                style={{ borderTop: `1px solid ${surface.border}` }}
              >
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

  if (!fullPage) return panel

  return (
    <div className={`${cls.page} p-4 md:p-8`}>
      <div className="max-w-3xl mx-auto">{panel}</div>
    </div>
  )
}
