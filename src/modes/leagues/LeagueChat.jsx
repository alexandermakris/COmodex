// LeagueChat.jsx — Online F4: league trash-talk thread
//
// Per-league chat pinned to the bottom of the league view.
// v1 is localStorage-per-league + per-device — messages don't
// cross between players yet. v2 migrates to a Supabase messages
// table + realtime channel (the pattern is identical to the
// league_members realtime hookup already in LeagueGameView).
//
// The UI is the point of v1: when the backend lands, every
// surface here keeps working with no UI change.

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  gold, surface, text as ink, type as type_, status as st,
} from '../../styles/tokens.js'
import { sfx } from '../../utils/sound.js'

const KEY = (leagueId) => `commodex_league_chat_${leagueId}`

function readMsgs(leagueId) {
  try {
    const raw = localStorage.getItem(KEY(leagueId))
    return raw ? JSON.parse(raw) : []
  } catch { return [] }
}

function writeMsgs(leagueId, msgs) {
  try { localStorage.setItem(KEY(leagueId), JSON.stringify(msgs.slice(-200))) } catch {}
}

function timeLabel(ts) {
  try {
    const d = new Date(ts)
    return d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
  } catch { return '' }
}

export default function LeagueChat({ league, meId, meName }) {
  const [open, setOpen] = useState(false)
  const [msgs, setMsgs] = useState(() => readMsgs(league.id))
  const [text, setText] = useState('')
  const scrollerRef = useRef(null)

  useEffect(() => { setMsgs(readMsgs(league.id)) }, [league.id])
  useEffect(() => {
    if (open && scrollerRef.current) {
      scrollerRef.current.scrollTop = scrollerRef.current.scrollHeight
    }
  }, [open, msgs.length])

  function post() {
    const clean = text.trim()
    if (!clean) return
    const next = [
      ...msgs,
      {
        id: `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        user_id: meId,
        author: meName || 'You',
        text: clean,
        ts: Date.now(),
      },
    ]
    setMsgs(next)
    writeMsgs(league.id, next)
    setText('')
    sfx.click()
  }

  const unread = useMemo(() => msgs.length, [msgs])

  return (
    <div className="fixed bottom-0 left-0 right-0 z-30 pointer-events-none flex justify-center px-4 pb-4">
      <motion.div
        layout
        initial={false}
        animate={{ height: open ? 380 : 52 }}
        transition={{ type: 'spring', stiffness: 240, damping: 26 }}
        className="pointer-events-auto w-full max-w-2xl rounded-2xl overflow-hidden flex flex-col"
        style={{
          background: surface.raised,
          border: `1px solid ${surface.borderHi}`,
          boxShadow: '0 18px 44px -16px rgba(0,0,0,0.5)',
        }}
      >
        <button
          onClick={() => setOpen(v => !v)}
          className="flex items-center gap-3 px-4 py-3 text-left transition-colors"
          style={{
            borderBottom: open ? `1px solid ${surface.border}` : 'none',
            background: open ? surface.raisedHi : 'transparent',
          }}
        >
          <span style={{ fontSize: 14 }}>💬</span>
          <span
            style={{
              color: gold.warm,
              fontSize: 11,
              fontWeight: 700,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
          >
            League chat
          </span>
          {!open && unread > 0 && (
            <span
              className="tabular-nums px-1.5 py-0.5 rounded-full text-[10px]"
              style={{
                background: gold.faint,
                color: gold.warm,
                border: `1px solid ${gold.edge}`,
                fontFamily: type_.mono,
              }}
            >
              {unread}
            </span>
          )}
          <span className="ml-auto text-[11px]" style={{ color: ink.faint }}>
            {open ? '▾ Collapse' : '▴ Expand'}
          </span>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col min-h-0"
            >
              <div ref={scrollerRef} className="flex-1 overflow-y-auto px-4 py-3 flex flex-col gap-2">
                {msgs.length === 0 ? (
                  <div className="text-center py-8" style={{ color: ink.ghost, fontSize: 12, fontStyle: 'italic' }}>
                    No messages yet. Be first to roast someone.
                  </div>
                ) : (
                  msgs.map(m => {
                    const isMe = m.user_id === meId
                    return (
                      <div key={m.id} className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}>
                        <div
                          className="text-[10px] mb-0.5 px-1"
                          style={{ color: ink.faint, fontFamily: type_.mono }}
                        >
                          {m.author} · {timeLabel(m.ts)}
                        </div>
                        <div
                          className="px-3 py-2 rounded-2xl max-w-[78%]"
                          style={{
                            background: isMe ? gold.faint : surface.deep,
                            border: `1px solid ${isMe ? gold.edge : surface.borderHi}`,
                            color: ink.hi,
                            fontSize: 13,
                            lineHeight: 1.4,
                          }}
                        >
                          {m.text}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
              <form
                onSubmit={(e) => { e.preventDefault(); post() }}
                className="flex gap-2 px-3 py-3"
                style={{ borderTop: `1px solid ${surface.border}` }}
              >
                <input
                  value={text}
                  onChange={e => setText(e.target.value)}
                  placeholder="Type something the chat will quote forever…"
                  className="flex-1 rounded-lg px-3 py-2 outline-none"
                  style={{
                    background: surface.deep,
                    border: `1px solid ${surface.borderHi}`,
                    color: ink.hi,
                    fontSize: 13,
                  }}
                  onFocus={e => (e.target.style.borderColor = gold.edge)}
                  onBlur={e => (e.target.style.borderColor = surface.borderHi)}
                />
                <button
                  type="submit"
                  className="px-4 rounded-lg text-[12px] font-medium"
                  style={{
                    background: gold.base,
                    color: surface.deep,
                    fontFamily: type_.mono,
                    letterSpacing: '0.04em',
                    textTransform: 'uppercase',
                  }}
                >
                  Send
                </button>
              </form>
              <div
                className="px-4 pb-2 text-[10px] italic"
                style={{ color: ink.ghost, fontFamily: type_.serif }}
              >
                v1: local-only — messages live on this device until the live channel lands.
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  )
}
