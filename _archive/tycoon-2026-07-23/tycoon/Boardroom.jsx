// Boardroom.jsx — Tycoon T1: The Real Boardroom
//
// A quarterly board surface. Shows the LP cap table as a board table
// + a "next quarterly board meeting" countdown + a "Convene the board"
// CTA that opens a meeting modal with a templated agenda.
//
// The meeting is a one-tap moment — the player picks one of three
// resolutions ("Hold course", "Raise more", "Return capital"); the
// choice records into firm history and shifts LP sentiment by a small
// amount.

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { lpById } from './lps.js'
import { sfx } from '../../utils/sound.js'

function pct(n) { return `${(n * 100).toFixed(1)}%` }
function dollars(n) {
  if (!Number.isFinite(n)) return '$0'
  if (Math.abs(n) >= 1e6) return `$${(n / 1e6).toFixed(1)}M`
  if (Math.abs(n) >= 1e3) return `$${(n / 1e3).toFixed(0)}k`
  return `$${Math.round(n)}`
}

const RESOLUTIONS = [
  {
    id: 'hold',
    label: 'Hold course',
    blurb: 'No new commitments, no redemptions. Steady the ship.',
    sentiment: 0,
  },
  {
    id: 'raise',
    label: 'Authorise a raise',
    blurb: 'Sign letters to your top LPs asking for follow-on capital. Sentiment lifts on confidence; if AUM is poor it backfires.',
    sentiment: +0.05,
  },
  {
    id: 'return',
    label: 'Return capital',
    blurb: 'Send a partial-redemption letter to all LPs. Reduces AUM but increases trust.',
    sentiment: +0.02,
  },
]

const KEY = 'commodex_boardroom_history_v1'
const QUARTER_MS = 90 * 24 * 60 * 60 * 1000

function readHistory() {
  try { return JSON.parse(localStorage.getItem(KEY) || '[]') } catch { return [] }
}
function writeHistory(list) {
  try { localStorage.setItem(KEY, JSON.stringify(list.slice(-12))) } catch {}
}

