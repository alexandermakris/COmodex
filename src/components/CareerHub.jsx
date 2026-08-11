// CareerHub.jsx — the doorway into Career Mode.
//
// Home → Career Mode → Hub (choose a save) → into the career.
//
// This screen answers exactly one question: WHICH CAREER? It deliberately
// does not show This Week / Current Objectives / Career Standing /
// Portfolio Pulse the way it used to. Those are per-save career state,
// and showing one save's internals on the screen whose job is to pick
// between saves was a category error — you were reading the most recent
// career's dashboard while being asked to choose a different one. All of
// that content already lives inside a running career (Weekly Review,
// Career, Record), which is the only place it can be accurate.
//
// It is also deliberately themed apart from the game. Career Mode proper
// is a near-black trading floor with cinematic photography; the Hub is a
// cooler, flatter, roomier menu surface with no hero art and no in-game
// chrome, so you can always tell at a glance that you are outside a
// career rather than inside one.
//
// (This supersedes design/references/01_Career_Hub.png, which drew the
// hub as a career dashboard.)

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { RefIcon, BarsGlyph, ref } from './shared/RefKit.jsx'
import { NavDrawer } from './TopBar.jsx'
import { sfx } from '../utils/sound.js'
import { listSlots, deleteSlot, MAX_CAREER_SLOTS } from '../state/store.jsx'
import { rankById } from '../engine/ranks.js'
import { CITIES } from '../data/cities.js'
import { motion as mo } from '../styles/tokens.js'

const TRADING_DAYS_PER_YEAR = 252

// Hub palette — intentionally cooler and lighter than the game's #050B13
// so this screen never gets mistaken for being inside a career.
const hub = {
  bg: 'linear-gradient(180deg, #0C141C 0%, #080E14 100%)',
  card: 'rgba(255,255,255,0.035)',
  cardHover: 'rgba(255,255,255,0.055)',
  border: 'rgba(255,255,255,0.09)',
  borderHi: 'rgba(238,183,101,0.45)',
  ink: '#F4F3F1',
  body: '#B9B8B6',
  faint: '#7E8288',
  rule: 'rgba(255,255,255,0.07)',
  green: '#52BD82',
  red: '#E0564C',
}

function timeAgo(ts) {
  if (!ts) return null
  const mins = Math.floor((Date.now() - ts) / 60_000)
  const hours = Math.floor(mins / 60)
  const days = Math.floor(hours / 24)
  if (days > 1) return `${days} days ago`
  if (days === 1) return 'Yesterday'
  if (hours >= 1) return hours === 1 ? '1 hour ago' : `${hours} hours ago`
  if (mins >= 1) return mins === 1 ? '1 min ago' : `${mins} mins ago`
  return 'Just now'
}

