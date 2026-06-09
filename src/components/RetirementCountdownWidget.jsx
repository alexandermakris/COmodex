import { useStore } from '../state/store.jsx'

function daysColor(daysLeft) {
  if (daysLeft > 50) return '#2E9D5A'
  if (daysLeft > 20) return '#F6E05E'
  return '#BE3A2B'
}

export default function RetirementCountdownWidget() {
  const { state, dispatch } = useStore()

  const countdown = state?.retirementCountdown ?? null
  const rank      = state?.rank      ?? ''
  const dayIndex  = state?.dayIndex  ?? 0

  /* ── Active countdown ── */
  if (countdown) {
    const { endDay, totalDays } = countdown
    const daysLeft  = endDay - dayIndex
    const elapsed   = totalDays - daysLeft
    const progress  = Math.min(1, Math.max(0, elapsed / totalDays))
    const color     = daysColor(daysLeft)
    const complete  = daysLeft <= 0

    return (
      <div className="card p-3 flex flex-col gap-3">
        <div className="text-sm font-semibold text-text-primary">Retirement Countdown</div>

        {complete ? (
          <div className="flex flex-col gap-2">
            <p className="text-xs text-text-secondary">
              Countdown complete — consider retiring.
            </p>
            <button
              onClick={() => dispatch({ type: 'RETIRE_REQUEST' })}
              className="self-start px-3 py-1 rounded text-xs font-semibold text-white"
              style={{ backgroundColor: '#2E9D5A' }}
            >
              Retire now →
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {/* Large mono daysLeft */}
            <div className="flex items-baseline gap-2">
              <span
                className="text-3xl font-mono font-bold leading-none"
                style={{ color }}
              >
                {daysLeft}
              </span>
              <span className="text-xs text-text-secondary">days until retirement</span>
            </div>

            {/* Progress bar */}
            <div className="w-full h-2 rounded-full bg-bg-tertiary overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${progress * 100}%`, backgroundColor: color }}
              />
            </div>

            {/* Sub-label */}
            <div className="text-[10px] text-text-secondary font-mono">
              Day {dayIndex} · {Math.round(progress * 100)}% elapsed
            </div>
          </div>
        )}
      </div>
    )
  }

  /* ── Partner rank — activation card ── */
  if (rank === 'partner') {
    return (
      <div className="card p-3 flex flex-col gap-2">
        <div className="text-sm font-semibold text-text-primary">Retirement Countdown</div>
        <p className="text-xs text-text-secondary leading-relaxed">
          Activate a 100-day countdown to retirement. The finite horizon sharpens every decision.
        </p>
        <button
          onClick={() =>
            dispatch({
              type:      'START_RETIREMENT_COUNTDOWN',
              startDay:  dayIndex,
              endDay:    dayIndex + 100,
              totalDays: 100,
            })
          }
          className="self-start px-3 py-1 rounded text-xs font-semibold text-white mt-1"
          style={{ backgroundColor: '#2E9D5A' }}
        >
          Begin countdown →
        </button>
      </div>
    )
  }

  /* ── Not applicable ── */
  return null
}
