import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITY_LIST, COMMODITIES } from '../engine/commodities.js'
import { fmtPct } from '../utils/format.js'

// Dossier data keyed to commodity IDs used in the game engine.
// CRUDE maps to OIL content; others match their engine ID directly.
const DOSSIERS = {
  CRUDE: {
    drivers: [
      'OPEC production decisions',
      'US inventory data (weekly EIA)',
      'Global demand growth',
      'USD strength',
    ],
    seasonal:
      'Tends to rally in Q4 on winter demand. Summer driving season supports May–Aug. Weakest in Feb–Mar.',
    crisis:
      'Spikes hard on geopolitical risk (Middle East, Russia). Collapses in recessions as demand evaporates.',
    correlations:
      'Strong positive with NATGAS and COPPER. Negative in USD rallies.',
    edge:
      'Trade the EIA report day. OPEC meeting weeks are high-vol but telegraphed.',
  },
  NATGAS: {
    drivers: [
      'Winter heating demand',
      'Power generation demand',
      'LNG export capacity',
      'Storage levels',
    ],
    seasonal:
      'Most volatile commodity. Peaks Nov–Feb. Summer trough Jun–Aug. Spring/autumn transitions are fast.',
    crisis:
      'Explodes on cold snaps. 2022-style supply crunches can 5× price in months.',
    correlations: 'Moderate positive with CRUDE. Negative in warm winters.',
    edge:
      'Weather forecasts move it more than fundamentals. Front-month vol is extreme.',
  },
  GOLD: {
    drivers: [
      'Real interest rates',
      'USD index',
      'Central bank buying',
      'Risk-off flows',
    ],
    seasonal:
      'Typically strong Jan and Sep. Weak Jun–Aug. Chinese New Year demand in Jan–Feb.',
    crisis:
      'Classic safe haven — rallies when equities fall hard. But can sell off in liquidity crises.',
    correlations:
      'Strong positive with SILVER. Negative with real yields and USD.',
    edge: 'Fed meeting weeks are high-conviction setups. Watch real yield direction.',
  },
  COPPER: {
    drivers: [
      'Chinese industrial demand',
      'Global manufacturing PMI',
      'Mine supply disruptions',
      'Green energy transition',
    ],
    seasonal:
      'Strong Q1 on Chinese restocking. Weak in summer. Picks up Q4.',
    crisis:
      'Collapses in recessions ("Dr. Copper" as economic indicator). Rallies on stimulus.',
    correlations:
      'Strong positive with SILVER. Moderate with CRUDE. Follows China PMI closely.',
    edge:
      'Chinese Lunar New Year restocking is the most reliable seasonal trade.',
  },
  WHEAT: {
    drivers: [
      'US/EU/Ukraine crop conditions',
      'USDA crop reports',
      'Weather in key growing regions',
      'Black Sea geopolitics',
    ],
    seasonal:
      'Peaks in May–Jun on northern hemisphere harvest uncertainty. Weakest post-harvest Aug–Oct.',
    crisis:
      '2022 Russia-Ukraine war caused +80% spike. Drought years see sustained uptrends.',
    correlations:
      'Strong positive with CORN. Moderate positive with NATGAS (fertilizer costs).',
    edge:
      'USDA crop report days are high-vol. Ukraine-Russia news is the wild card.',
  },
  CORN: {
    drivers: [
      'US planting/harvest progress',
      'Ethanol demand',
      'Feed demand',
      'Weather in Corn Belt',
    ],
    seasonal:
      'Peaks Jun on planting worry. Drops post-harvest Sep–Nov. Jan seasonally weak.',
    crisis:
      'Drought years cause sustained multi-month rallies. Less crisis-sensitive than wheat.',
    correlations:
      'Strongest positive with WHEAT. Ethanol demand links to CRUDE.',
    edge:
      'Corn Belt weather in May–Jul is the single biggest driver. Watch NOAA forecasts.',
  },
  SILVER: {
    drivers: [
      'Gold price direction',
      'Industrial demand (solar, electronics)',
      'Speculative positioning',
      'Mine supply',
    ],
    seasonal:
      'Broadly tracks gold. Can outperform gold in strong bull moves (higher beta).',
    crisis:
      'Sells off harder than gold in liquidity crises. Can rally violently on short squeezes.',
    correlations: 'Strongest positive with GOLD. Moderate with COPPER.',
    edge:
      'Gold/silver ratio mean reversion is the classic trade. When ratio > 85, silver is cheap.',
  },
  COFFEE: {
    drivers: [
      'Brazil crop (60% of world arabica supply)',
      'Colombian/Vietnamese output',
      'Currency moves',
      'Roaster inventory',
    ],
    seasonal:
      'Brazil frost risk peaks May–Aug (southern hemisphere winter). Brazilian harvest Oct–Jan.',
    crisis:
      'Frost or drought in Brazil causes violent spike. Supply is inelastic short-term.',
    correlations:
      'Relatively isolated from other commodities. Weakly positive with soft commodities.',
    edge:
      'Brazil weather in winter is a must-watch. ICE certified stocks data moves it weekly.',
  },
}