function SlotCard({ slot, index, mostRecent, onLoad, onNew, onCustomise, onDelete }) {
  const [confirming, setConfirming] = useState(false)

  if (!slot) {
    return (
      <motion.div {...mo.fadeUp} className="rounded-2xl flex flex-col"
        style={{ background: 'transparent', border: `1px dashed ${hub.border}`, padding: 22, minHeight: 208 }}>
        <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.12em', color: hub.faint }}>
          SLOT {index + 1} · EMPTY
        </div>
        <div className="flex-1" style={{ marginTop: 12, fontFamily: ref.serif, fontStyle: 'italic', fontSize: 15, color: hub.faint, lineHeight: 1.5 }}>
          A fresh start. New identity, new city, new desk.
        </div>
        <button onClick={() => { sfx.click(); onNew(index) }}
          className="transition-colors"
          style={{ marginTop: 16, padding: '11px 0', borderRadius: 9, border: `1.5px solid ${ref.gold}`, color: ref.gold, fontFamily: ref.serif, fontSize: 15, fontWeight: 500 }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(238,183,101,0.08)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
          Start a new career
        </button>
        {onCustomise && (
          <button onClick={() => { sfx.click(); onCustomise(index) }}
            className="transition-colors"
            style={{ marginTop: 9, fontSize: 13, color: hub.faint }}
            onMouseEnter={e => (e.currentTarget.style.color = ref.gold)}
            onMouseLeave={e => (e.currentTarget.style.color = hub.faint)}>
            Customise run →
          </button>
        )}
      </motion.div>
    )
  }

  const rank = rankById(slot.rank)
  const city = CITIES[slot.cityId]
  const year = Math.floor((slot.daysPlayed || 0) / TRADING_DAYS_PER_YEAR) + 1
  const pnl = slot.pnl ?? 0

  return (
    <motion.div {...mo.fadeUp} className="rounded-2xl flex flex-col transition-colors"
      style={{ background: hub.card, border: `1px solid ${mostRecent ? hub.borderHi : hub.border}`, padding: 22, minHeight: 208 }}
      onMouseEnter={e => (e.currentTarget.style.background = hub.cardHover)}
      onMouseLeave={e => (e.currentTarget.style.background = hub.card)}>
      <div className="flex items-center justify-between">
        <span style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.12em', color: mostRecent ? ref.gold : hub.faint }}>
          {mostRecent ? 'MOST RECENT' : `SLOT ${index + 1}`}
        </span>
        <span style={{ fontSize: 11.5, color: hub.faint }}>{timeAgo(slot.lastPlayed)}</span>
      </div>

      <div className="truncate" style={{ marginTop: 12, fontFamily: ref.serif, fontSize: 24, fontWeight: 500, color: hub.ink, lineHeight: 1.15 }}>
        {slot.name || 'Unnamed trader'}
      </div>
      <div style={{ marginTop: 6, fontSize: 13.5, color: hub.body }}>
        {city?.name || slot.cityId} · {rank?.label || slot.rank}
      </div>

      <div className="flex-1" />

      <div className="flex items-baseline justify-between" style={{ marginTop: 16, paddingTop: 14, borderTop: `1px solid ${hub.rule}` }}>
        <span style={{ fontSize: 12.5, color: hub.faint }}>Year {year} · Day {slot.daysPlayed ?? 0}</span>
        <span style={{ fontSize: 14, fontWeight: 600, color: pnl >= 0 ? hub.green : hub.red, fontVariantNumeric: 'tabular-nums' }}>
          {pnl >= 0 ? '+' : '−'}${Math.round(Math.abs(pnl)).toLocaleString('en-US')}
        </span>
      </div>

      <div className="flex" style={{ gap: 9, marginTop: 14 }}>
        <button onClick={() => { sfx.click(); onLoad(index) }}
          className="flex-1 transition-colors"
          style={{ padding: '10px 0', borderRadius: 9, border: `1.5px solid ${ref.gold}`, color: ref.gold, fontFamily: ref.serif, fontSize: 15, fontWeight: 500 }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(238,183,101,0.10)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
          Resume →
        </button>
        <button
          onClick={() => { sfx.click(); if (confirming) { onDelete(index); setConfirming(false) } else setConfirming(true) }}
          onBlur={() => setConfirming(false)}
          className="transition-colors"
          style={{ padding: '10px 13px', borderRadius: 9, fontSize: 12.5, color: confirming ? hub.red : hub.faint, border: `1px solid ${confirming ? hub.red : hub.border}` }}
          title={confirming ? 'Click again to confirm' : 'Delete this save'}>
          {confirming ? 'Sure?' : 'Delete'}
        </button>
      </div>
    </motion.div>
  )
}

export default function CareerHub({
  profile,
  onBack,
  onNewCareer,     // (slotIndex) => void
  onCustomCareer,  // (slotIndex) => void
  onLoadSlot,      // (slotIndex, route?) => void
  onMode,          // (viewKey) => void — 'online-competitive' | 'competitions'
  onMail,
  onProfile,
}) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [slots, setSlots] = useState(() => listSlots())

  const handleDelete = (i) => { deleteSlot(i); setSlots(listSlots()) }

  const filledCount = slots.filter(Boolean).length
  const mostRecentSlot = useMemo(() => {
    const filled = slots.map((s, i) => ({ s, i })).filter(x => x.s)
    if (!filled.length) return -1
    return filled.reduce((a, b) => ((b.s.lastPlayed || 0) > (a.s.lastPlayed || 0) ? b : a)).i
  }, [slots])

  const initials = (profile?.name || 'T').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()

  return (
    <div className="min-h-screen" style={{ background: hub.bg }}>
      {menuOpen && (
        <NavDrawer current="hub" onExit={onBack} onMode={onMode} onClose={() => setMenuOpen(false)} />
      )}

      <div className="mx-auto w-full" style={{ maxWidth: 1240, padding: '0 32px' }}>

        {/* ── Header ──────────────────────────────────────────────────── */}
        <header className="flex items-center" style={{ height: 88 }}>
          <button onClick={() => { sfx.click(); setMenuOpen(true) }} title="Menu"
            className="flex flex-col" style={{ gap: 5.5, padding: 6, margin: -6 }}>
            {[0, 1, 2].map(i => <span key={i} style={{ width: 22, height: 2, background: hub.body, borderRadius: 1 }} />)}
          </button>

          <span className="flex items-center" style={{ gap: 12, marginLeft: 24 }}>
            <BarsGlyph height={26} color="#DCA358" />
            <span style={{ fontFamily: ref.serif, color: hub.ink, fontSize: 17, fontWeight: 600, letterSpacing: '0.09em' }}>
              COMMODEX
            </span>
          </span>

          <div className="flex-1" />

          <div className="flex items-center" style={{ gap: 22 }}>
            <button onClick={() => { sfx.click(); onBack && onBack() }} title="Home"
              className="transition-colors" style={{ color: hub.body }}
              onMouseEnter={e => (e.currentTarget.style.color = hub.ink)}
              onMouseLeave={e => (e.currentTarget.style.color = hub.body)}>
              <RefIcon name="home" size={22} stroke={1.5} />
            </button>
            <button onClick={() => { sfx.click(); onMail && onMail() }} title="Notifications"
              className="relative transition-colors" style={{ color: hub.body }}
              onMouseEnter={e => (e.currentTarget.style.color = hub.ink)}
              onMouseLeave={e => (e.currentTarget.style.color = hub.body)}>
              <RefIcon name="bell" size={23} stroke={1.5} />
              <span className="absolute rounded-full" style={{ top: -1, right: -2, width: 7, height: 7, background: ref.gold }} />
            </button>
            <button onClick={() => { sfx.click(); onProfile && onProfile() }} title="Your profile"
              className="rounded-full flex items-center justify-center transition-colors"
              style={{ width: 38, height: 38, border: `1px solid ${ref.goldDim}` }}
              onMouseEnter={e => (e.currentTarget.style.borderColor = ref.gold)}
              onMouseLeave={e => (e.currentTarget.style.borderColor = ref.goldDim)}>
              <span style={{ fontFamily: ref.serif, fontWeight: 600, fontSize: 16, color: ref.gold, lineHeight: 1 }}>{initials}</span>
            </button>
          </div>
        </header>

        {/* ── Title ───────────────────────────────────────────────────── */}
        <motion.div {...mo.fadeUp} style={{ paddingTop: 44, paddingBottom: 38 }}>
          <div style={{ fontSize: 12.5, fontWeight: 600, letterSpacing: '0.14em', textTransform: 'uppercase', color: ref.gold }}>
            Career Mode
          </div>
          <h1 style={{ marginTop: 14, fontFamily: ref.serif, fontSize: 46, fontWeight: 600, color: hub.ink, lineHeight: 1.05 }}>
            Choose your career
          </h1>
          <p style={{ marginTop: 12, fontSize: 16, color: hub.body, maxWidth: 560, lineHeight: 1.5 }}>
            Resume where you left off, or take a new seat on the desk. Everything about a
            career — your book, objectives and standing — lives inside it.
          </p>
        </motion.div>

        {/* ── Saves ───────────────────────────────────────────────────── */}
        <div className="flex items-baseline justify-between" style={{ marginBottom: 18 }}>
          <h2 style={{ fontFamily: ref.serif, fontSize: 20, fontWeight: 500, color: hub.ink }}>Your careers</h2>
          <span style={{ fontSize: 12.5, color: hub.faint }}>{filledCount} of {MAX_CAREER_SLOTS} slots used</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" style={{ gap: 18, paddingBottom: 56 }}>
          {slots.map((s, i) => (
            <SlotCard
              key={i}
              slot={s}
              index={i}
              mostRecent={i === mostRecentSlot}
              onLoad={onLoadSlot}
              onNew={onNewCareer}
              onCustomise={onCustomCareer}
              onDelete={handleDelete}
            />
          ))}
        </div>

        {/* ── Footer ──────────────────────────────────────────────────── */}
        <footer className="flex items-center" style={{ marginTop: 8, paddingBottom: 56 }}>
          <span className="flex-1" style={{ height: 1, background: hub.rule }} />
          <span className="flex items-center justify-center" style={{ height: 16, overflow: 'visible', margin: '0 22px' }}>
            <BarsGlyph height={18} />
          </span>
          <span style={{ fontSize: 14.5, color: hub.faint, lineHeight: 1, marginRight: 22 }}>
            All markets. Real data. Real decisions.
          </span>
          <span className="flex-1" style={{ height: 1, background: hub.rule }} />
        </footer>
      </div>
    </div>
  )
}
