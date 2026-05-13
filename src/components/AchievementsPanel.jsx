import { ACHIEVEMENTS } from '../engine/achievements.js'
import { useStore } from '../state/store.jsx'

const CATEGORY_META = {
  trading:       { label: 'Trading',       color: '#C8A84B' },
  returns:       { label: 'Returns',        color: '#9AE6B4' },
  career:        { label: 'Career',         color: '#63B3ED' },
  relationships: { label: 'Relationships',  color: '#FC8181' },
  knowledge:     { label: 'Knowledge',      color: '#B794F4' },
}

const CATEGORY_ORDER = ['trading', 'returns', 'career', 'relationships', 'knowledge']

function CategoryChip({ category }) {
  const meta = CATEGORY_META[category] ?? { label: category, color: '#888' }
  return (
    <span
      className="inline-block px-1.5 py-0.5 rounded text-[10px] font-medium leading-tight"
      style={{ backgroundColor: meta.color + '22', color: meta.color, border: `1px solid ${meta.color}44` }}
    >
      {meta.label}
    </span>
  )
}

function AchievementCard({ achievement, unlocked }) {
  return (
    <div
      className={[
        'relative flex flex-col items-center gap-1.5 p-3 rounded-lg border bg-bg-secondary',
        'transition-all duration-200',
        unlocked
          ? 'border-border hover:border-border-strong'
          : 'border-border opacity-40 grayscale',
      ].join(' ')}
    >
      {/* Lock overlay */}
      {!unlocked && (
        <span className="absolute top-1.5 right-1.5 text-[11px] leading-none select-none">
          🔒
        </span>
      )}

      {/* Icon */}
      <span className="text-2xl leading-none select-none" role="img" aria-label={achievement.title}>
        {achievement.icon}
      </span>

      {/* Title */}
      <span className="font-semibold text-sm text-text-primary text-center leading-tight">
        {achievement.title}
      </span>

      {/* Category chip */}
      <CategoryChip category={achievement.category} />

      {/* Description */}
      <p className="text-[11px] text-text-secondary text-center leading-snug mt-0.5">
        {achievement.desc}
      </p>
    </div>
  )
}

export default function AchievementsPanel() {
  const state = useStore()
  const unlockedSet = new Set(state.achievements || [])

  const unlocked = ACHIEVEMENTS.filter(a => unlockedSet.has(a.id))
  const total = ACHIEVEMENTS.length

  // Group achievements by category, respecting display order
  const byCategory = {}
  for (const cat of CATEGORY_ORDER) {
    byCategory[cat] = ACHIEVEMENTS.filter(a => a.category === cat)
  }

  return (
    <div className="flex flex-col gap-6 p-4">
      {/* Header / progress */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold text-text-primary">Achievements</h2>
        <span className="text-sm text-text-secondary">
          <span className="text-text-primary font-semibold">{unlocked.length}</span>
          {' / '}
          {total}{' '}
          <span className="text-text-tertiary">unlocked</span>
        </span>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-bg-tertiary overflow-hidden -mt-4">
        <div
          className="h-full rounded-full bg-profit transition-all duration-500"
          style={{ width: `${total > 0 ? (unlocked.length / total) * 100 : 0}%` }}
        />
      </div>

      {/* Category sections */}
      {CATEGORY_ORDER.map(cat => {
        const meta = CATEGORY_META[cat]
        const items = byCategory[cat] ?? []
        if (!items.length) return null

        return (
          <section key={cat} className="flex flex-col gap-3">
            {/* Section header */}
            <div className="flex items-center gap-2">
              <span
                className="w-2 h-2 rounded-full flex-shrink-0"
                style={{ backgroundColor: meta.color }}
              />
              <h3
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: meta.color }}
              >
                {meta.label}
              </h3>
              <span className="text-[11px] text-text-tertiary ml-auto">
                {items.filter(a => unlockedSet.has(a.id)).length}/{items.length}
              </span>
            </div>

            {/* Cards grid */}
            <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2">
              {items.map(achievement => (
                <AchievementCard
                  key={achievement.id}
                  achievement={achievement}
                  unlocked={unlockedSet.has(achievement.id)}
                />
              ))}
            </div>
          </section>
        )
      })}
    </div>
  )
}
