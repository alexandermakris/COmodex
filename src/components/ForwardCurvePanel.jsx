import { useStore } from '../state/store.jsx'

const COMMODITIES = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']

const COMMODITY_META = {
  CRUDE:  { label: 'Crude Oil', color: '#BE3A2B' },
  NATGAS: { label: 'Nat Gas',   color: '#63B3ED' },
  GOLD:   { label: 'Gold',      color: '#A07D18' },
  COPPER: { label: 'Copper',    color: '#F6AD55' },
  WHEAT:  { label: 'Wheat',     color: '#9AE6B4' },
}

function computeCarry(cm, v) {
  if (!v) return 0
  switch (cm) {
    case 'CRUDE':
      return (
        (v.opec > 90 ? -0.02 : v.opec < 75 ? 0.03 : 0) +
        (v.eia < -2  ?  0.01 : v.eia  > 2  ? -0.01 : 0)
      )
    case 'NATGAS':
      return (
        (v.storage < -10 ? 0.04 : v.storage > 10 ? -0.03 : 0) +
        (v.hdd > 30 ? 0.02 : 0)
      )
    case 'GOLD':
      return v.realRate < 0 ? 0.015 : v.realRate > 2 ? -0.01 : 0
    case 'COPPER':
      return v.pmi > 52 ? -0.01 : v.pmi < 47 ? 0.02 : 0
    case 'WHEAT':
      return v.harvest < 80 ? 0.03 : v.harvest > 100 ? -0.02 : 0
    default:
      return 0
  }
}

function buildCurve(spot, carry) {
  return {
    spot,
    near1M: spot * (1 + carry * 0.33),
    near3M: spot * (1 + carry),
    far6M:  spot * (1 + carry * 1.5),
  }
}

// Mini SVG sparkline: 4 points relative to price range
function MiniSparkline({ prices, color }) {
  const W = 60
  const H = 24
  const PAD = 3

  const vals = [prices.spot, prices.near1M, prices.near3M, prices.far6M]
  const minV  = Math.min(...vals)
  const maxV  = Math.max(...vals)
  const range = maxV - minV || 1

  const xStep = (W - PAD * 2) / 3
  const points = vals.map((v, i) => {
    const x = PAD + i * xStep
    const y = PAD + ((maxV - v) / range) * (H - PAD * 2)
    return { x, y }
  })

  const polyline = points.map(p => `${p.x},${p.y}`).join(' ')

  return (
    <svg width={W} height={H} className="overflow-visible flex-shrink-0">
      <polyline
        points={polyline}
        fill="none"
        stroke={color}
        strokeWidth="1.5"
        strokeOpacity="0.5"
        strokeLinejoin="round"
      />
      {points.map((p, i) => (
        <circle key={i} cx={p.x} cy={p.y} r="2.5" fill={color} fillOpacity="0.85" />
      ))}
    </svg>
  )
}

function StructureBadge({ structure, carry }) {
  const isContango = structure === 'contango'
  const color = isContango ? '#F6E05E' : '#2E9D5A'
  const carryPct  = (carry * 100).toFixed(1)
  const carrySign = carry >= 0 ? '+' : ''

  return (
    <div className="flex flex-col items-end gap-0.5">
      <span
        className="text-[10px] font-bold px-2 py-0.5 rounded-full tracking-wider"
        style={{ backgroundColor: color + '22', color }}
      >
        {isContango ? 'CONTANGO' : 'BACKWARDATION'}
      </span>
      <span className="text-[10px] font-semibold" style={{ color }}>
        {carrySign}{carryPct}% / 3m
      </span>
    </div>
  )
}

function CurveRow({ cm, spot, carry }) {
  const meta    = COMMODITY_META[cm]
  const curve   = buildCurve(spot, carry)
  const struct  = curve.near3M > spot ? 'contango' : 'backwardation'

  return (
    <div className="flex items-center gap-3 py-2 border-b border-border last:border-b-0">
      {/* Name */}
      <span
        className="text-xs font-semibold w-16 flex-shrink-0"
        style={{ color: meta.color }}
      >
        {meta.label}
      </span>

      {/* Sparkline */}
      <div className="flex-shrink-0">
        <MiniSparkline prices={curve} color={meta.color} />
      </div>

      {/* Badge */}
      <div className="ml-auto flex-shrink-0">
        <StructureBadge structure={struct} carry={carry} />
      </div>
    </div>
  )
}

export default function ForwardCurvePanel() {
  const { state } = useStore()

  const prices    = state.prices    || {}
  const variables = state.variables || {}

  return (
    <div className="rounded-xl bg-bg-secondary border border-border p-4 flex flex-col gap-2">
      {/* Header */}
      <span className="text-text-primary font-semibold text-sm mb-1">Forward Curves</span>

      {/* Rows */}
      <div className="flex flex-col">
        {COMMODITIES.map(cm => {
          const spot = prices[cm] || 0
          const carry = computeCarry(cm, variables)
          return (
            <CurveRow key={cm} cm={cm} spot={spot} carry={carry} />
          )
        })}
      </div>

      {/* Footer note */}
      <p className="text-[10px] text-text-muted pt-1 leading-relaxed">
        Backwardation = market pricing current scarcity. Contango = surplus/storage cost.
      </p>
    </div>
  )
}
