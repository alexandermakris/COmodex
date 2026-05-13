import { useStore, totalEquity, currentPnL } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'

const ENERGY = ['CRUDE', 'NATGAS']
const METALS = ['GOLD', 'COPPER']
const AGRI   = ['WHEAT']

function groupOf(commodityId) {
  if (ENERGY.includes(commodityId)) return 'energy'
  if (METALS.includes(commodityId)) return 'metals'
  if (AGRI.includes(commodityId))   return 'agri'
  return 'other'
}

function MiniBar({ value, max = 100, color }) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100))
  return (
    <div className="flex-1 h-1.5 rounded-full bg-bg-tertiary overflow-hidden">
      <div
        className="h-full rounded-full transition-all duration-500"
        style={{ width: `${pct}%`, backgroundColor: color }}
      />
    </div>
  )
}

function riskColor(score) {
  if (score < 30) return '#68D391'  // green
  if (score < 60) return '#F6E05E'  // yellow
  if (score < 80) return '#ED8936'  // orange
  return '#FC8181'                   // red
}

export default function RiskDashboard() {
  const { state } = useStore()
  const equity   = totalEquity(state)
  const positions = state?.positions || []

  if (positions.length === 0) {
    return (
      <div className="card p-3 space-y-1">
        <p className="text-micro uppercase tracking-widest text-text-secondary font-semibold mb-2">Risk Dashboard</p>
        <p className="text-sm text-text-secondary">No open positions — risk is zero.</p>
      </div>
    )
  }

  // 1. Concentration
  const conc = Math.max(...positions.map(p => (p.notional || 0))) / (equity || 1) * 100
  const concColor = conc > 40 ? '#FC8181' : conc > 25 ? '#F6E05E' : '#68D391'

  // 2. VaR 95%
  const var95    = positions.reduce((s, p) => s + (p.notional || 0) * 0.02, 0)
  const varPct   = var95 / (equity || 1) * 100
  const varColor = varPct > 15 ? '#FC8181' : varPct > 8 ? '#F6E05E' : '#68D391'

  // 3. Correlation warning
  const groupMap = {}
  for (const p of positions) {
    const g = groupOf(p.commodityId)
    if (!groupMap[g]) groupMap[g] = {}
    if (!groupMap[g][p.direction]) groupMap[g][p.direction] = 0
    groupMap[g][p.direction]++
  }
  let correlatedGroup = null
  for (const [grp, dirs] of Object.entries(groupMap)) {
    for (const [dir, count] of Object.entries(dirs)) {
      if (count >= 2) { correlatedGroup = grp; break }
    }
    if (correlatedGroup) break
  }

  // 4. Drawdown
  const peakEquity = state.peakEquity || equity
  const drawdown   = peakEquity > 0 ? (peakEquity - equity) / peakEquity * 100 : 0
  const ddColor    = drawdown > 15 ? '#FC8181' : drawdown > 8 ? '#F6E05E' : '#68D391'

  // Overall risk score 0–100
  const concScore = Math.min(25, (conc / 40) * 25)
  const varScore  = Math.min(25, (varPct / 15) * 25)
  const corrScore = correlatedGroup ? 25 : 0
  const ddScore   = Math.min(25, (drawdown / 15) * 25)
  const riskScore = Math.min(100, concScore + varScore + corrScore + ddScore)
  const scoreColor = riskColor(riskScore)

  return (
    <div className="card p-3 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <p className="text-micro uppercase tracking-widest text-text-secondary font-semibold">Risk Dashboard</p>
        <div
          className="text-micro font-bold px-2 py-0.5 rounded"
          style={{ backgroundColor: scoreColor + '22', color: scoreColor, border: `1px solid ${scoreColor}44` }}
        >
          Score {riskScore.toFixed(0)}/100
        </div>
      </div>

      {/* Row 1: Concentration */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-micro text-text-secondary">Concentration</span>
          <span className="text-micro font-mono" style={{ color: concColor }}>{conc.toFixed(1)}% of equity</span>
        </div>
        <MiniBar value={conc} max={100} color={concColor} />
      </div>

      {/* Row 2: VaR 95% */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-micro text-text-secondary">1-Day VaR (95%)</span>
          <span className="text-micro font-mono" style={{ color: varColor }}>
            {fmtUSD(var95)} · {varPct.toFixed(1)}%
          </span>
        </div>
        <MiniBar value={varPct} max={30} color={varColor} />
      </div>

      {/* Row 3: Correlation */}
      <div className="flex items-center justify-between">
        <span className="text-micro text-text-secondary">Correlation</span>
        {correlatedGroup ? (
          <span className="text-micro font-semibold px-1.5 py-0.5 rounded" style={{ backgroundColor: '#ED893622', color: '#ED8936' }}>
            Correlated · {correlatedGroup}
          </span>
        ) : (
          <span className="text-micro font-semibold px-1.5 py-0.5 rounded" style={{ backgroundColor: '#68D39122', color: '#68D391' }}>
            Diversified
          </span>
        )}
      </div>

      {/* Row 4: Drawdown */}
      <div className="space-y-1">
        <div className="flex items-center justify-between">
          <span className="text-micro text-text-secondary">Drawdown from Peak</span>
          <span className="text-micro font-mono" style={{ color: ddColor }}>{drawdown.toFixed(1)}%</span>
        </div>
        <MiniBar value={drawdown} max={30} color={ddColor} />
      </div>
    </div>
  )
}
