import { useMemo } from 'react'
import { useStore } from '../state/store.jsx'
import { mulberry32 } from '../engine/prng.js'
import { fmtUSD } from '../utils/format.js'

const MIN_TRADES = 30
const MC_RUNS    = 500

function StatChip({ label, value, color }) {
  return (
    <div className="flex-1 rounded-xl bg-bg-tertiary border border-border px-4 py-3 flex flex-col items-center gap-1">
      <span className="text-text-muted text-[10px] font-semibold uppercase tracking-wider">{label}</span>
      <span className="font-bold text-base" style={{ color }}>{value}</span>
    </div>
  )
}

export default function LuckVsSkillPanel() {
  const { state } = useStore()

  const closedTrades = state.closedTrades  || []
  const initialCash  = state.initialCash   || 100_000
  const seed         = state.seed          || 1

  // Filter valid trades
  const validTrades = closedTrades.filter(
    t => t.pnl != null && t.entryPrice != null && t.exitPrice != null
  )

  const result = useMemo(() => {
    if (validTrades.length < MIN_TRADES) return null

    const actualPnL = validTrades.reduce((sum, t) => sum + t.pnl, 0)

    // Seeded Monte Carlo
    const prng = mulberry32((seed ^ 0xABCD) >>> 0)
    let runTotal = 0
    for (let r = 0; r < MC_RUNS; r++) {
      let runPnL = 0
      for (let i = 0; i < validTrades.length; i++) {
        const flip = prng() > 0.5 ? 1 : -1
        runPnL += validTrades[i].pnl * flip
      }
      runTotal += runPnL
    }
    const randomMean    = runTotal / MC_RUNS
    const skillPremium  = actualPnL - randomMean
    const skillPct      = (skillPremium / Math.abs(initialCash)) * 100

    return { actualPnL, randomMean, skillPremium, skillPct }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [validTrades.length, seed, initialCash])

  function interpretText(skillPremium) {
    if (skillPremium > 5000)
      return 'You are generating genuine alpha. Your timing adds real value above chance.'
    if (skillPremium > 0)
      return 'Slightly ahead of randomness. Keep refining your edge.'
    return 'Currently underperforming a random entry strategy. Review your timing.'
  }

  return (
    <div className="rounded-xl bg-bg-secondary border border-border p-4 flex flex-col gap-4">
      {/* Header */}
      <span className="text-text-primary font-semibold text-sm">Luck vs. Skill</span>

      {/* Guard */}
      {validTrades.length < MIN_TRADES ? (
        <div className="flex flex-col items-center gap-2 py-4 text-center">
          <span className="text-text-muted text-xs leading-relaxed">
            Need {MIN_TRADES}+ closed trades to compute skill premium.
          </span>
          <span className="text-text-muted text-xs">
            Currently: <span className="text-text-primary font-semibold">{validTrades.length} trade{validTrades.length !== 1 ? 's' : ''}</span>
          </span>
        </div>
      ) : result && (
        <>
          {/* Stat chips */}
          <div className="flex gap-3">
            <StatChip
              label="Your P&L"
              value={fmtUSD(result.actualPnL)}
              color={result.actualPnL >= 0 ? '#68D391' : '#FC8181'}
            />
            <StatChip
              label="Random Baseline"
              value={fmtUSD(result.randomMean)}
              color="#A6A5A9"
            />
          </div>

          {/* Skill premium */}
          <div className="flex flex-col items-center gap-1 py-2">
            <span className="text-text-muted text-[10px] font-semibold uppercase tracking-wider">
              Skill Premium
            </span>
            <span
              className="text-3xl font-bold tracking-tight"
              style={{ color: result.skillPremium >= 0 ? '#68D391' : '#FC8181' }}
            >
              {fmtUSD(result.skillPremium)}
            </span>
            <span
              className="text-xs font-semibold"
              style={{ color: result.skillPremium >= 0 ? '#68D391' : '#FC8181' }}
            >
              {result.skillPremium >= 0 ? '+' : ''}{result.skillPct.toFixed(1)}% of initial capital
            </span>
          </div>

          {/* Interpretation */}
          <p className="text-text-muted text-xs text-center leading-relaxed px-2">
            {interpretText(result.skillPremium)}
          </p>

          {/* Footer note */}
          <p className="text-[10px] text-text-muted text-center border-t border-border pt-3">
            Based on {MC_RUNS} Monte Carlo simulations of randomised entry/exit timing.
          </p>
        </>
      )}
    </div>
  )
}
