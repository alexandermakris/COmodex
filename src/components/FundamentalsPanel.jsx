import React from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES, COMMODITY_LIST } from '../engine/commodities.js'

// Clamp helper
function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value))
}

// Compute simulated fundamentals for a commodity at a given dayIndex
function computeFundamentals(cid, dayIndex) {
  const c0 = cid.charCodeAt(0)
  const c1 = cid.charCodeAt(1) || 65
  const c2 = cid.charCodeAt(2) || 65

  const inventoryLevel  = clamp(Math.sin(dayIndex / 30 + c0) * 30 + 50, 10, 90)
  const productionIndex = clamp(Math.cos(dayIndex / 45 + c1) * 20 + 60, 20, 100)
  const demandScore     = clamp(Math.sin(dayIndex / 20 + c2) * 25 + 55, 10, 100)
  const supplyDemandBalance = demandScore - productionIndex

  return { inventoryLevel, productionIndex, demandScore, supplyDemandBalance }
}

function BalanceChip({ balance }) {
  if (balance > 10) {
    return (
      <span
        className="chip text-micro font-bold px-2 py-0.5 rounded-full"
        style={{
          backgroundColor: 'rgba(68,255,68,0.15)',
          color: '#4ade80',
          border: '1px solid rgba(68,255,68,0.35)',
        }}
      >
        Tight
      </span>
    )
  }
  if (balance < -10) {
    return (
      <span
        className="chip text-micro font-bold px-2 py-0.5 rounded-full"
        style={{
          backgroundColor: 'rgba(255,100,100,0.15)',
          color: '#f87171',
          border: '1px solid rgba(255,100,100,0.35)',
        }}
      >
        Loose
      </span>
    )
  }
  return (
    <span
      className="chip text-micro font-bold px-2 py-0.5 rounded-full"
      style={{
        backgroundColor: 'rgba(160,174,192,0.15)',
        color: '#A0AEC0',
        border: '1px solid rgba(160,174,192,0.30)',
      }}
    >
      Balanced
    </span>
  )
}

function FundBar({ label, value, colour }) {
  const pct = Math.round(value)
  return (
    <div>
      <div className="flex justify-between items-center text-micro text-text-secondary mb-1">
        <span>{label}</span>
        <span className="mono font-semibold" style={{ color: colour }}>{pct}</span>
      </div>
      <div className="h-1.5 rounded-full bg-bg-secondary overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${pct}%`, backgroundColor: colour, opacity: 0.8 }}
        />
      </div>
    </div>
  )
}

export default function FundamentalsPanel() {
  const { state } = useStore()
  const [selected, setSelected] = React.useState(COMMODITY_LIST[0].id)

  const prices   = state.prices   ?? {}
  const dayIndex = state.dayIndex ?? 0

  const commodity = COMMODITIES[selected]
  const { inventoryLevel, productionIndex, demandScore, supplyDemandBalance } = computeFundamentals(selected, dayIndex)

  const currentPrice = prices[selected]

  return (
    <div className="card p-4 space-y-4">
      {/* Header */}
      <div>
        <p className="text-micro uppercase tracking-widest text-text-secondary font-semibold">Fundamentals</p>
        <p className="text-data font-semibold mt-0.5">Supply / Demand Analysis</p>
      </div>

      {/* Commodity selector — horizontal scroll row of chips */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
        {COMMODITY_LIST.map((c) => {
          const isActive = c.id === selected
          return (
            <button
              key={c.id}
              onClick={() => setSelected(c.id)}
              className="shrink-0 btn text-micro px-2.5 py-1 rounded-full mono font-semibold transition-colors"
              style={
                isActive
                  ? {
                      backgroundColor: c.colour + '28',
                      color: c.colour,
                      border: `1px solid ${c.colour}60`,
                    }
                  : {
                      backgroundColor: 'transparent',
                      color: '#A0AEC0',
                      border: '1px solid rgba(160,174,192,0.20)',
                    }
              }
            >
              {c.symbol}
            </button>
          )
        })}
      </div>

      {/* Selected commodity label + price */}
      <div className="flex items-center justify-between border-b border-border pb-3">
        <div>
          <span className="text-sm font-semibold" style={{ color: commodity.colour }}>
            {commodity.name}
          </span>
          {currentPrice != null && (
            <span className="text-micro text-text-secondary ml-2 mono">
              ${currentPrice.toFixed(2)}
            </span>
          )}
        </div>
        <span className="text-micro text-text-secondary">Day {dayIndex}</span>
      </div>

      {/* Fundamental bars */}
      <div className="space-y-3">
        <FundBar
          label="Inventory Index"
          value={inventoryLevel}
          colour={
            inventoryLevel > 65 ? '#F6AD55'   // high inventory = bearish amber
            : inventoryLevel < 35 ? '#4ade80' // low inventory = bullish green
            : '#A0AEC0'
          }
        />
        <FundBar
          label="Production Index"
          value={productionIndex}
          colour={
            productionIndex > 75 ? '#f87171'  // high production = bearish red
            : productionIndex < 40 ? '#4ade80'
            : '#A0AEC0'
          }
        />
        <FundBar
          label="Demand Score"
          value={demandScore}
          colour={
            demandScore > 70 ? '#4ade80'      // high demand = bullish green
            : demandScore < 40 ? '#f87171'
            : '#A0AEC0'
          }
        />
      </div>

      {/* Supply / Demand balance */}
      <div className="flex items-center justify-between rounded-lg bg-bg-secondary border border-border px-3 py-2">
        <div>
          <p className="text-micro text-text-secondary">Supply / Demand Balance</p>
          <p className="text-micro mono font-semibold mt-0.5" style={{
            color: supplyDemandBalance > 10 ? '#4ade80'
              : supplyDemandBalance < -10 ? '#f87171'
              : '#A0AEC0'
          }}>
            {supplyDemandBalance >= 0 ? '+' : ''}{supplyDemandBalance.toFixed(1)}
          </p>
        </div>
        <BalanceChip balance={supplyDemandBalance} />
      </div>

      {/* Interpretation hint */}
      <p className="text-[10px] text-text-secondary leading-relaxed">
        {supplyDemandBalance > 10
          ? 'Demand exceeds supply — near-term price support expected. Favour longs.'
          : supplyDemandBalance < -10
          ? 'Supply exceeds demand — downward pressure likely. Favour shorts or avoid.'
          : 'Market roughly balanced — watch for catalyst-driven breakouts.'}
      </p>

      {/* Footer */}
      <p className="text-[10px] text-text-secondary border-t border-border pt-2 leading-relaxed">
        Simulated fundamentals updated as of day {dayIndex}. Values derived from macro model — for directional guidance only.
      </p>
    </div>
  )
}