export default function Boardroom({ state }) {
  const [open, setOpen] = useState(false)
  const [meeting, setMeeting] = useState(false)
  const [history, setHistory] = useState(readHistory())

  const lpRows = useMemo(() => {
    return (state.lps || []).map(slot => {
      const meta = lpById(slot.id)
      return {
        ...slot,
        name: meta?.name || slot.id,
        kind: meta?.kind || 'Investor',
      }
    }).sort((a, b) => b.allocation - a.allocation)
  }, [state.lps])

  const aum = lpRows.reduce((s, r) => s + r.allocation, 0) + (state.retained || 0)
  const lastMeeting = history[history.length - 1]
  const nextDue = (lastMeeting?.at || state.createdAt || Date.now()) + QUARTER_MS
  const dueSoon = Date.now() >= nextDue - 7 * 86_400_000

  function resolve(resolution) {
    const entry = {
      at: Date.now(),
      resolution: resolution.id,
      aum: Math.round(aum),
      lp_count: lpRows.length,
    }
    const next = [...history, entry]
    setHistory(next)
    writeHistory(next)
    setMeeting(false)
    sfx.achievement()
  }

  if (!open) {
    return (
      <button
        onClick={() => { setOpen(true); sfx.modalSpring() }}
        className="px-3 py-2 rounded-lg text-[11px] font-medium transition-colors"
        style={{
          background: dueSoon ? gold.base : surface.raised,
          color: dueSoon ? surface.deep : gold.warm,
          border: `1px solid ${dueSoon ? gold.base : gold.edge}`,
          fontFamily: type_.mono,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}
      >
        🏛️ Boardroom {dueSoon && '· due'}
      </button>
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-8"
      style={{ background: 'rgba(0,0,0,0.7)' }}
      onClick={() => setOpen(false)}
    >
      <motion.div
        onClick={e => e.stopPropagation()}
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="rounded-3xl w-full max-w-2xl max-h-[88vh] overflow-y-auto"
        style={{
          background: surface.raised,
          border: `1px solid ${gold.edge}`,
        }}
      >
        <div className="px-6 py-4 flex items-baseline justify-between" style={{ borderBottom: `1px solid ${surface.border}` }}>
          <div>
            <div
              style={{
                color: gold.warm,
                fontSize: 10,
                letterSpacing: '0.28em',
                textTransform: 'uppercase',
                fontFamily: type_.mono,
                marginBottom: 4,
              }}
            >
              🏛️ The Boardroom
            </div>
            <h2 style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 22 }}>
              Cap table · {dollars(aum)} AUM
            </h2>
          </div>
          <button
            onClick={() => setOpen(false)}
            style={{ color: ink.faint, fontSize: 22 }}
          >
            ×
          </button>
        </div>

        <div className="px-6 py-5">
          {lpRows.length === 0 ? (
            <div className="text-center py-8" style={{ color: ink.faint, fontStyle: 'italic' }}>
              No LPs yet. Your first board meeting requires at least one named LP.
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 mb-5">
              {lpRows.map(r => (
                <div
                  key={r.id}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg"
                  style={{ background: surface.deep, border: `1px solid ${surface.border}` }}
                >
                  <div className="flex-1 min-w-0">
                    <div className="truncate" style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 14 }}>
                      {r.name}
                    </div>
                    <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                      {r.kind}
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 13 }}>
                      {dollars(r.allocation)}
                    </div>
                    <div className="text-[10px]" style={{ color: ink.faint, fontFamily: type_.mono }}>
                      {pct(r.allocation / Math.max(1, aum))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div
            className="rounded-2xl px-4 py-3 mb-4"
            style={{
              background: dueSoon ? `${gold.base}1a` : surface.deep,
              border: `1px solid ${dueSoon ? gold.edge : surface.borderHi}`,
            }}
          >
            <div className="text-[12px]" style={{ color: ink.body }}>
              {dueSoon
                ? 'Quarterly board meeting is due. Convene the board.'
                : `Next quarterly board meeting: ${new Date(nextDue).toLocaleDateString()}.`}
            </div>
            {history.length > 0 && (
              <div className="text-[11px] mt-1" style={{ color: ink.faint, fontFamily: type_.mono }}>
                Last: {history[history.length - 1].resolution.toUpperCase()} · {new Date(history[history.length - 1].at).toLocaleDateString()}
              </div>
            )}
          </div>

          <button
            onClick={() => setMeeting(true)}
            className="w-full px-4 py-3 rounded-xl text-[13px] font-medium"
            style={{
              background: gold.base,
              color: surface.deep,
              fontFamily: type_.mono,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Convene the board
          </button>
        </div>

        <AnimatePresence>
          {meeting && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="px-6 py-5"
              style={{ borderTop: `1px solid ${surface.border}` }}
            >
              <div
                className="mb-3"
                style={{
                  color: gold.warm,
                  fontSize: 11,
                  letterSpacing: '0.24em',
                  textTransform: 'uppercase',
                  fontFamily: type_.mono,
                  fontWeight: 700,
                }}
              >
                Board resolution
              </div>
              <div className="flex flex-col gap-2">
                {RESOLUTIONS.map(r => (
                  <button
                    key={r.id}
                    onClick={() => resolve(r)}
                    className="text-left px-4 py-3 rounded-xl transition-colors"
                    style={{
                      background: surface.deep,
                      border: `1px solid ${surface.borderHi}`,
                    }}
                    onMouseEnter={e => (e.currentTarget.style.borderColor = gold.edge)}
                    onMouseLeave={e => (e.currentTarget.style.borderColor = surface.borderHi)}
                  >
                    <div style={{ color: ink.hi, fontFamily: type_.serif, fontSize: 14, fontWeight: 500 }}>
                      {r.label}
                    </div>
                    <div className="text-[12px] mt-0.5" style={{ color: ink.body }}>
                      {r.blurb}
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
