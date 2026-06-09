// FirmMissionsPanel — culture-specific missions tied to the player's current firm.
// Three missions per firm, each with a progress bar, reward, and unlockable perk.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'
import { FIRMS } from '../data/firms.js'

const FIRM_MISSIONS = {
  sterling: [
    { id: 'sterling_1', text: 'Close 5 trades with a written thesis', type: 'thesis_count', target: 5, reward: { stat: 'decision', amount: 3 }, perk: 'Thesis bonus: +2 decision on future thesis trades' },
    { id: 'sterling_2', text: 'Achieve a 60%+ win rate over 20 trades', type: 'win_rate', target: 0.6, reward: { stat: 'risk', amount: 4 }, perk: 'Consistency badge — MD confidence +2' },
    { id: 'sterling_3', text: 'Hold a position for 7+ days without stopping out', type: 'hold_patience', target: 7, reward: { stat: 'knowledge', amount: 5 }, perk: 'Patient capital — access to longer-duration desk mandates' },
  ],
  meridian: [
    { id: 'meridian_1', text: 'Score 3 correct weekly forecasts in a row', type: 'forecast_streak', target: 3, reward: { stat: 'knowledge', amount: 5 }, perk: 'Forecast edge — briefing notes include early consensus data' },
    { id: 'meridian_2', text: 'Trade 4 different commodities in one week', type: 'commodity_variety', target: 4, reward: { stat: 'risk', amount: 3 }, perk: 'Diversification bonus — max positions +1 for one week' },
    { id: 'meridian_3', text: 'Avoid any MD limit breach for 30 days', type: 'no_breach', target: 30, reward: { stat: 'decision', amount: 4 }, perk: 'Clean book — MD suspensions halved' },
  ],
  default: [
    { id: 'default_1', text: 'Make your first 10 trades', type: 'trade_count', target: 10, reward: { stat: 'knowledge', amount: 3 }, perk: 'Market initiation — first desk intel unlocked' },
    { id: 'default_2', text: 'Reach the Analyst rank', type: 'reach_rank', target: 'analyst', reward: { stat: 'decision', amount: 3 }, perk: 'Promotion bonus — book size increase accelerated' },
    { id: 'default_3', text: 'Have 3 consecutive profitable days', type: 'profitable_days', target: 3, reward: { stat: 'risk', amount: 3 }, perk: 'Hot streak — colleague confidence boost' },
  ],
}

function getMissions(firmId) {
  if (!firmId) return FIRM_MISSIONS.default
  const key = Object.keys(FIRM_MISSIONS).find(k => k !== 'default' && firmId.toLowerCase().includes(k))
  return FIRM_MISSIONS[key] ?? FIRM_MISSIONS.default
}

