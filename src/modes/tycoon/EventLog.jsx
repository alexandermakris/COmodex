// EventLog — rolling text feed of recent firm activity. Sits in the bottom-
// right of the screen as a small "console" feed that constantly scrolls.
// Pulls events from multiple sources (news fired, hires, milestones, fires)
// and stamps them with relative time. Pure visual atmosphere — feels like
// a Bloomberg desk's audit log.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { NEWS_EVENTS } from '../../data/newsEvents.js'
import { fmtCash } from '../../engine/firmEngine.js'

const MAX_VISIBLE = 6     // how many lines stay on screen
const KEEP = 24           // how many to keep in memory

export default function EventLog({ state }) {
  const [entries, setEntries] = useState([])
  const seenRef = useRef(new Set())
  const lastTradersRef = useRef(state?.traders?.map(t => t.id) || [])
  const lastMilestonesRef = useRef(new Set(state?.crossedMilestones || []))

  // Helper: push a new entry, dedupe, cap length
  const push = (entry) => {
    if (seenRef.current.has(entry.key)) return
    seenRef.current.add(entry.key)
    setEntries(prev => [...prev.slice(-(KEEP - 1)), { ...entry, t: Date.now() }])
  }

  // Detect news fires
  useEffect(() => {
    for (const a of (state?.activeNews || [])) {
      const def = NEWS_EVENTS.find(n => n.id === a.id)
      if (!def) continue
      const k = `news:${a.id}:${a.startedAt}`
      push({
        key: k,
        kind: 'news',
        emoji: def.emoji,
        text: def.headline,
        colour: def.tone === 'good' ? '#48BB78' : '#FC8181',
      })
    }
  }, [state?.activeNews])

  // Detect news reactions resolved
  useEffect(() => {
    for (const a of (state?.activeNews || [])) {
      if (a.reaction == null || a.reaction === 'flat') continue
      const def = NEWS_EVENTS.find(n => n.id === a.id)
      if (!def) continue
      const k = `react:${a.id}:${a.startedAt}`
      const verdict = a.snap > 1 ? 'win' : a.snap < -1 ? 'loss' : 'flat'
      const verb = a.reaction === 'long' ? 'LONG' : a.reaction === 'short' ? 'SHORT' : 'HEDGED'
      push({
        key: k,
        kind: 'react',
        emoji: verdict === 'win' ? '✅' : verdict === 'loss' ? '⚠️' : '🛡️',
        text: `${verb} ${def.commodity.toUpperCase()} · ${a.snap >= 0 ? '+' : ''}${fmtCash(a.snap, { decimals: 0 })}`,
        colour: verdict === 'win' ? '#48BB78' : verdict === 'loss' ? '#FC8181' : '#A0AEC0',
      })
    }
  }, [state?.activeNews])

  // Detect new hires (traders added)
  useEffect(() => {
    const currentIds = (state?.traders || []).map(t => t.id)
    const newIds = currentIds.filter(id => !lastTradersRef.current.includes(id))
    for (const id of newIds) {
      const t = (state?.traders || []).find(x => x.id === id)
      if (!t) continue
      push({
        key: `hire:${id}`,
        kind: 'hire',
        emoji: '🤝',
        text: `${t.name} hired (${t.tierLabel})`,
        colour: '#C8A84B',
      })
    }
    // Detect fires
    const goneIds = lastTradersRef.current.filter(id => !currentIds.includes(id))
    for (const id of goneIds) {
      push({
        key: `fire:${id}`,
        kind: 'fire',
        emoji: '👋',
        text: `Trader let go`,
        colour: '#A0AEC0',
      })
    }
    lastTradersRef.current = currentIds
  }, [state?.traders])

  // Detect milestones crossed
  useEffect(() => {
    const cur = new Set(state?.crossedMilestones || [])
    for (const m of cur) {
      if (lastMilestonesRef.current.has(m)) continue
      push({
        key: `milestone:${m}`,
        kind: 'milestone',
        emoji: '🏆',
        text: `Milestone reached · ${fmtCash(m, { decimals: 0 })}`,
        colour: '#C8A84B',
      })
    }
    lastMilestonesRef.current = cur
  }, [state?.crossedMilestones])

  // Detect rival narrative moves — drop each one into the feed once.
  useEffect(() => {
    for (const m of (state?.rivalMoves || [])) {
      const k = `move:${m.id}`
      push({
        key: k,
        kind: m.kind === 'incident' ? 'incident' : 'rival',
        emoji: m.kind === 'incident' ? '⚖️' : '◇',
        text: m.text,
        colour: m.rivalAccent || '#A0AEC0',
      })
    }
  }, [state?.rivalMoves])

  // Tick every second so relative timestamps update
  const [, setTickToken] = useState(0)
  useEffect(() => {
    const id = setInterval(() => setTickToken(t => (t + 1) & 0xffff), 5000)
    return () => clearInterval(id)
  }, [])

  const visible = useMemo(() => entries.slice(-MAX_VISIBLE).reverse(), [entries])

  if (visible.length === 0) return null

  return (
    <div className="fixed bottom-3 right-3 z-30 pointer-events-none w-[280px] sm:w-[300px] hidden sm:block">
      <div className="text-[9px] tracking-[0.4em] text-[#C8A84B]/50 uppercase mb-1.5 px-2">
        Live feed
      </div>
      <div className="space-y-1">
        <AnimatePresence>
          {visible.map((e, i) => (
            <motion.div
              key={e.key}
              layout
              initial={{ opacity: 0, x: 30, scale: 0.95 }}
              animate={{ opacity: 1 - i * 0.13, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.35 }}
              className="bg-[#0D1220]/85 backdrop-blur-sm border border-[#1a1f2e] rounded-lg px-2.5 py-1.5 flex items-center gap-2"
            >
              <span className="text-base flex-shrink-0">{e.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-[11px] text-[#E2E8F0] truncate" style={{ color: e.colour }}>
                  {e.text}
                </div>
                <div className="text-[9px] text-[#4a5568] font-mono">
                  {relTime(e.t)}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

function relTime(t) {
  const d = Math.max(0, Math.floor((Date.now() - t) / 1000))
  if (d < 5)  return 'just now'
  if (d < 60) return `${d}s ago`
  if (d < 3600) return `${Math.floor(d / 60)}m ago`
  return `${Math.floor(d / 3600)}h ago`
}