function Section({ label, children }) {
  return (
    <div className="bg-bg-secondary border border-border rounded p-3">
      <div className="text-micro text-text-secondary uppercase tracking-wider mb-1.5 font-semibold">
        {label}
      </div>
      {children}
    </div>
  )
}

function DossierView({ commodityId }) {
  const c = COMMODITIES[commodityId]
  const d = DOSSIERS[commodityId]
  if (!c || !d) return null

  return (
    <div className="mt-4 space-y-2">
      {/* Dossier header */}
      <div className="flex items-center gap-3 mb-3">
        <span
          className="mono text-data font-bold"
          style={{ color: c.colour }}
        >
          {c.symbol}
        </span>
        <span className="text-h">{c.name}</span>
        <span className="text-micro text-text-secondary border border-border rounded px-1.5 py-0.5">
          Research File
        </span>
      </div>

      {/* Key Drivers */}
      <Section label="Key Drivers">
        <ul className="space-y-0.5">
          {d.drivers.map((driver, i) => (
            <li key={i} className="flex items-start gap-1.5 text-micro text-text-primary">
              <span className="text-text-secondary mt-px">•</span>
              <span>{driver}</span>
            </li>
          ))}
        </ul>
      </Section>

      {/* Seasonal Pattern */}
      <Section label="Seasonal Pattern">
        <p className="text-micro text-text-primary leading-relaxed">{d.seasonal}</p>
      </Section>

      {/* Crisis Behaviour */}
      <Section label="Crisis Behaviour">
        <p className="text-micro text-text-primary leading-relaxed">{d.crisis}</p>
      </Section>

      {/* Correlations */}
      <Section label="Correlations">
        <p className="text-micro text-text-primary leading-relaxed">{d.correlations}</p>
      </Section>

      {/* Edge Notes */}
      <Section label="Edge Notes">
        <p className="text-micro text-text-primary leading-relaxed">{d.edge}</p>
      </Section>
    </div>
  )
}

export default function CommodityDossier() {
  const { state } = useStore()
  const [selected, setSelected] = useState(null)

  // Count trades per commodity from closed trades
  const tradeCounts = (state.closedTrades ?? []).reduce((acc, t) => {
    acc[t.commodityId] = (acc[t.commodityId] || 0) + 1
    return acc
  }, {})

  const unlocked = COMMODITY_LIST.filter(c => (tradeCounts[c.id] ?? 0) >= 10)
  const hasAny = unlocked.length > 0

  return (
    <div className="card p-4">
      {/* Title */}
      <div className="text-h mb-3">Research Dossiers</div>

      {/* Commodity chips */}
      <div className="flex flex-wrap gap-2">
        {COMMODITY_LIST.map(c => {
          const count = tradeCounts[c.id] ?? 0
          const isUnlocked = count >= 10
          const isSelected = selected === c.id

          if (!DOSSIERS[c.id]) return null // skip commodities with no dossier data

          if (isUnlocked) {
            return (
              <button
                key={c.id}
                onClick={() => setSelected(isSelected ? null : c.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded border text-micro font-semibold transition-all ${
                  isSelected
                    ? 'border-current opacity-100 bg-bg-secondary'
                    : 'border-border opacity-70 hover:opacity-100'
                }`}
                style={{ color: c.colour, borderColor: isSelected ? c.colour : undefined }}
              >
                <span>{c.symbol}</span>
              </button>
            )
          }

          return (
            <div
              key={c.id}
              className="flex items-center gap-1 px-2.5 py-1 rounded border border-border text-micro text-text-secondary opacity-50 cursor-not-allowed"
              title={`Trade ${c.name} ${10 - count} more time${10 - count === 1 ? '' : 's'} to unlock`}
            >
              <span className="mono">{c.symbol}</span>
              <span>🔒 {count}/10</span>
            </div>
          )
        })}
      </div>

      {/* No unlocks yet */}
      {!hasAny && (
        <div className="mt-4 text-micro text-text-secondary italic text-center py-4 border border-border rounded bg-bg-secondary">
          Trade a commodity 10 times to unlock its research dossier.
        </div>
      )}

      {/* Selected dossier */}
      {selected && <DossierView commodityId={selected} />}
    </div>
  )
}