function computeProgress(mission, state) {
  const closedTrades = state.closedTrades ?? []
  const dayIndex = state.dayIndex ?? 0

  switch (mission.type) {
    case 'thesis_count': {
      const count = closedTrades.filter(t => typeof t.thesis === 'string' && t.thesis.length >= 20).length
      return { value: count, display: `${count} / ${mission.target}`, pct: Math.min(1, count / mission.target) }
    }

    case 'win_rate': {
      const last20 = closedTrades.slice(-20)
      if (last20.length === 0) return { value: 0, display: `0 / ${mission.target * 100}%`, pct: 0 }
      const wins = last20.filter(t => t.pnl > 0).length
      const rate = wins / last20.length
      return {
        value: rate,
        display: `${(rate * 100).toFixed(0)}% over ${last20.length} trades`,
        pct: Math.min(1, rate / mission.target),
      }
    }

    case 'hold_patience': {
      const maxHold = closedTrades.reduce((max, t) => {
        const days = (t.exitDay ?? t.closedDay ?? 0) - (t.openedDay ?? 0)
        return Math.max(max, days)
      }, 0)
      return {
        value: maxHold,
        display: `${maxHold} / ${mission.target} days`,
        pct: Math.min(1, maxHold / mission.target),
      }
    }

    case 'forecast_streak': {
      const forecasts = state.weeklyForecasts ?? []
      const scored = forecasts.filter(f => f.correct !== undefined)
      let streak = 0
      let best = 0
      for (const f of scored) {
        streak = f.correct ? streak + 1 : 0
        best = Math.max(best, streak)
      }
      return {
        value: best,
        display: `${best} / ${mission.target} in a row`,
        pct: Math.min(1, best / mission.target),
      }
    }

    case 'commodity_variety': {
      const cutoff = dayIndex - 7
      const recent = closedTrades.filter(t => (t.exitDay ?? t.closedDay ?? 0) >= cutoff)
      const distinct = new Set(recent.map(t => t.commodityId)).size
      return {
        value: distinct,
        display: `${distinct} / ${mission.target} commodities`,
        pct: Math.min(1, distinct / mission.target),
      }
    }

    case 'no_breach': {
      const lastBreach = state.mdLastBreachDay ?? null
      const daysSince = lastBreach == null ? dayIndex : dayIndex - lastBreach
      const safe = Math.max(0, daysSince)
      return {
        value: safe,
        display: `${safe} / ${mission.target} days clean`,
        pct: Math.min(1, safe / mission.target),
      }
    }

    case 'trade_count': {
      const count = closedTrades.length
      return {
        value: count,
        display: `${count} / ${mission.target}`,
        pct: Math.min(1, count / mission.target),
      }
    }

    case 'reach_rank': {
      const rankId = state.rank ?? 'intern'
      const RANK_ORDER = ['intern', 'junior', 'analyst', 'senior', 'trader', 'principal', 'partner']
      const current = RANK_ORDER.indexOf(rankId)
      const target = RANK_ORDER.indexOf(mission.target)
      const reached = current >= target
      return {
        value: reached ? 1 : 0,
        display: reached ? `${rankId} ✓` : `Current: ${rankId}`,
        pct: reached ? 1 : Math.max(0, current / Math.max(1, target)),
      }
    }

    case 'profitable_days': {
      const history = state.dailyPnLHistory ?? []
      let streak = 0
      let best = 0
      for (const entry of history) {
        streak = entry.pnl > 0 ? streak + 1 : 0
        best = Math.max(best, streak)
      }
      return {
        value: best,
        display: `${best} / ${mission.target} days`,
        pct: Math.min(1, best / mission.target),
      }
    }

    default:
      return { value: 0, display: '—', pct: 0 }
  }
}

export default function FirmMissionsPanel() {
  const { state } = useStore()

  if ((state.dayIndex ?? 0) < 5) return null

  const firmId = state.firmId ?? 'default'
  const firm = FIRMS[firmId]
  const firmName = firm?.shortName ?? firm?.name ?? firmId
  const missions = getMissions(firmId)
  const completed = state.completedFirmMissions ?? []

  return (
    <div className="card p-4">
      <div className="mb-3">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Firm Culture Missions</div>
        <div className="text-micro text-gold mt-0.5">{firmName}</div>
      </div>

      <div className="space-y-4">
        {missions.map(mission => {
          const isDone = completed.includes(mission.id)
          const progress = computeProgress(mission, state)

          return (
            <div
              key={mission.id}
              className="p-3 rounded border"
              style={{
                borderColor: isDone ? 'rgba(72,187,120,0.35)' : 'rgba(255,255,255,0.08)',
                background: isDone ? 'rgba(72,187,120,0.06)' : 'transparent',
              }}
            >
              {/* Mission text */}
              <div className={`text-data leading-snug ${isDone ? 'text-profit' : 'text-text-primary'}`}>
                {isDone && <span className="mr-1">✓</span>}
                {mission.text}
              </div>

              {/* Progress bar */}
              {!isDone && (
                <div className="mt-2">
                  <div className="stat-bar">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${progress.pct * 100}%`,
                        background: progress.pct >= 1 ? '#1F7A43' : '#A07D18',
                        opacity: 0.8,
                      }}
                    />
                  </div>
                  <div className="mono text-micro text-text-secondary mt-1">{progress.display}</div>
                </div>
              )}

              {/* Reward / Perk */}
              {isDone ? (
                <div className="text-profit text-micro mt-1.5">
                  Perk: {mission.perk}
                </div>
              ) : (
                <div className="text-gold text-micro mt-1.5">
                  🎁 Reward: +{mission.reward.amount} {mission.reward.stat}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
