// ForecastGame.jsx — Weekly price forecast panel.
// Each Monday (dayOfWeek === 1) the player submits a commodity forecast.
// Scores at the following Monday. Shows pending state + last 5 results.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITY_IDS  = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']
const COMMODITY_LABELS = {
  CRUDE:  'Crude Oil',
  NATGAS: 'Natural Gas',
  GOLD:   'Gold',
  COPPER: 'Copper',
  WHEAT:  'Wheat',
}
const MAGNITUDES = [1, 2, 3, 5]

function AccuracyBadge({ forecasts }) {
  const scored = forecasts.filter(f => f.scoredDay != null)
  if (scored.length === 0) return null
  const correct = scored.filter(f => f.correct).length
  const pct = Math.round((correct / scored.length) * 100)
  const color = pct >= 60 ? '#48BB78' : pct >= 40 ? '#F6E05E' : '#FC8181'
  return (
    <span
      className="text-micro font-semibold px-2 py-0.5 rounded"
      style={{ backgroundColor: color + '22', color, border: `1px solid ${color}44` }}
    >
      {correct}/{scored.length} · {pct}%
    </span>
  )
}

function DirectionBtn({ value, selected, onClick }) {
  const isLong = value === 'bull'
  return (
    <button
      onClick={() => onClick(value)}
      className={`px-3 py-1 rounded text-micro font-semibold border transition-all ${
        selected
          ? isLong
            ? 'bg-profit/20 border-profit text-profit'
            : 'bg-loss/20 border-loss text-loss'
          : 'border-border text-text-secondary hover:border-gold hover:text-gold'
      }`}
    >
      {isLong ? '▲ Bull' : '▼ Bear'}
    </button>
  )
}

function MagBtn({ value, selected, onClick }) {
  return (
    <button
      onClick={() => onClick(value)}
      className={`px-2 py-1 rounded text-micro font-semibold border transition-all ${
        selected
          ? 'bg-gold/20 border-gold text-gold'
          : 'border-border text-text-secondary hover:border-gold hover:text-gold'
      }`}
    >
      {value}%
    </button>
  )
}

function PendingForecast({ forecast, state }) {
  const daysLeft = 7 - (state.dayIndex - forecast.submittedDay)
  const scored   = forecast.scoredDay != null

  return (
    <div className="bg-bg-secondary border border-border rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-micro uppercase tracking-wider text-text-secondary">This Week's Forecast</span>
        {scored ? (
          forecast.correct
            ? <span className="text-micro text-profit font-semibold">✓ Correct</span>
            : <span className="text-micro text-loss font-semibold">✗ Wrong</span>
        ) : (
          <span className="text-micro text-gold inline-flex items-center gap-1">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 14" /></svg>
            Scoring in {Math.max(0, daysLeft)}d
          </span>
        )}
      </div>
      <div className="flex items-center gap-3">
        <span className="text-data font-medium">{COMMODITY_LABELS[forecast.commodity]}</span>
        <span className={`text-micro font-semibold ${forecast.direction === 'bull' ? 'text-profit' : 'text-loss'}`}>
          {forecast.direction === 'bull' ? '▲ Bull' : '▼ Bear'}
        </span>
        <span className="text-micro text-gold mono">{forecast.magnitude}%</span>
      </div>
      {scored && (
        <div className="text-micro text-text-secondary space-y-0.5 pt-1 border-t border-border">
          <div>Direction: {forecast.correct ? <span className="text-profit">correct</span> : <span className="text-loss">wrong</span>}</div>
          {forecast.actual != null && (
            <div>
              Magnitude: <span className="mono text-data">{forecast.magnitude}%</span> forecast vs{' '}
              <span className="mono text-data">{Math.abs(forecast.actual * 100).toFixed(1)}%</span> actual
            </div>
          )}
          {forecast.score != null && (
            <div>Score: <span className="text-gold mono">+{forecast.score}</span></div>
          )}
        </div>
      )}
    </div>
  )
}

function HistoryRow({ forecast }) {
  const scored = forecast.scoredDay != null
  return (
    <div className="flex items-center justify-between py-1 border-b border-border last:border-0">
      <span className="text-micro text-text-secondary w-16 shrink-0">{COMMODITY_LABELS[forecast.commodity]?.slice(0, 8)}</span>
      <span className={`text-micro font-semibold w-12 ${forecast.direction === 'bull' ? 'text-profit' : 'text-loss'}`}>
        {forecast.direction === 'bull' ? '▲' : '▼'} {forecast.magnitude}%
      </span>
      {scored ? (
        <>
          <span className={`text-micro font-bold w-4 ${forecast.correct ? 'text-profit' : 'text-loss'}`}>
            {forecast.correct ? '✓' : '✗'}
          </span>
          <span className="text-micro text-gold mono w-10 text-right">
            {forecast.score != null ? `+${forecast.score}` : '—'}
          </span>
        </>
      ) : (
        <span className="text-micro text-text-secondary italic">pending</span>
      )}
    </div>
  )
}

