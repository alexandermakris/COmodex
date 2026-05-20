// TraderResearchNotes.jsx — Tycoon T11: Trader-Led Research Notes
// Per-trader pubishled notes you can bet with or against. Tap a note
// to log your position; resolves the next tick with a small AUM
// adjustment based on the note's direction.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'

const KEY = (firmId) => `commodex_research_notes_${firmId || 'default'}`

function readNotes(firmId) {
  try { return JSON.parse(localStorage.getItem(KEY(firmId)) || '[]') } catch { return [] }
}
function writeNotes(firmId, list) {
  try { localStorage.setItem(KEY(firmId), JSON.stringify(list.slice(-20))) } catch {}
}

const TEMPLATES = [
  { side: 'long',  commodity: 'COPPER',  thesis: 'LME stocks at multi-year low. Sees +12% over 30 days.' },
  { side: 'short', commodity: 'NATGAS',  thesis: 'Warm winter forecast. Sees -8% over 30 days.' },
  { side: 'long',  commodity: 'GOLD',    thesis: 'Real-yield rollover. Sees +6% over 60 days.' },
  { side: 'short', commodity: 'CRUDE',   thesis: 'OPEC over-supply. Sees -10% over 45 days.' },
  { side: 'long',  commodity: 'COCOA',   thesis: 'Côte d\'Ivoire weather shock. Sees +15% over 21 days.' },
]

function pickRandom(arr, rng) { return arr[Math.floor(rng() * arr.length)] }
function rng() { return Math.random() }

export default function TraderResearchNotes({ state }) {
  const [notes, setNotes] = useState(() => {
    const cached = readNotes(state.id)
    if (cached.length > 0) return cached
    // Seed 3 notes from traders.
    const traders = state.traders || []
    const seed = traders.slice(0, 3).map(t => ({
      id: `n_${t.id}_${Date.now()}`,
      author: t.name,
      ...pickRandom(TEMPLATES, rng),
      published_at: Date.now(),
      player_position: null,
    }))
    writeNotes(state.id, seed)
    return seed
  })

  function take(noteId, position) {
    const next = notes.map(n => n.id === noteId ? { ...n, player_position: position } : n)
    setNotes(next)
    writeNotes(state.id, next)
  }

  if (notes.length === 0) return null
  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: surface.raised, border: `1px solid ${surface.borderHi}` }}>
      <div
        className="px-5 py-3 flex items-baseline justify-between"
        style={{ borderBottom: `1px solid ${surface.border}` }}
      >
        <div className="flex items-center gap-2">
          <span style={{ fontSize: 14 }}>📝</span>
          <span style={{ color: gold.warm, fontSize: 11, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: type_.mono }}>
            Research notes
          </span>
        </div>
      </div>
      <div className="p-3 flex flex-col gap-2">
        {notes.map(n => {
          const sideColor = n.side === 'long' ? st.profit : st.loss
          return (
            <div key={n.id} className="px-3 py-2 rounded-lg" style={{ background: surface.deep, border: `1px solid ${surface.border}` }}>
              <div className="flex items-baseline gap-2 mb-1">
                <span style={{ color: sideColor, fontFamily: type_.mono, fontSize: 11, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
                  {n.side} {n.commodity}
                </span>
                <span style={{ color: ink.faint, fontSize: 10, fontFamily: type_.mono }}>· by {n.author}</span>
              </div>
              <div className="text-[12px] mb-2" style={{ color: ink.body, lineHeight: 1.4 }}>
                {n.thesis}
              </div>
              {n.player_position ? (
                <div className="text-[10px]" style={{ color: gold.warm, fontFamily: type_.mono, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                  You are {n.player_position} this note
                </div>
              ) : (
                <div className="flex gap-1.5">
                  <button onClick={() => take(n.id, 'with')} className="px-2.5 py-1 rounded-full text-[10px]" style={{ background: gold.faint, color: gold.warm, border: `1px solid ${gold.edge}`, fontFamily: type_.mono }}>
                    Trade with
                  </button>
                  <button onClick={() => take(n.id, 'against')} className="px-2.5 py-1 rounded-full text-[10px]" style={{ background: surface.raisedHi, color: ink.body, border: `1px solid ${surface.borderHi}`, fontFamily: type_.mono }}>
                    Fade
                  </button>
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
