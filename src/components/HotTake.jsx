// HotTake — compact daily prediction widget for the trading phase.
// Player picks one commodity + direction (Bull/Bear) before EOD.
// Results scored at end of day when price data is available.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITY_LABELS = {
  CRUDE: 'Crude',
  NATGAS: 'NatGas',
  GOLD: 'Gold',
  COPPER: 'Copper',
  WHEAT: 'Wheat',
}

const COMMODITIES = Object.keys(COMMODITY_LABELS)

function pctMove(before, after) {
  if (!before || before === 0) return 0
  return ((after - before) / before) * 100
}

function StreakBadge({ history }) {
  if (!history || history.length < 3) return null
  // count correct streak from most recent
  let streak = 0
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].correct) streak++
    else break
  }
  if (streak < 3) return null
  return (
    <div className="text-micro text-[#F6AD55] font-semibold mt-1">
      🔥 {streak} correct in a row!
    </div>
  )
}

export default function HotTake() {
  const { state, dispatch } = useStore()
  const [selectedCommodity, setSelectedCommodity] = useState(null)
  const [selectedDirection, setSelectedDirection] = useState(null)

  const { hotTake, hotTakeHistory, prices, dayIndex } = state

  // Determine display mode
  const isLockedToday = hotTake && hotTake.dayIndex === dayIndex
  const isPendingScore = hotTake && hotTake.dayIndex === dayIndex - 1

  const canSubmit = selectedCommodity && selectedDirection

  const handleLock = () => {
    if (!canSubmit) return
    dispatch({
      type: 'SUBMIT_HOT_TAKE',
      commodity: selectedCommodity,
      direction: selectedDirection,
      dayIndex,
      priceNow: prices?.[selectedCommodity] ?? 0,
    })
    setSelectedCommodity(null)
    setSelectedDirection(null)
  }

  const recentHistory = hotTakeHistory ? hotTakeHistory.slice(-5) : []

  return (
    <div className="card p-3 space-y-2">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-micro uppercase tracking-widest text-text-secondary font-semibold">
          Daily Hot Take
        </span>
        {recentHistory.length > 0 && (
          <span className="text-micro text-text-secondary mono">
            {recentHistory.filter(h => h.correct).length}/{recentHistory.length} recent
          </span>
        )}
      </div>

      {/* State: locked for today */}
      {isLockedToday && (
        <div className="bg-bg-secondary border border-border rounded px-2 py-1.5">
          <div className="text-micro text-text-secondary">Locked in:</div>
          <div className="text-data font-semibold text-text-primary">
            {COMMODITY_LABELS[hotTake.commodity]}{' '}
            <span className={hotTake.direction === 'Bull' ? 'text-[#68D391]' : 'text-[#FC8181]'}>
              {hotTake.direction === 'Bull' ? '📈 Bull' : '📉 Bear'}
            </span>
          </div>
          <div className="text-micro text-text-secondary mt-0.5">Result at EOD.</div>
        </div>
      )}

      {/* State: pending score from yesterday */}
      {isPendingScore && !isLockedToday && (
        <div className="bg-bg-secondary border border-border rounded px-2 py-1.5 flex items-center gap-2">
          <div className="w-3 h-3 rounded-full border-2 border-t-transparent border-[#68D391] animate-spin" />
          <div className="text-micro text-text-secondary">Scoring yesterday's call…</div>
        </div>
      )}

      {/* State: picker form */}
      {!isLockedToday && !isPendingScore && (
        <div className="space-y-2">
          {/* Commodity picker */}
          <div className="flex flex-wrap gap-1">
            {COMMODITIES.map(c => (
              <button
                key={c}
                onClick={() => setSelectedCommodity(c)}
                className={[
                  'text-micro px-1.5 py-0.5 rounded border transition-colors',
                  selectedCommodity === c
                    ? 'bg-gold/20 border-gold/60 text-gold'
                    : 'bg-bg-secondary border-border text-text-secondary hover:text-text-primary',
                ].join(' ')}
              >
                {COMMODITY_LABELS[c]}
              </button>
            ))}
          </div>

          {/* Direction picker */}
          <div className="flex gap-1">
            <button
              onClick={() => setSelectedDirection('Bull')}
              className={[
                'text-micro px-2 py-0.5 rounded border transition-colors flex-1',
                selectedDirection === 'Bull'
                  ? 'bg-[#68D39122] border-[#68D391] text-[#68D391]'
                  : 'bg-bg-secondary border-border text-text-secondary hover:text-[#68D391]',
              ].join(' ')}
            >
              📈 Bull
            </button>
            <button
              onClick={() => setSelectedDirection('Bear')}
              className={[
                'text-micro px-2 py-0.5 rounded border transition-colors flex-1',
                selectedDirection === 'Bear'
                  ? 'bg-[#FC818122] border-[#FC8181] text-[#FC8181]'
                  : 'bg-bg-secondary border-border text-text-secondary hover:text-[#FC8181]',
              ].join(' ')}
            >
              📉 Bear
            </button>
          </div>

          {/* Lock button */}
          <button
            onClick={handleLock}
            disabled={!canSubmit}
            className={[
              'w-full text-micro py-1 rounded border transition-colors',
              canSubmit
                ? 'btn-primary'
                : 'bg-bg-secondary border-border text-text-secondary opacity-40 cursor-not-allowed',
            ].join(' ')}
          >
            Lock it in
          </button>
        </div>
      )}

      {/* History */}
      {recentHistory.length > 0 && (
        <div className="space-y-0.5 pt-1 border-t border-border">
          <StreakBadge history={hotTakeHistory} />
          {recentHistory.map((h, i) => {
            const pct = pctMove(h.priceBefore, h.priceAfter)
            const pctStr = (pct >= 0 ? '+' : '') + pct.toFixed(1) + '%'
            return (
              <div key={i} className="flex items-center justify-between text-micro text-text-secondary">
                <span>
                  {COMMODITY_LABELS[h.commodity] ?? h.commodity}{' '}
                  <span className={h.direction === 'Bull' ? 'text-[#68D391]' : 'text-[#FC8181]'}>
                    {h.direction === 'Bull' ? '↑' : '↓'}
                  </span>
                </span>
                <span className="flex items-center gap-1 mono">
                  <span className={pct >= 0 ? 'text-[#68D391]' : 'text-[#FC8181]'}>{pctStr}</span>
                  <span>{h.correct ? '✓' : '✗'}</span>
                </span>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
