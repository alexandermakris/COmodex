import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

const COMMODITY_LABELS = {
  CRUDE: 'Crude Oil',
  NATGAS: 'Natural Gas',
  GOLD: 'Gold',
  COPPER: 'Copper',
  WHEAT: 'Wheat',
}

const DIRECTION_CONFIG = {
  long:    { label: 'LONG developing',    color: '#68D391', bg: 'rgba(104,211,145,0.12)', border: 'rgba(104,211,145,0.30)' },
  short:   { label: 'SHORT developing',   color: '#FC8181', bg: 'rgba(252,129,129,0.12)', border: 'rgba(252,129,129,0.30)' },
  neutral: { label: 'NEUTRAL — wait',     color: '#EEB765', bg: 'rgba(238,183,101,0.12)',  border: 'rgba(238,183,101,0.30)' },
}

export default function MarketStoryline({ storyline, dayEntry, onDismiss }) {
  const [noteOpen, setNoteOpen] = useState(false)

  if (!storyline || !dayEntry) return null

  const totalDays = storyline.days.length
  const dayNum = dayEntry.day
  const progress = dayNum / totalDays
  const directionCfg = dayEntry.direction ? DIRECTION_CONFIG[dayEntry.direction] : null
  const commodityLabel = COMMODITY_LABELS[storyline.commodity] || storyline.commodity

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="card p-4"
      style={{ borderLeft: '3px solid #EEB765' }}
    >
      {/* Header row */}
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span
              className="text-micro font-semibold uppercase tracking-widest px-2 py-0.5 rounded"
              style={{ background: 'rgba(238,183,101,0.15)', color: '#EEB765' }}
            >
              {commodityLabel}
            </span>
            <span className="text-micro text-text-secondary">Storyline</span>
          </div>
          <div className="text-data font-semibold text-text-primary leading-tight">{storyline.title}</div>
        </div>
        {onDismiss && (
          <button
            onClick={onDismiss}
            className="text-text-secondary hover:text-text-primary text-micro ml-2 shrink-0"
            title="Dismiss"
          >
            ×
          </button>
        )}
      </div>

      {/* Progress bar */}
      <div className="mb-3">
        <div className="flex items-center justify-between mb-1">
          <span className="text-micro text-text-secondary">Day {dayNum} of {totalDays}</span>
          <span className="text-micro" style={{ color: '#EEB765' }}>{Math.round(progress * 100)}% complete</span>
        </div>
        <div
          className="h-1.5 rounded-full overflow-hidden"
          style={{ background: 'rgba(255,255,255,0.08)' }}
        >
          <motion.div
            className="h-full rounded-full"
            style={{ background: '#EEB765' }}
            initial={{ width: 0 }}
            animate={{ width: `${progress * 100}%` }}
            transition={{ duration: 0.6, ease: 'easeOut' }}
          />
        </div>
      </div>

      {/* Today's headline */}
      <div
        className="rounded p-3 mb-3"
        style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="text-micro uppercase tracking-widest text-text-secondary mb-1">Today's Headline</div>
        <p className="text-data text-text-primary leading-snug">{dayEntry.headline}</p>
      </div>

      {/* Hint */}
      <div className="flex items-start gap-2 mb-3">
        <span style={{ color: '#EEB765' }} className="text-micro mt-0.5 shrink-0">◆</span>
        <p className="text-micro text-text-secondary italic">{dayEntry.hint}</p>
      </div>

      {/* Directional signal badge */}
      {directionCfg && (
        <div
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-micro font-semibold mb-3"
          style={{
            background: directionCfg.bg,
            border: `1px solid ${directionCfg.border}`,
            color: directionCfg.color,
          }}
        >
          <span>⚡</span>
          <span>Signal: {directionCfg.label}</span>
        </div>
      )}

      {/* Educational note — collapsed by default */}
      <div>
        <button
          onClick={() => setNoteOpen(v => !v)}
          className="flex items-center gap-1.5 text-micro"
          style={{ color: '#EEB765', opacity: 0.8 }}
        >
          <span
            className="transition-transform duration-200"
            style={{ display: 'inline-block', transform: noteOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}
          >
            ▶
          </span>
          <span>{noteOpen ? 'Hide' : 'Learn'}: Market context</span>
        </button>
        <AnimatePresence>
          {noteOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="overflow-hidden"
            >
              <div
                className="mt-2 rounded p-3 text-micro text-text-secondary leading-relaxed"
                style={{ background: 'rgba(238,183,101,0.07)', border: '1px solid rgba(238,183,101,0.15)' }}
              >
                {storyline.educationalNote}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Got it button (optional) */}
      {onDismiss && (
        <div className="mt-3 flex justify-end">
          <button onClick={onDismiss} className="btn text-micro">Got it →</button>
        </div>
      )}
    </motion.div>
  )
}
