// CareerHub.jsx
// Second-level menu accessed from "Career Mode" on the main menu.
// Shows the player's career saves — 3 most-recently-opened on screen,
// the rest behind a "See all" expansion. No competitive surface here
// (Leagues moved to Online Competitive Mode).

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { listSlots, deleteSlot, MAX_CAREER_SLOTS } from '../state/store.jsx'
import { fmtUSD } from '../utils/format.js'
import CharacterAvatar from './shared/CharacterAvatar.jsx'
import {
  gold, surface, text as ink, status as st, type as type_, cls, motion as mo,
} from '../styles/tokens.js'

function formatTimeAgo(timestamp) {
  if (!timestamp) return null
  const diff = Date.now() - timestamp
  const mins = Math.floor(diff / (1000 * 60))
  const hours = Math.floor(diff / (1000 * 60 * 60))
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  if (days > 1) return `${days} days ago`
  if (days === 1) return 'Yesterday'
  if (hours >= 1) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  if (mins >= 1) return mins === 1 ? '1 min ago' : `${mins} mins ago`
  return 'Just now'
}

// ─── Per-slot card ─────────────────────────────────────────────────────────

function SlotCard({ slot, index, onLoad, onNew, onCustomize, onDelete, isPrimary }) {
  const filled = !!slot
  const pnl = slot?.pnl ?? 0
  const pnlGood = pnl >= 0

  if (!filled) {
    return (
      <motion.div
        whileHover={{ y: -2 }}
        transition={{ type: 'spring', stiffness: 320, damping: 22 }}
        className="rounded-2xl p-5 flex flex-col gap-3"
        style={{
          background: surface.raised,
          border: `1px dashed ${surface.borderHi}`,
          minHeight: isPrimary ? 200 : 168,
        }}
      >
        <div className="text-[11px] font-medium" style={{ color: ink.faint, letterSpacing: '0.04em' }}>
          Slot {index + 1} · Empty
        </div>
        <div
          className="italic flex-1"
          style={{ color: ink.muted, fontFamily: type_.serif, fontSize: 14, lineHeight: 1.5 }}
        >
          A fresh start. Sign in with a new identity, pick a city, take the desk.
        </div>
        <div className="flex flex-col gap-1.5">
          <button
            onClick={() => onNew(index)}
            className={cls.ctaPrimary}
            style={{ paddingTop: 11, paddingBottom: 11, fontSize: 14 }}
          >
            Start a new career
          </button>
          {onCustomize && (
            <button
              onClick={() => onCustomize(index)}
              className="text-[12px] transition-colors text-center py-1"
              style={{ color: ink.faint }}
              onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
              onMouseLeave={e => (e.currentTarget.style.color = ink.faint)}
            >
              Customise run →
            </button>
          )}
        </div>
      </motion.div>
    )
  }

  return (
    <motion.div
      whileHover={{ y: -3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 22 }}
      className="rounded-2xl p-5 flex flex-col gap-2 transition-colors duration-200"
      style={{
        background: surface.raised,
        border: `1px solid ${surface.borderHi}`,
        minHeight: isPrimary ? 200 : 168,
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
      onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
    >
      <div className="flex items-center justify-between">
        <div className="text-[11px] font-medium" style={{ color: gold.warm, letterSpacing: '0.06em' }}>
          Slot {index + 1}
        </div>
        {slot.lastPlayed && (
          <div className="text-[11px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
            {formatTimeAgo(slot.lastPlayed)}
          </div>
        )}
      </div>
      <div
        className="truncate"
        style={{
          color: ink.hi,
          fontFamily: type_.serif,
          fontSize: isPrimary ? 22 : 18,
          fontWeight: 500,
          letterSpacing: '-0.01em',
          lineHeight: 1.15,
        }}
      >
        {slot.name}
      </div>
      <div className="text-[12px]" style={{ color: ink.muted }}>
        {slot.cityId} · <span className="capitalize">{slot.rank}</span>
      </div>
      <div className="flex items-baseline justify-between mt-1">
        <div className="text-[12px] tabular-nums" style={{ color: ink.faint, fontFamily: type_.mono }}>
          Day {slot.daysPlayed}
        </div>
        <div
          className="tabular-nums"
          style={{
            color: pnlGood ? st.profit : st.loss,
            fontFamily: type_.mono,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          {fmtUSD(pnl, { sign: true, decimals: 0 })}
        </div>
      </div>
      <div className="flex-1" />
      <div className="flex gap-2 mt-3">
        <button
          onClick={() => onLoad(index)}
          className={cls.ctaPrimary + ' flex-1'}
          style={{ fontSize: 13, paddingTop: 10, paddingBottom: 10 }}
        >
          Resume →
        </button>
        <button
          onClick={() => {
            if (confirm(`Delete "${slot.name}"? This can't be undone.`)) {
              onDelete(index)
            }
          }}
          className="px-3 py-2 rounded-full text-[12px] transition-colors"
          style={{
            background: 'transparent',
            color: ink.faint,
            border: `1px solid ${surface.borderHi}`,
          }}
          onMouseEnter={e => {
            e.currentTarget.style.color = st.loss
            e.currentTarget.style.borderColor = st.loss
          }}
          onMouseLeave={e => {
            e.currentTarget.style.color = ink.faint
            e.currentTarget.style.borderColor = surface.borderHi
          }}
          title="Delete save"
        >
          Delete
        </button>
      </div>
    </motion.div>
  )
}

// ─── Hub ───────────────────────────────────────────────────────────────────

export default function CareerHub({
  profile,
  onBack,
  onNewCareer,     // (slotIndex) => void  — quick-start, sensible defaults
  onCustomCareer,  // (slotIndex) => void  — opens RunSetup
  onLoadSlot,      // (slotIndex) => void
}) {
  const [slots, setSlots] = useState(() => listSlots())
  const [showAll, setShowAll] = useState(false)

  // Refresh slots after a delete (no full page reload).
  function handleDelete(i) {
    deleteSlot(i)
    setSlots(listSlots())
  }

  // Sort slots by recency. First empty slot = pinned at the top of empties.
  const { primary, rest, firstEmpty } = useMemo(() => {
    const indexed = slots.map((s, i) => ({ s, i }))
    const filled = indexed.filter(x => x.s).sort((a, b) => (b.s.lastPlayed || 0) - (a.s.lastPlayed || 0))
    const empty = indexed.filter(x => !x.s)
    const firstEmptyIdx = empty.length > 0 ? empty[0].i : null

    // Build "primary 3": most-recent fills + a single fresh-start tile if room.
    const prim = []
    for (const x of filled) {
      if (prim.length >= 3) break
      prim.push(x)
    }
    // Pad with an empty tile if we have fewer than 3 fills, so there's always
    // a visible "start new" option on screen.
    if (prim.length < 3 && empty.length > 0) {
      prim.push(empty[0])
    }
    // The rest of the saves go behind "See all".
    const restItems = indexed
      .filter(x => !prim.some(p => p.i === x.i))
      .sort((a, b) => {
        // Filled first (by recency), then empties (by index)
        if (a.s && !b.s) return -1
        if (!a.s && b.s) return 1
        if (a.s && b.s) return (b.s.lastPlayed || 0) - (a.s.lastPlayed || 0)
        return a.i - b.i
      })

    return { primary: prim, rest: restItems, firstEmpty: firstEmptyIdx }
  }, [slots])

  const totalFilled = slots.filter(Boolean).length

  return (
    <div className={cls.page + ' px-5 sm:px-8 py-8 sm:py-12'}>
      <div className="max-w-5xl mx-auto">
        {/* Top bar */}
        <div className="flex items-center justify-between mb-10">
          <motion.button
            onClick={onBack}
            whileHover={{ x: -3 }}
            className="text-[14px] font-medium flex items-center gap-2"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
          >
            <span>←</span> Main menu
          </motion.button>
          {profile && (
            <div className="flex items-center gap-2.5">
              {profile.appearance ? (
                <CharacterAvatar appearance={profile.appearance} style={profile.style} size={36} />
              ) : (
                <div
                  className="w-9 h-9 rounded-full flex items-center justify-center"
                  style={{
                    background: surface.deep,
                    border: `1px solid ${gold.edge}`,
                    color: gold.base,
                    fontFamily: type_.serif,
                    fontSize: 12,
                  }}
                >
                  {(profile.name || '·').slice(0, 2).toUpperCase()}
                </div>
              )}
              <div className="text-[12px] hidden sm:block" style={{ color: ink.muted }}>
                {profile.name}
              </div>
            </div>
          )}
        </div>

        {/* Hero */}
        <motion.header {...mo.fadeUp} className="text-center mb-12">
          <div className={cls.ceremonialLabel + ' mb-3'}>COmodex</div>
          <h1
            className="mb-3"
            style={{
              color: ink.hi,
              fontFamily: type_.serif,
              fontSize: 'clamp(2.4rem, 6vw, 3.4rem)',
              fontWeight: 500,
              lineHeight: 1.05,
              letterSpacing: '-0.02em',
            }}
          >
            Career Mode
          </h1>
          <p
            className="max-w-lg mx-auto"
            style={{ color: ink.body, fontSize: 15, lineHeight: 1.55 }}
          >
            Build a long-form trader life. One job, one city, one decade of
            decisions. Up to {MAX_CAREER_SLOTS} careers in parallel — the
            three most recent live here on the home page.
          </p>
        </motion.header>

        {/* Your career section */}
        <section className="mb-10">
          <div className="flex items-baseline justify-between mb-5">
            <h2
              style={{
                color: ink.hi,
                fontFamily: type_.serif,
                fontSize: 22,
                fontWeight: 500,
              }}
            >
              Your career
            </h2>
            <div className="text-[12px]" style={{ color: ink.faint }}>
              {totalFilled} / {MAX_CAREER_SLOTS} saved
            </div>
          </div>

          {/* Primary 3 slots */}
          <motion.div
            initial="hidden"
            animate="visible"
            variants={{
              hidden: {},
              visible: { transition: { staggerChildren: 0.06 } },
            }}
            className="grid grid-cols-1 md:grid-cols-3 gap-4"
          >
            {primary.map(({ s, i }) => (
              <motion.div
                key={i}
                variants={{
                  hidden: { opacity: 0, y: 12 },
                  visible: { opacity: 1, y: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } },
                }}
              >
                <SlotCard
                  slot={s}
                  index={i}
                  isPrimary={true}
                  onLoad={onLoadSlot}
                  onNew={onNewCareer}
                  onCustomize={onCustomCareer}
                  onDelete={handleDelete}
                />
              </motion.div>
            ))}
          </motion.div>

          {/* See all toggle — only if there's more to show */}
          {rest.length > 0 && (
            <div className="mt-6 text-center">
              <button
                onClick={() => setShowAll(v => !v)}
                className="text-[13px] font-medium transition-colors inline-flex items-center gap-1.5"
                style={{ color: gold.warm }}
                onMouseEnter={e => (e.currentTarget.style.color = gold.bright)}
                onMouseLeave={e => (e.currentTarget.style.color = gold.warm)}
              >
                {showAll
                  ? `Hide ${rest.length} more`
                  : `See all ${MAX_CAREER_SLOTS} slots (${rest.filter(x => x.s).length} more saved, ${rest.filter(x => !x.s).length} empty)`}
                <span>{showAll ? '▴' : '▾'}</span>
              </button>
            </div>
          )}

          {/* Expanded grid */}
          <AnimatePresence>
            {showAll && rest.length > 0 && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.3 }}
                className="overflow-hidden"
              >
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6 pt-6" style={{ borderTop: `1px solid ${surface.border}` }}>
                  {rest.map(({ s, i }) => (
                    <SlotCard
                      key={i}
                      slot={s}
                      index={i}
                      isPrimary={false}
                      onLoad={onLoadSlot}
                      onNew={onNewCareer}
                      onCustomize={onCustomCareer}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom "Start new" CTA — only if all 10 are filled (rare) or no empties visible */}
          {totalFilled >= MAX_CAREER_SLOTS && (
            <div
              className="mt-6 text-center py-4 px-5 rounded-2xl"
              style={{
                background: surface.raised,
                border: `1px dashed ${surface.borderHi}`,
                color: ink.muted,
                fontSize: 13,
                fontStyle: 'italic',
                fontFamily: type_.serif,
              }}
            >
              All {MAX_CAREER_SLOTS} slots filled. Delete an existing save to
              start another career.
            </div>
          )}
        </section>
      </div>
    </div>
  )
}
