import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { fmtPct } from '../utils/format.js'

const TYPE_LABELS = {
  supply_shock: '⚡ SUPPLY SHOCK',
  demand_surge: '📈 DEMAND SURGE',
  sanctions: '🚫 SANCTIONS',
  disruption: '💥 DISRUPTION',
}

const TYPE_COLORS = {
  supply_shock: 'from-red-900 to-red-800',
  demand_surge: 'from-amber-900 to-amber-800',
  sanctions: 'from-orange-900 to-orange-800',
  disruption: 'from-red-950 to-red-900',
}

export default function GeopoliticalCrisisScreen() {
  const { state, dispatch } = useStore()
  const crisis = state.geopoliticalCrisis

  if (!crisis) return null

  const typeLabel = TYPE_LABELS[crisis.type] ?? '⚠️ GEOPOLITICAL EVENT'
  const typeGradient = TYPE_COLORS[crisis.type] ?? 'from-red-900 to-red-800'

  const impactSign = crisis.priceImpact >= 0 ? '+' : ''
  const impactDisplay = `${impactSign}${fmtPct(crisis.priceImpact)}`
  const impactClass = crisis.priceImpact >= 0 ? 'text-profit' : 'text-loss'

  function handleLong() {
    dispatch({ type: 'GEOPOLITICAL_POSITION', crisis, stance: 'long' })
  }

  function handleShort() {
    dispatch({ type: 'GEOPOLITICAL_POSITION', crisis, stance: 'short' })
  }

  function handleFlat() {
    dispatch({ type: 'DISMISS_GEOPOLITICAL_CRISIS' })
  }

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ duration: 0.22, ease: 'easeOut' }}
          className="card w-full max-w-2xl overflow-hidden shadow-2xl"
        >
          {/* Header bar */}
          <div className={`bg-gradient-to-r ${typeGradient} px-6 py-4`}>
            <span className="mono text-xs font-bold tracking-widest text-white/70 uppercase">
              Geopolitical Event
            </span>
            <div className="mt-1 text-lg font-black tracking-wider text-white">
              {typeLabel}
            </div>
          </div>

          {/* Body */}
          <div className="px-6 py-5 space-y-5">
            {/* Headline */}
            <h2 className="text-xl font-bold leading-snug text-white">
              {crisis.headline}
            </h2>

            {/* Narrative */}
            {crisis.narrative && (
              <p className="text-text-secondary italic text-sm leading-relaxed">
                {crisis.narrative}
              </p>
            )}

            {/* Key stats row */}
            <div className="flex gap-6 rounded-lg bg-white/5 px-5 py-4">
              <div className="flex flex-col gap-0.5">
                <span className="text-micro text-text-secondary uppercase tracking-wider">
                  Commodity
                </span>
                <span className="mono text-data font-bold">
                  {crisis.commodity}
                  {crisis.secondaryComm && (
                    <span className="text-text-secondary font-normal">
                      {' '}/ {crisis.secondaryComm}
                    </span>
                  )}
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-micro text-text-secondary uppercase tracking-wider">
                  Expected Impact
                </span>
                <span className={`mono text-data font-bold ${impactClass}`}>
                  {impactDisplay}
                </span>
              </div>

              <div className="flex flex-col gap-0.5">
                <span className="text-micro text-text-secondary uppercase tracking-wider">
                  Window
                </span>
                <span className="mono text-data font-bold">
                  {crisis.windowDays}d
                </span>
              </div>

              {crisis.dayIndex !== undefined && (
                <div className="flex flex-col gap-0.5">
                  <span className="text-micro text-text-secondary uppercase tracking-wider">
                    Day
                  </span>
                  <span className="mono text-data font-bold">
                    {crisis.dayIndex}
                  </span>
                </div>
              )}
            </div>

            {/* Position choice */}
            <div>
              <p className="text-sm font-semibold text-white mb-3">
                The move has started — position for what comes next.
              </p>
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  onClick={handleLong}
                  className="btn btn-primary flex-1 font-bold tracking-wide"
                >
                  Go Long {crisis.commodity}
                </button>
                <button
                  onClick={handleShort}
                  className="btn flex-1 font-bold tracking-wide border border-red-500 text-red-400 hover:bg-red-500/10 transition-colors"
                >
                  Go Short {crisis.commodity}
                </button>
                <button
                  onClick={handleFlat}
                  className="btn flex-1 text-text-secondary hover:text-white transition-colors"
                >
                  Stay Flat — too uncertain
                </button>
              </div>
            </div>

            {/* Footer note */}
            <p className="text-micro text-text-secondary text-center pb-1">
              Your position will be a standard 5% book allocation. You can close early from Positions.
            </p>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
