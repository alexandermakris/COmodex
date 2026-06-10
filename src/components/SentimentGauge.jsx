import { useStore } from '../state/store.jsx'
import { VARIABLES } from '../engine/variables.js'

const ZONES = [
  { max: 25,  label: 'Extreme Fear',  color: '#FC8181', textClass: 'text-loss',           interpretation: 'Panic selling dominates — contrarian opportunities may be forming.' },
  { max: 45,  label: 'Fear',          color: '#F6AD55', textClass: 'text-amber-400',       interpretation: 'Bearish bias prevails — risk-off positioning is rewarded.' },
  { max: 55,  label: 'Neutral',       color: '#A0AEC0', textClass: 'text-text-secondary',  interpretation: 'Markets lack conviction — wait for a clearer directional signal.' },
  { max: 75,  label: 'Greed',         color: '#68D391', textClass: 'text-profit',           interpretation: 'Bullish momentum intact — trend-following strategies are working.' },
  { max: 100, label: 'Extreme Greed', color: '#C8A84B', textClass: 'text-gold',            interpretation: 'Euphoria risk elevated — tighten stops and watch for reversals.' },
]

function getZone(score) {
  for (const z of ZONES) {
    if (score <= z.max) return z
  }
  return ZONES[ZONES.length - 1]
}

function computeCompositeFromVariables(variables) {
  const keys = Object.keys(VARIABLES)
  if (!keys.length) return 50

  let total = 0
  let count = 0
  for (const k of keys) {
    const spec = VARIABLES[k]
    const val = variables[k]
    if (val == null || isNaN(val)) continue
    const range = spec.max - spec.min
    if (range === 0) continue
    const normalized = (val - spec.min) / range  // 0..1
    total += normalized
    count++
  }
  if (count === 0) return 50
  return (total / count) * 100  // 0..100
}

function tradeAdjustment(closedTrades) {
  if (!closedTrades || closedTrades.length === 0) return 0
  const recent = closedTrades.slice(-5)
  const profits = recent.filter(t => (t.pnl ?? 0) > 0).length
  const losses  = recent.filter(t => (t.pnl ?? 0) < 0).length
  if (profits > losses && profits >= 3) return 10
  if (losses > profits && losses >= 3) return -10
  return 0
}

export default function SentimentGauge() {
  const { state } = useStore()

  const variables    = state?.variables    ?? {}
  const closedTrades = state?.closedTrades ?? []

  let score = computeCompositeFromVariables(variables)
  score += tradeAdjustment(closedTrades)
  score = Math.max(0, Math.min(100, score))

  const zone         = getZone(score)
  const needleLeft   = `${score}%`

  return (
    <div className="card p-4 space-y-4">
      {/* Title */}
      <div>
        <p className="text-micro uppercase tracking-widest text-text-secondary font-semibold">Market Sentiment</p>
        <p className={`text-h font-bold mt-0.5 ${zone.textClass}`}>{zone.label}</p>
      </div>

      {/* Gauge bar */}
      <div className="space-y-1">
        {/* Gradient bar */}
        <div className="relative h-3 rounded-full overflow-visible"
             style={{ background: 'linear-gradient(to right, #FC8181, #F6AD55, #A0AEC0, #68D391, #C8A84B)' }}>
          {/* Needle */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full border-2 border-bg-primary shadow-md transition-all duration-700"
            style={{ left: needleLeft, backgroundColor: zone.color }}
          />
        </div>

        {/* Zone labels */}
        <div className="flex justify-between text-[9px] text-text-secondary uppercase tracking-widest select-none">
          <span>Extreme Fear</span>
          <span>Fear</span>
          <span>Neutral</span>
          <span>Greed</span>
          <span>Extreme Greed</span>
        </div>
      </div>

      {/* Score chip */}
      <div className="flex items-center gap-2">
        <span
          className="chip text-xs font-bold mono px-2 py-0.5 rounded"
          style={{ backgroundColor: zone.color + '22', color: zone.color, border: `1px solid ${zone.color}44` }}
        >
          {score.toFixed(0)} / 100
        </span>
        <span className="text-micro text-text-secondary">{zone.interpretation}</span>
      </div>

      {/* Footer hint */}
      <p className="text-[10px] text-text-secondary border-t border-border pt-2 leading-relaxed">
        Sentiment shifts when macro variables change or your recent P&amp;L momentum reverses.
      </p>
    </div>
  )
}
