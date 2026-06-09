// ResearchNote.jsx — Weekly research note widget.
// Once per week the player writes a 2-sentence thesis for one commodity.
// At week end the game scores whether price moved in the predicted direction.

import React, { useState } from 'react'
import { useStore } from '../state/store.jsx'

const COMMODITY_IDS = ['CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']

// ─── Sub-components ───────────────────────────────────────────────────────────

function CommodityBtn({ id, selected, onClick }) {
  return (
    <button
      onClick={() => onClick(id)}
      className={`px-2 py-0.5 rounded text-micro border transition-all ${
        selected
          ? 'bg-gold/20 border-gold text-gold'
          : 'border-border text-text-secondary hover:border-gold hover:text-gold'
      }`}
    >
      {id}
    </button>
  )
}

function ResultBadge({ correct }) {
  if (correct === undefined || correct === null) return null
  return correct ? (
    <span
      className="text-micro font-semibold px-2 py-0.5 rounded"
      style={{ color: '#2E9D5A', backgroundColor: '#2E9D5A22', border: '1px solid #2E9D5A44' }}
    >
      ✓ Correct
    </span>
  ) : (
    <span
      className="text-micro font-semibold px-2 py-0.5 rounded"
      style={{ color: '#BE3A2B', backgroundColor: '#BE3A2B22', border: '1px solid #BE3A2B44' }}
    >
      ✗ Incorrect
    </span>
  )
}

function MiniResultRow({ note }) {
  const scored = note.scoredDay != null
  return (
    <div className="flex items-center justify-between py-1 border-b border-border last:border-0 gap-2">
      <span className="text-micro text-text-secondary w-14 shrink-0">{note.commodity}</span>
      <span className="text-micro text-text-secondary flex-1">Wk {note.weekIndex + 1}</span>
      {scored ? (
        note.correct
          ? <span className="text-micro text-profit font-semibold shrink-0">✓</span>
          : <span className="text-micro text-loss font-semibold shrink-0">✗</span>
      ) : (
        <span className="text-micro text-text-secondary italic shrink-0">pending</span>
      )}
    </div>
  )
}

