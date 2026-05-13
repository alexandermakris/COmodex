import { useStore, totalEquity } from '../state/store.jsx'
import { evaluateRank } from '../engine/ranks.js'
import { fmtUSD, fmtPct } from '../utils/format.js'

function computeSuggestedPct(rank, riskScore, energy, crisisMode) {
  let pct = rank.maxSizePct  // start at the rank ceiling

  // Scale down by riskScore bracket
  if (riskScore < 40) pct *= 0.5
  else if (riskScore > 70) pct = Math.min(rank.maxSizePct, pct * 1.2)

  // Low energy penalty
  if (energy < 50) pct *= 0.8

  // Crisis mode penalty
  if (crisisMode) pct *= 0.5

  // Clamp to [1, rank.maxSizePct]
  return Math.max(1, Math.min(rank.maxSizePct, pct))
}

function buildReason(riskScore, energy, crisisMode) {
  const parts = []
  if (crisisMode) parts.push('crisis mode active — capital preservation priority')
  if (riskScore < 40) parts.push('low risk score — sizing reduced for discipline')
  if (energy < 50) parts.push('energy below 50 — avoid over-trading when fatigued')
  if (riskScore > 70 && !crisisMode && energy >= 50) parts.push('strong risk score — modest upward adjustment applied')
  if (parts.length === 0) parts.push('baseline sizing for your current rank and conditions')
  return parts.join('; ').replace(/^\w/, c => c.toUpperCase()) + '.'
}

function SizingRow({ label, pct, amount, highlight }) {
  return (
    <div className={`flex items-center justify-between px-3 py-2 rounded transition-colors ${
      highlight ? 'bg-bg-secondary border border-border' : ''
    }`}>
      <span className={`text-micro uppercase tracking-widest font-semibold ${
        highlight ? 'text-text-primary' : 'text-text-secondary'
      }`}>
        {label}
      </span>
      <div className="flex items-center gap-3">
        <span className={`mono text-sm ${highlight ? 'text-text-primary font-bold' : 'text-text-secondary'}`}>
          {pct.toFixed(1)}%
        </span>
        <span className={`mono text-sm ${highlight ? 'text-profit' : 'text-text-secondary'}`}>
          {fmtUSD(amount, { decimals: 0 })}
        </span>
      </div>
    </div>
  )
}

export default function PositionSizingAdvisor() {
  const { state } = useStore()

  // Equity — safe extraction
  let equity
  try {
    equity = totalEquity(state)
    if (!equity || isNaN(equity)) equity = state?.cash ?? 0
  } catch {
    equity = state?.cash ?? 0
  }

  const rank      = evaluateRank(state?.stats || {})
  const riskScore = state?.stats?.risk   ?? 0
  const energy    = state?.energy        ?? 100
  const crisis    = state?.crisisMode    ?? null

  // Guard conditions
  if (equity < 1000 || rank.id === 'intern') return null

  const suggestedPct     = computeSuggestedPct(rank, riskScore, energy, crisis)
  const conservativePct  = Math.max(1, suggestedPct * 0.5)
  const aggressivePct    = rank.maxSizePct

  const suggested    = equity * (suggestedPct    / 100)
  const conservative = equity * (conservativePct / 100)
  const aggressive   = equity * (aggressivePct   / 100)

  const reason = buildReason(riskScore, energy, crisis)

  return (
    <div className="card p-4 space-y-4">
      {/* Title */}
      <div>
        <p className="text-micro uppercase tracking-widest text-text-secondary font-semibold">Position Sizing Advisor</p>
        <p className="text-h font-bold text-text-primary mt-0.5">
          {suggestedPct.toFixed(1)}%
          <span className="text-base font-normal text-text-secondary ml-2">of equity</span>
        </p>
      </div>

      {/* Dollar size + max allowed */}
      <div className="flex items-center gap-4 flex-wrap">
        <div>
          <p className="text-micro text-text-secondary uppercase tracking-widest">Suggested size</p>
          <p className="mono text-data text-profit font-bold">{fmtUSD(suggested, { decimals: 0 })}</p>
        </div>
        <div className="border-l border-border pl-4">
          <p className="text-micro text-text-secondary uppercase tracking-widest">Max allowed</p>
          <p className="mono text-data text-text-primary font-bold">{aggressivePct}%
            <span className="text-micro text-text-secondary font-normal ml-1">({fmtUSD(aggressive, { decimals: 0 })})</span>
          </p>
        </div>
        <div className="border-l border-border pl-4">
          <p className="text-micro text-text-secondary uppercase tracking-widest">Rank</p>
          <p className="text-sm text-text-primary font-semibold">{rank.label}</p>
        </div>
      </div>

      {/* Reason */}
      <p className="text-micro text-text-secondary leading-relaxed">{reason}</p>

      {/* Sizing ladder */}
      <div className="space-y-1">
        <p className="text-micro uppercase tracking-widest text-text-secondary font-semibold mb-2">Sizing Ladder</p>
        <SizingRow
          label="Conservative"
          pct={conservativePct}
          amount={conservative}
          highlight={false}
        />
        <SizingRow
          label="Suggested"
          pct={suggestedPct}
          amount={suggested}
          highlight={true}
        />
        <SizingRow
          label="Aggressive"
          pct={aggressivePct}
          amount={aggressive}
          highlight={false}
        />
      </div>

      {/* Footer */}
      <p className="text-[10px] text-text-secondary border-t border-border pt-2 leading-relaxed">
        Kelly-inspired sizing adjusted for rank, risk score, energy, and market regime.
      </p>
    </div>
  )
}
