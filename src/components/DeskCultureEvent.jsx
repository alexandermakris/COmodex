import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const TYPE_TAGS = {
  client_dinner: 'DINNER',
  charity_day: 'CHARITY',
  away_day: 'AWAY DAY',
  desk_drinks: 'DRINKS',
}

const REWARD_LABELS = {
  mdRel: 'MD Rel',
  social: 'Social',
  reputation: 'Reputation',
  energy: 'Energy',
  pnl: 'P&L',
  skill: 'Skill',
}

function formatDelta(key, val) {
  const label = REWARD_LABELS[key] ?? key
  const sign = val >= 0 ? '+' : ''
  return `${label} ${sign}${val}`
}

export default function DeskCultureEvent() {
  const { state, dispatch } = useStore()
  const event = state.deskCultureEvent

  if (!event) return null

  const typeTag = TYPE_TAGS[event.type] ?? 'EVENT'

  const rewards = event.reward ? Object.entries(event.reward) : []
  const costs = event.cost ? Object.entries(event.cost) : []

  function handleAttend() {
    dispatch({ type: 'ATTEND_DESK_CULTURE_EVENT' })
  }

  function handleDecline() {
    dispatch({ type: 'DISMISS_DESK_CULTURE_EVENT' })
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, x: 24 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: 24 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
        className="card overflow-hidden"
        style={{ borderLeft: '4px solid #C8A84B' }}
      >
        {/* Header row */}
        <div className="flex items-start justify-between gap-3 px-4 pt-4 pb-2">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="mono text-micro leading-none flex-shrink-0 rounded px-1.5 py-0.5 font-semibold"
              style={{ background: '#C8A84B22', color: '#C8A84B' }}
            >
              {typeTag}
            </span>
            <span className="font-bold text-white text-sm leading-snug">
              {event.title}
            </span>
          </div>

          {event.timeLabel && (
            <span
              className="mono text-micro flex-shrink-0 rounded px-2 py-0.5 font-semibold"
              style={{ background: '#C8A84B22', color: '#C8A84B' }}
            >
              {event.timeLabel}
            </span>
          )}
        </div>

        {/* Description */}
        {event.description && (
          <p className="text-text-secondary text-sm leading-relaxed px-4 pb-3">
            {event.description}
          </p>
        )}

        {/* Reward / Cost preview */}
        {(rewards.length > 0 || costs.length > 0) && (
          <div className="mx-4 mb-3 grid grid-cols-2 gap-2 rounded-lg bg-white/5 px-3 py-3">
            {/* Rewards */}
            <div className="flex flex-col gap-1">
              {rewards.length > 0 ? (
                <>
                  <span className="text-micro text-text-secondary uppercase tracking-wider mb-0.5">
                    Rewards
                  </span>
                  {rewards.map(([key, val]) => (
                    <span key={key} className="mono text-profit text-xs font-semibold">
                      {formatDelta(key, val)}
                    </span>
                  ))}
                </>
              ) : (
                <span className="text-micro text-text-secondary">No rewards</span>
              )}
            </div>

            {/* Costs */}
            <div className="flex flex-col gap-1">
              {costs.length > 0 ? (
                <>
                  <span className="text-micro text-text-secondary uppercase tracking-wider mb-0.5">
                    Cost
                  </span>
                  {costs.map(([key, val]) => (
                    <span
                      key={key}
                      className="mono text-xs font-semibold"
                      style={{ color: '#C8A84B' }}
                    >
                      {formatDelta(key, val)}
                    </span>
                  ))}
                </>
              ) : (
                <span className="text-micro text-text-secondary">No cost</span>
              )}
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-2 px-4 pb-4">
          <button
            onClick={handleAttend}
            className="btn btn-primary flex-1 text-sm font-semibold"
          >
            Attend
          </button>
          <button
            onClick={handleDecline}
            className="btn flex-1 text-sm text-text-secondary hover:text-white transition-colors"
            title={event.declineNote ?? 'Decline this event'}
          >
            Decline
          </button>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}
