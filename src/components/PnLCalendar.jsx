import { useState } from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

// ── constants ────────────────────────────────────────────────────────────────

const COLS = 13  // weeks
const ROWS = 7   // days per week
const TOTAL_CELLS = COLS * ROWS  // 91

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

// ── colour helper ─────────────────────────────────────────────────────────────

function cellClasses(pnl) {
  if (pnl === null || pnl === undefined) {
    return 'bg-bg-secondary border border-border'
  }
  if (pnl > 500)  return 'bg-profit'
  if (pnl > 0)    return 'bg-profit/40'
  if (pnl < -500) return 'bg-loss'
  if (pnl < 0)    return 'bg-loss/40'
  return 'bg-bg-secondary border border-border'
}

// ── tooltip ───────────────────────────────────────────────────────────────────

function Tooltip({ children, label }) {
  const [visible, setVisible] = useState(false)

  return (
    <div
      className="relative"
      onMouseEnter={() => setVisible(true)}
      onMouseLeave={() => setVisible(false)}
    >
      {children}
      {visible && label && (
        <div className="absolute z-50 bottom-full left-1/2 -translate-x-1/2 mb-1.5 whitespace-nowrap px-2 py-1 rounded bg-bg-elevated border border-border text-[11px] text-text-primary shadow-lg pointer-events-none">
          {label}
        </div>
      )}
    </div>
  )
}

// ── summary stat ──────────────────────────────────────────────────────────────

function StatPill({ label, value, valueClass = '' }) {
  return (
    <div className="flex flex-col items-center gap-0.5 px-3 py-1.5 rounded-md bg-bg-secondary border border-border min-w-[72px]">
      <span className="text-[10px] text-text-tertiary uppercase tracking-wide leading-none">{label}</span>
      <span className={`text-sm font-semibold leading-tight ${valueClass}`}>{value}</span>
    </div>
  )
}

// ── main component ────────────────────────────────────────────────────────────

export default function PnLCalendar() {
  const state = useStore()
  const raw = state.dailyPnLHistory || []

  // Slice to last 91 entries
  const history = raw.slice(-TOTAL_CELLS)

  // Placeholder when there isn't enough data
  if (history.length < 5) {
    return (
      <div className="flex flex-col gap-2 p-4">
        <p className="text-[10px] uppercase tracking-widest text-text-tertiary font-semibold">
          P&L Calendar — Last 90 Days
        </p>
        <div className="flex items-center justify-center h-32 rounded-lg bg-bg-secondary border border-border text-text-secondary text-sm text-center px-4">
          Not enough data yet — P&L history will populate as you trade.
        </div>
      </div>
    )
  }

  // Build cell array: oldest first, padded to TOTAL_CELLS with nulls at the front
  const cells = Array(TOTAL_CELLS).fill(null)
  const offset = TOTAL_CELLS - history.length
  history.forEach((entry, i) => {
    cells[offset + i] = entry
  })

  // Summary stats
  const activeCells = cells.filter(c => c !== null)
  const totalDays = activeCells.length
  const winners = activeCells.filter(c => c.pnl > 0)
  const winRate = totalDays > 0 ? ((winners.length / totalDays) * 100).toFixed(0) : '—'
  const bestDay = activeCells.length > 0
    ? Math.max(...activeCells.map(c => c.pnl))
    : null
  const worstDay = activeCells.length > 0
    ? Math.min(...activeCells.map(c => c.pnl))
    : null

  return (
    <div className="flex flex-col gap-4 p-4">
      {/* Header */}
      <p className="text-[10px] uppercase tracking-widest text-text-tertiary font-semibold">
        P&L Calendar — Last 90 Days
      </p>

      {/* Grid */}
      <div className="flex gap-1">
        {/* Day-of-week labels */}
        <div className="flex flex-col gap-0.5 mr-1 justify-start pt-0">
          {DAY_LABELS.map(d => (
            <span key={d} className="h-4 flex items-center text-[9px] text-text-tertiary leading-none w-6">
              {d}
            </span>
          ))}
        </div>

        {/* Week columns */}
        <div className="flex gap-0.5">
          {Array.from({ length: COLS }, (_, colIdx) => (
            <div key={colIdx} className="flex flex-col gap-0.5">
              {Array.from({ length: ROWS }, (_, rowIdx) => {
                const cellIdx = colIdx * ROWS + rowIdx
                const entry = cells[cellIdx]
                const pnl = entry?.pnl ?? null

                const tooltipLabel = entry
                  ? `Day ${entry.dayIndex ?? cellIdx} · ${fmtUSD(pnl, { sign: true })}`
                  : null

                return (
                  <Tooltip key={rowIdx} label={tooltipLabel}>
                    <div
                      className={[
                        'h-4 w-4 rounded-sm cursor-default transition-opacity duration-100 hover:opacity-80',
                        cellClasses(pnl),
                      ].join(' ')}
                    />
                  </Tooltip>
                )
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Legend */}
      <div className="flex items-center gap-3 flex-wrap">
        <span className="text-[10px] text-text-tertiary uppercase tracking-wide">Legend</span>
        {[
          { cls: 'bg-profit',    label: 'Profit > £500' },
          { cls: 'bg-profit/40', label: 'Profit' },
          { cls: 'bg-loss/40',   label: 'Loss' },
          { cls: 'bg-loss',      label: 'Loss > £500' },
          { cls: 'bg-bg-secondary border border-border', label: 'No data' },
        ].map(({ cls, label }) => (
          <div key={label} className="flex items-center gap-1">
            <div className={`h-3 w-3 rounded-sm flex-shrink-0 ${cls}`} />
            <span className="text-[10px] text-text-secondary">{label}</span>
          </div>
        ))}
      </div>

      {/* Summary stats */}
      <div className="flex flex-wrap gap-2">
        <StatPill label="Total Days" value={totalDays} />
        <StatPill
          label="Win Rate"
          value={`${winRate}%`}
          valueClass={Number(winRate) >= 50 ? 'text-profit' : 'text-loss'}
        />
        <StatPill
          label="Best Day"
          value={bestDay !== null ? fmtUSD(bestDay, { sign: true }) : '—'}
          valueClass="text-profit"
        />
        <StatPill
          label="Worst Day"
          value={worstDay !== null ? fmtUSD(worstDay, { sign: true }) : '—'}
          valueClass="text-loss"
        />
      </div>
    </div>
  )
}