function SubmittedView({ note, dayIndex }) {
  const scored    = note.scoredDay != null
  const daysLeft  = Math.max(0, 7 - (dayIndex - note.submittedDay))

  // Price change %
  let priceDeltaText = null
  if (scored && note.priceAtSubmit != null && note.priceAtScore != null) {
    const pct = ((note.priceAtScore - note.priceAtSubmit) / note.priceAtSubmit) * 100
    priceDeltaText = `${pct >= 0 ? '+' : ''}${pct.toFixed(1)}%`
  }

  return (
    <div className="bg-bg-secondary border border-border rounded-lg p-3 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-micro uppercase tracking-wider text-text-secondary">This Week's Note</span>
        {scored ? (
          <ResultBadge correct={note.correct} />
        ) : (
          <span className="text-micro text-gold">Scoring in {daysLeft}d</span>
        )}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="text-data font-semibold text-text-primary">{note.commodity}</span>
        <span className="text-micro text-text-secondary">Wk {note.weekIndex + 1}</span>
      </div>

      <p className="text-micro text-text-secondary italic leading-relaxed line-clamp-3">
        {note.text}
      </p>

      {scored && (
        <div className="pt-1 border-t border-border space-y-0.5">
          {priceDeltaText && (
            <div className="text-micro text-text-secondary">
              Price moved{' '}
              <span className="mono text-data">{priceDeltaText}</span>
              {' '}— your note was{' '}
              <span className={note.correct ? 'text-profit' : 'text-loss'}>
                {note.correct ? 'right' : 'wrong'}
              </span>.
            </div>
          )}
          {note.correct && (
            <div className="text-micro" style={{ color: '#2E9D5A' }}>
              +1 knowledge
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Main component ───────────────────────────────────────────────────────────

export default function ResearchNote() {
  const { state, dispatch } = useStore()

  const dayIndex     = state.dayIndex ?? 0
  const weekIndex    = Math.floor(dayIndex / 7)
  const prices       = state.prices || {}
  const notes        = state.researchNotes || []

  const thisWeekNote = notes.find(n => n.weekIndex === weekIndex)

  // Form state
  const [commodity, setCommodity] = useState(COMMODITY_IDS[0])
  const [text,      setText]      = useState('')

  const canSubmit = text.trim().length >= 20 && commodity

  function handleSubmit() {
    if (!canSubmit) return
    dispatch({
      type:         'SUBMIT_RESEARCH_NOTE',
      commodity,
      text:         text.trim(),
      weekIndex,
      priceAtSubmit: prices[commodity] ?? null,
      dayIndex,
    })
    setText('')
  }

  // Last 4 results (excluding current week, most recent first)
  const history = [...notes]
    .filter(n => n.weekIndex !== weekIndex)
    .sort((a, b) => b.weekIndex - a.weekIndex)
    .slice(0, 4)

  return (
    <div className="card p-3 space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-micro uppercase tracking-widest text-text-secondary font-semibold">
          Weekly Research Note
        </span>
        {history.length > 0 && (() => {
          const scored  = history.filter(n => n.scoredDay != null)
          const correct = scored.filter(n => n.correct).length
          const pct     = scored.length > 0 ? Math.round((correct / scored.length) * 100) : null
          const color   = pct == null ? '#586A5B' : pct >= 60 ? '#2E9D5A' : pct >= 40 ? '#F6E05E' : '#BE3A2B'
          return pct != null ? (
            <span
              className="text-micro font-semibold px-2 py-0.5 rounded"
              style={{ color, backgroundColor: color + '22', border: `1px solid ${color}44` }}
            >
              {correct}/{scored.length} · {pct}%
            </span>
          ) : null
        })()}
      </div>

      {/* Current week — submitted view */}
      {thisWeekNote && (
        <SubmittedView note={thisWeekNote} dayIndex={dayIndex} />
      )}

      {/* Form — only when not yet submitted this week */}
      {!thisWeekNote && (
        <div className="bg-bg-secondary border border-border rounded-lg p-3 space-y-3">
          <div className="text-micro uppercase tracking-wider text-gold font-semibold">
            File this week's note
          </div>

          {/* Commodity selector */}
          <div className="space-y-1">
            <div className="text-micro text-text-secondary">Commodity</div>
            <div className="flex flex-wrap gap-1">
              {COMMODITY_IDS.map(id => (
                <CommodityBtn
                  key={id}
                  id={id}
                  selected={commodity === id}
                  onClick={setCommodity}
                />
              ))}
            </div>
          </div>

          {/* Price reference */}
          {prices[commodity] != null && (
            <div className="text-micro text-text-secondary">
              Current:{' '}
              <span className="mono text-data">${prices[commodity].toFixed(2)}</span>
            </div>
          )}

          {/* Thesis textarea */}
          <div className="space-y-1">
            <div className="text-micro text-text-secondary">Thesis</div>
            <textarea
              rows={3}
              value={text}
              onChange={e => setText(e.target.value)}
              placeholder="Write your thesis for this commodity (2 sentences)..."
              className="w-full bg-bg-primary border border-border rounded-lg px-3 py-2 text-micro text-text-primary placeholder-text-secondary resize-none focus:outline-none focus:border-gold transition-colors"
            />
            <div className={`text-micro text-right ${text.trim().length >= 20 ? 'text-profit' : 'text-text-secondary'}`}>
              {text.trim().length} chars
            </div>
          </div>

          <button
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="btn-primary text-micro w-full disabled:opacity-40 disabled:cursor-not-allowed"
          >
            File note →
          </button>
        </div>
      )}

      {/* Last 4 results */}
      {history.length > 0 && (
        <div className="space-y-0.5">
          <div className="text-micro uppercase tracking-wider text-text-secondary font-semibold pb-1">
            Recent Notes
          </div>
          {history.map((n, i) => (
            <MiniResultRow key={i} note={n} />
          ))}
        </div>
      )}
    </div>
  )
}
