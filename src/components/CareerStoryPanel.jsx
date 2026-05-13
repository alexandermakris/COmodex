// CareerStoryPanel.jsx — Personalised career narrative generated from state. Shown in StatsPage.

import React from 'react'
import { useStore, totalEquity } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'

const CITY_LABELS = {
  LONDON:    'London',
  GENEVA:    'Geneva',
  SINGAPORE: 'Singapore',
  DUBAI:     'Dubai',
  HOUSTON:   'Houston',
}

function cityLabel(cityId) {
  return CITY_LABELS[cityId] ?? cityId ?? 'the desk'
}

function generateStory(state) {
  const {
    name = 'The trader',
    cityId,
    rank,
    daysPlayed = 0,
    closedTrades = [],
    careerTimeline = [],
    stats = {},
    identity = 'disciplined',
    initialCash,
    cash,
  } = state

  const paragraphs = []

  // ---- Para 1: Arrival ----
  const startCapital = initialCash != null ? fmtUSD(initialCash, { decimals: 0 }) : 'starting capital'
  paragraphs.push({
    text: `${name} arrived on the ${cityLabel(cityId)} desk with ${startCapital} in starting capital and a ${identity}-driven approach to the markets. Day one. Everything ahead.`,
    accent: true,
  })

  // ---- Para 2: First major trade ----
  const firstBigEvent = careerTimeline.find(
    e => e.kind === 'big_win' || e.kind === 'big_loss'
  )
  if (firstBigEvent) {
    const isBigWin = firstBigEvent.kind === 'big_win'
    const tradeName = firstBigEvent.tradeName
      ? firstBigEvent.tradeName
      : firstBigEvent.commodityId
        ? `a position in ${firstBigEvent.commodityId}`
        : 'a position'

    // Find associated closed trade for P&L if available
    const associatedTrade = closedTrades.find(
      t => t.entryDay === firstBigEvent.day || t.exitDay === firstBigEvent.day
    )
    const pnlText = associatedTrade ? ` ${fmtUSD(associatedTrade.pnl, { sign: true })}.` : ''

    if (isBigWin) {
      paragraphs.push({
        text: `The first landmark came on day ${firstBigEvent.day}: ${tradeName}.${pnlText} It paid. That trade set the tone.`,
      })
    } else {
      const commodity = firstBigEvent.tradeName ?? (firstBigEvent.commodityId ?? 'a commodity')
      const lossAmt = associatedTrade ? ` ${fmtUSD(associatedTrade.pnl)}.` : ''
      paragraphs.push({
        text: `The first real wound came early — ${commodity}, day ${firstBigEvent.day}.${lossAmt} The desk remembers losses longer than wins.`,
      })
    }
  } else {
    paragraphs.push({
      text: 'The early weeks were quiet — careful, methodical, building the book slowly.',
    })
  }

  // ---- Para 3: Career progression ----
  const promotionEvents = careerTimeline.filter(
    e => e.kind === 'firm_move' || (e.text && e.text.includes('promoted'))
  )
  if (promotionEvents.length > 0) {
    const cities = []
    for (const e of promotionEvents) {
      const c = e.cityId ? cityLabel(e.cityId) : null
      if (c && !cities.includes(c)) cities.push(c)
    }
    // Always include starting city
    const startCity = cityLabel(cityId)
    if (!cities.includes(startCity)) cities.unshift(startCity)

    paragraphs.push({
      text: `The career moved through ${cities.length} ${cities.length === 1 ? 'desk' : 'cities'}: ${cities.join(', ')}.`,
    })
  } else {
    paragraphs.push({
      text: 'The desk remained the same, but the book changed.',
    })
  }

  // ---- Para 4: Character ----
  const { decision = 0, risk = 0, knowledge = 0 } = stats
  if (decision > 70) {
    paragraphs.push({
      text: 'The reputation that emerged was one of precision — decisions made with clarity, rarely impulsive.',
    })
  } else if (risk > 75) {
    paragraphs.push({
      text: 'Risk management became a signature. The MD noted it more than once.',
    })
  } else if (knowledge > 60) {
    paragraphs.push({
      text: 'Commodity knowledge deepened steadily. The market started to feel less random.',
    })
  } else {
    paragraphs.push({
      text: 'The instincts sharpened with time, as they always do.',
    })
  }

  // ---- Para 5: The record ----
  const n = closedTrades.length
  const wins = closedTrades.filter(t => (t.pnl ?? 0) > 0).length
  const winRatePct = n > 0 ? Math.round((wins / n) * 100) : 0
  const totalPnL = closedTrades.reduce((sum, t) => sum + (t.pnl ?? 0), 0)

  paragraphs.push({
    text: `The book closed ${n} trade${n !== 1 ? 's' : ''}. Win rate: ${winRatePct}%. ${daysPlayed} days on the desk. ${fmtUSD(totalPnL, { sign: true })} total.`,
  })

  // ---- Para 6: Sign-off ----
  const SIGNOFFS = {
    disciplined:  'A career built on process. The kind that compounds.',
    instinctive:  'The market rewarded reading the tape. It usually does, eventually.',
    relationship: 'The network outlasts the book. That was always the point.',
    ambitious:    'The ceiling was never the goal. The ceiling was the start.',
  }
  paragraphs.push({
    text: SIGNOFFS[identity] ?? SIGNOFFS.disciplined,
  })

  return paragraphs
}

export default function CareerStoryPanel() {
  const { state } = useStore()

  const daysPlayed = state.daysPlayed ?? 0
  const MIN_DAYS = 30

  return (
    <div className="bg-bg-card border border-border rounded-lg p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-ui font-semibold text-text-primary">Career Story</h3>
        <span className="text-micro text-text-secondary uppercase tracking-wider">Narrative</span>
      </div>

      {/* Divider */}
      <div className="border-t border-border" />

      {/* Content */}
      {daysPlayed < MIN_DAYS ? (
        <p className="text-body text-text-secondary leading-relaxed italic">
          Your story is just beginning. Come back after {MIN_DAYS} days.
        </p>
      ) : (
        <>
          <div className="space-y-4">
            {generateStory(state).map((para, i) => (
              para.accent ? (
                <div key={i} className="border-l-2 border-gold pl-3">
                  <p className="text-body leading-relaxed text-text-primary">{para.text}</p>
                </div>
              ) : (
                <p key={i} className="text-body leading-relaxed text-text-primary">
                  {para.text}
                </p>
              )
            ))}
          </div>

          {/* Footer */}
          <div className="border-t border-border pt-3">
            <p className="text-micro text-text-secondary">
              Generated from your career data — Day {daysPlayed}
            </p>
          </div>
        </>
      )}
    </div>
  )
}
