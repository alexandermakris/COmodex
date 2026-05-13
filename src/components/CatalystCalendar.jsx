import React from 'react'
import { useStore } from '../state/store.jsx'
import { calendarFor } from '../state/calendar.js'

const VAR_SCHEDULE = [
  { varKey: 'opec',      label: 'OPEC Meeting',       commodity: 'CRUDE',  cycle: 14 },
  { varKey: 'eia',       label: 'EIA Inventory',      commodity: 'CRUDE',  cycle: 7  },
  { varKey: 'storage',   label: 'Gas Storage Report', commodity: 'NATGAS', cycle: 7  },
  { varKey: 'pmi',       label: 'China PMI',          commodity: 'COPPER', cycle: 30 },
  { varKey: 'cbBuying',  label: 'CB Gold Data',       commodity: 'GOLD',   cycle: 30 },
  { varKey: 'inflation', label: 'Inflation Print',    commodity: 'GOLD',   cycle: 30 },
  { varKey: 'harvest',   label: 'Harvest Report',     commodity: 'WHEAT',  cycle: 21 },
  { varKey: 'usd',       label: 'USD Index',          commodity: 'GOLD',   cycle: 5  },
  { varKey: 'freight',   label: 'Freight Index',      commodity: 'CRUDE',  cycle: 7  },
]

const VAR_MEANS = {
  opec: 85, eia: 0, storage: 0, pmi: 50, cbBuying: 400,
  inflation: 2.3, harvest: 95, usd: 100, freight: 100,
}

const COMMODITY_COLORS = {
  CRUDE:  '#FC8181',
  NATGAS: '#63B3ED',
  GOLD:   '#C8A84B',
  COPPER: '#F6AD55',
  WHEAT:  '#9AE6B4',
}

function getCatalystsForDay(dayIndex) {
  const results = []
  for (const entry of VAR_SCHEDULE) {
    if (dayIndex % entry.cycle === 0) {
      results.push(entry)
    }
  }
  return results.slice(0, 2)
}

export default function CatalystCalendar() {
  const { state } = useStore()
  const todayIndex = state.dayIndex

  const days = []
  for (let i = 1; i <= 7; i++) {
    const dayIndex = todayIndex + i
    const cal = calendarFor(dayIndex)
    const catalysts = getCatalystsForDay(dayIndex)
    days.push({ dayIndex, cal, catalysts })
  }

  return (
    <div className="card p-3">
      <div className="mb-3">
        <div className="text-data font-semibold text-sm">Catalyst Calendar</div>
        <div className="text-micro text-text-secondary">upcoming data releases</div>
      </div>

      <div className="space-y-1.5">
        {days.map(({ dayIndex, cal, catalysts }) => {
          const isToday = dayIndex === todayIndex + 1

          return (
            <div
              key={dayIndex}
              className={`flex items-start gap-3 rounded-lg px-2 py-1.5 ${
                isToday
                  ? 'border border-gold bg-gold/5'
                  : 'border border-transparent'
              }`}
            >
              {/* Date label */}
              <div className="w-20 shrink-0">
                <div className={`text-micro font-medium ${isToday ? 'text-gold' : 'text-text-secondary'}`}>
                  {cal.label.split(',')[0]}
                </div>
                <div className="text-micro text-text-secondary opacity-60">
                  {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][cal.dayOfWeek]}
                </div>
              </div>

              {/* Catalyst chips */}
              <div className="flex flex-wrap gap-1.5 flex-1">
                {catalysts.length === 0 ? (
                  <span className="text-micro text-text-secondary opacity-40">—</span>
                ) : (
                  catalysts.map((entry) => {
                    const currentVal = state.variables?.[entry.varKey]
                    const mean = VAR_MEANS[entry.varKey]
                    const hasValue = currentVal !== undefined && currentVal !== null
                    const isAbove = hasValue && currentVal > mean
                    const arrow = hasValue ? (isAbove ? '▲' : '▼') : ''
                    const arrowColor = isAbove ? '#9AE6B4' : '#FC8181'
                    const dotColor = COMMODITY_COLORS[entry.commodity] || '#718096'

                    return (
                      <span
                        key={entry.varKey}
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-micro bg-bg-secondary border border-border"
                        title={`${entry.commodity} — current: ${hasValue ? currentVal : 'N/A'}, mean: ${mean}`}
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span className="text-text-primary">{entry.label}</span>
                        {arrow && (
                          <span style={{ color: arrowColor }} className="text-micro leading-none">
                            {arrow}
                          </span>
                        )}
                      </span>
                    )
                  })
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
