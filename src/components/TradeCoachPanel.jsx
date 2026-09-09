// TradeCoachPanel — coaching overlay shown after a trade closes.
// Props: { flash, onClose }
// flash: { pnl, commodityId, direction, move, holdDays, stopLoss, reasoning, sizePct }

import React from 'react'
import { COMMODITIES } from '../engine/commodities.js'

function generatePoints(flash) {
  const points = []
  const holdDays = flash.holdDays ?? 0
  const sizePct = flash.sizePct ?? 0

  // Hold time analysis
  if (flash.pnl > 0 && holdDays > 20) {
    points.push({
      label: 'Patience paid',
      text: `You held a winning position for ${holdDays} days. That's discipline. Most traders exit winners too early.`
    })
  } else if (flash.pnl > 0 && holdDays < 3) {
    points.push({
      label: 'Consider your exits',
      text: `This winner closed quickly (${holdDays} days). Was this the right exit, or could the thesis have run further? Review the variable state at close.`
    })
  }
  if (flash.pnl < 0 && holdDays > 14) {
    points.push({
      label: 'Watch hold times on losers',
      text: `This losing trade was held ${holdDays} days. Long hold times on losses often signal anchoring — holding because of your entry price rather than current thesis.`
    })
  }

  // Stop-loss
  if (!flash.stopLoss) {
    points.push({
      label: 'No stop-loss',
      text: 'This trade had no stop-loss. Even with a small position, defining your maximum loss before entry is non-negotiable for professional risk management.'
    })
  } else if (flash.pnl < 0 && flash.stopLoss) {
    points.push({
      label: 'Stop-loss worked',
      text: 'Your stop-loss limited the damage. This is exactly what stops are for — protecting capital so you can trade another day.'
    })
  }

  // Reasoning quality
  if ((!flash.reasoning || flash.reasoning.length < 40) && flash.pnl < 0) {
    points.push({
      label: 'Build your thesis',
      text: "This trade had limited written reasoning. When trades go wrong, a clear written thesis helps you distinguish 'I was wrong' from 'the thesis is still valid'."
    })
  }

  // Size relative to outcome
  if (Math.abs(flash.pnl) > 1000 && sizePct > 20) {
    if (flash.pnl > 0) {
      points.push({
        label: 'Sizing conviction',
        text: `A large position (${sizePct}%) paid off. When your conviction is high and supported by research, appropriate sizing amplifies good decisions.`
      })
    } else {
      points.push({
        label: 'Size and risk',
        text: `A large position (${sizePct}%) went against you. Large positions require correspondingly strong thesis and tight risk management.`
      })
    }
  }

  // Always show one general process point
  points.push({
    label: 'The question to ask',
    text: flash.pnl > 0
      ? "Was this profit from a good process, or from luck? If you couldn't explain your thesis clearly before entering, it may be luck."
      : "Was the thesis wrong, or was the timing wrong? A trade can lose money but still reflect good process. What would you do differently?"
  })

  return points
}

export default function TradeCoachPanel({ flash, onClose }) {
  if (!flash) return null
  const c = COMMODITIES[flash.commodityId]
  const positive = flash.pnl >= 0
  const points = generatePoints(flash)

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-end px-4 py-4 pointer-events-none">
      <div
        className="card w-full max-w-md p-5 space-y-4 pointer-events-auto"
        style={{ boxShadow: '0 0 40px rgba(0,0,0,0.6)', maxHeight: '90vh', overflowY: 'auto' }}
      >
        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <div className="text-data font-semibold text-text-primary">📋 Trade Coaching</div>
            <div className="text-micro text-text-secondary mt-0.5">
              {c && <span style={{ color: c.colour }}>{c.symbol}</span>}
              <span className="mx-1">·</span>
              <span className={positive ? 'text-profit' : 'text-loss'}>
                {flash.direction?.toUpperCase()}
              </span>
              {flash.holdDays != null && (
                <span className="ml-2 text-text-secondary">· {flash.holdDays}d held</span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-text-secondary hover:text-text-primary text-lg leading-none ml-2"
            aria-label="Close coaching"
          >
            ✕
          </button>
        </div>

        {/* Divider */}
        <div className="border-t border-border" />

        {/* Coaching points */}
        <div className="space-y-3">
          {points.map((pt, i) => (
            <div key={i} className="space-y-1">
              <span className="chip border-border text-text-secondary text-micro">{pt.label}</span>
              <p className="text-micro text-text-secondary leading-relaxed pl-1">{pt.text}</p>
            </div>
          ))}
        </div>

        {/* Footer note */}
        <div className="border-t border-border pt-3">
          <p className="text-micro text-text-secondary italic">
            Your closed trades are the record — read them back in Record → Archive.
          </p>
        </div>
      </div>
    </div>
  )
}
