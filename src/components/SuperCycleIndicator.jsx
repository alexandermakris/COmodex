import { useStore } from '../state/store.jsx'

const COMMODITIES = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']

const COMMODITY_NAMES = {
  CRUDE:  'Crude Oil',
  NATGAS: 'Natural Gas',
  GOLD:   'Gold',
  COPPER: 'Copper',
  WHEAT:  'Wheat',
}

const COMMODITY_COLORS = {
  CRUDE:  '#FC8181',
  NATGAS: '#63B3ED',
  GOLD:   '#EEB765',
  COPPER: '#F6AD55',
  WHEAT:  '#9AE6B4',
}

const PHASE_COLORS = {
  'Early Bull': '#68D391',
  'Late Bull':  '#F6E05E',
  'Early Bear': '#FC8181',
  'Late Bear':  '#ED8936',
}

const PHASE_ICONS = {
  'Early Bull': '▲▲',
  'Late Bull':  '▲',
  'Early Bear': '▼▼',
  'Late Bear':  '▼',
}

function avg(arr) {
  if (!arr.length) return 0
  return arr.reduce((s, v) => s + v, 0) / arr.length
}

function computePhase(entries) {
  if (!entries || entries.length < 2) return null

  const window = entries.slice(-180)
  const prices = window.map(e => e.price)

  const shortPrices = prices.slice(-30)
  const longPrices  = prices.slice(-90)

  const shortMA = avg(shortPrices)
  const longMA  = avg(longPrices)

  const refPrice = prices.length >= 31 ? prices[prices.length - 31] : prices[0]
  const lastPrice = prices[prices.length - 1]
  const momentum = refPrice !== 0 ? (lastPrice - refPrice) / refPrice : 0

  if (shortMA > longMA && momentum > 0.02)   return 'Early Bull'
  if (shortMA > longMA && momentum <= 0.02)  return 'Late Bull'
  if (shortMA < longMA && momentum < -0.02)  return 'Early Bear'
  return 'Late Bear'
}

function PhaseBadge({ phase }) {
  const color = PHASE_COLORS[phase] || '#A6A5A9'
  const icon  = PHASE_ICONS[phase]  || ''
  return (
    <span
      className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-xs font-semibold"
      style={{ color, backgroundColor: color + '33' }}
    >
      {phase}
      <span className="text-[10px]">{icon}</span>
    </span>
  )
}

export default function SuperCycleIndicator() {
  const { state } = useStore()

  const priceHistory = state?.history?.priceHistory || {}

  const rows = COMMODITIES.map(id => {
    const entries = priceHistory[id] || []
    const phase   = computePhase(entries)
    return { id, phase }
  })

  return (
    <div className="card p-3 flex flex-col gap-2">
      {/* Header */}
      <div>
        <div className="text-sm font-semibold text-text-primary">Super-Cycle Indicator</div>
        <div className="text-xs text-text-secondary">long-duration trend signal</div>
      </div>

      {/* Commodity rows */}
      <div className="flex flex-col gap-1.5">
        {rows.map(({ id, phase }) => (
          <div key={id} className="flex items-center gap-2">
            {/* Dot */}
            <span
              className="w-2 h-2 rounded-full flex-shrink-0"
              style={{ backgroundColor: COMMODITY_COLORS[id] }}
            />
            {/* Name */}
            <span className="text-xs text-text-primary flex-1 truncate">
              {COMMODITY_NAMES[id]}
            </span>
            {/* Phase badge */}
            {phase ? (
              <PhaseBadge phase={phase} />
            ) : (
              <span className="text-xs text-text-secondary italic">No data</span>
            )}
          </div>
        ))}
      </div>

      {/* Footer note */}
      <div className="text-[10px] text-text-secondary mt-1 border-t border-border pt-1.5">
        Updates monthly. Use for long-horizon positioning.
      </div>
    </div>
  )
}