export default function ForecastGame() {
  const { state, dispatch } = useStore()

  const dayIndex   = state.dayIndex ?? 0
  const weekIndex  = Math.floor(dayIndex / 7)
  const dayOfWeek  = state.calendar?.dayOfWeek ?? 0
  const prices     = state.prices || {}
  const forecasts  = state.weeklyForecasts || []

  const thisWeek   = forecasts.find(f => f.weekIndex === weekIndex)
  const isMonday   = dayOfWeek === 1
  const canSubmit  = !thisWeek && isMonday

  // Form state
  const [commodity,  setCommodity]  = useState(COMMODITY_IDS[0])
  const [direction,  setDirection]  = useState('bull')
  const [magnitude,  setMagnitude]  = useState(2)

  function handleSubmit() {
    if (!canSubmit) return
    dispatch({
      type: 'SUBMIT_FORECAST',
      commodity,
      direction,
      magnitude,
      weekIndex,
      priceAtSubmit: prices[commodity] ?? 0,
    })
  }

  // Recent history: last 5, excluding this week (shown separately)
  const history = [...forecasts]
    .filter(f => f.weekIndex !== weekIndex)
    .sort((a, b) => b.weekIndex - a.weekIndex)
    .slice(0, 5)

  // Accuracy badge uses all scored entries (including this week if scored)
  const allScored = forecasts.filter(f => f.scoredDay != null)

  return (
    <div className="card p-3 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <span className="text-micro uppercase tracking-widest text-text-secondary font-semibold">
          Weekly Forecast
        </span>
        <AccuracyBadge forecasts={forecasts} />
      </div>

      {/* Pending / scored forecast for current week */}
      {thisWeek && (
        <PendingForecast forecast={thisWeek} state={state} />
      )}

      {/* Forecast form — only on Mondays with no submission yet */}
      {canSubmit && (
        <div className="bg-bg-secondary border border-border rounded-lg p-3 space-y-3">
          <div className="text-micro uppercase tracking-wider text-gold font-semibold">
            Submit this week's forecast
          </div>

          {/* Commodity picker */}
          <div className="space-y-1">
            <div className="text-micro text-text-secondary">Commodity</div>
            <div className="flex flex-wrap gap-1">
              {COMMODITY_IDS.map(id => (
                <button
                  key={id}
                  onClick={() => setCommodity(id)}
                  className={`px-2 py-0.5 rounded text-micro border transition-all ${
                    commodity === id
                      ? 'bg-gold/20 border-gold text-gold'
                      : 'border-border text-text-secondary hover:border-gold hover:text-gold'
                  }`}
                >
                  {COMMODITY_LABELS[id]}
                </button>
              ))}
            </div>
          </div>

          {/* Direction */}
          <div className="space-y-1">
            <div className="text-micro text-text-secondary">Direction</div>
            <div className="flex gap-2">
              <DirectionBtn value="bull" selected={direction === 'bull'} onClick={setDirection} />
              <DirectionBtn value="bear" selected={direction === 'bear'} onClick={setDirection} />
            </div>
          </div>

          {/* Magnitude */}
          <div className="space-y-1">
            <div className="text-micro text-text-secondary">Magnitude (weekly move)</div>
            <div className="flex gap-1">
              {MAGNITUDES.map(m => (
                <MagBtn key={m} value={m} selected={magnitude === m} onClick={setMagnitude} />
              ))}
            </div>
          </div>

          {/* Current price reference */}
          {prices[commodity] != null && (
            <div className="text-micro text-text-secondary">
              Current: <span className="mono text-data">${prices[commodity].toFixed(2)}</span>
            </div>
          )}

          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="btn-primary text-micro w-full disabled:opacity-40"
          >
            Submit forecast →
          </button>
        </div>
      )}

      {/* Not Monday, no submission yet */}
      {!thisWeek && !isMonday && (
        <div className="text-micro text-text-secondary italic">
          Forecasts open on Mondays.{' '}
          {state.calendar?.label && (
            <span className="text-text-secondary">Today: {state.calendar.label}</span>
          )}
        </div>
      )}

      {/* Recent history */}
      {history.length > 0 && (
        <div className="space-y-0.5">
          <div className="text-micro uppercase tracking-wider text-text-secondary font-semibold pb-1">
            Recent History
          </div>
          {history.map((f, i) => (
            <HistoryRow key={i} forecast={f} />
          ))}
        </div>
      )}
    </div>
  )
}
