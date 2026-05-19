// LeagueLeaderboard — rail panel showing every member of this league
// with live equity. Updates via realtime subscription set up in
// LeagueGameView; this component is presentational.

import React, { useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import {
  gold, surface, text as ink, status as st, type as type_,
} from '../../styles/tokens.js'

function MemberRow({ member, i, isMe, inverse }) {
  const initial = 50_000
  const pnl = member.equity - initial
  const pnlGood = inverse ? pnl < 0 : pnl >= 0
  const pnlColor = pnlGood ? st.profit : st.loss
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 6 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26, delay: i * 0.02 }}
      className="flex items-center gap-3 px-4 py-3"
      style={{
        background: isMe ? gold.faint : 'transparent',
        borderBottom: `1px solid ${surface.border}`,
        borderLeft: isMe ? `3px solid ${gold.base}` : '3px solid transparent',
      }}
    >
      <div
        className="w-7 text-right tabular-nums"
        style={{
          color: isMe ? gold.warm : (member.position === 1 ? gold.warm : ink.faint),
          fontFamily: type_.mono,
          fontSize: 13,
          fontWeight: isMe || member.position === 1 ? 600 : 400,
        }}
      >
        {member.position}
      </div>
      <div className="flex-1 min-w-0 flex items-center gap-2">
        <div className="truncate" style={{ color: isMe ? ink.hi : ink.body, fontSize: 14, fontFamily: type_.serif, fontWeight: isMe ? 600 : 400 }}>
          {member.display_name}
        </div>
        {isMe && (
          <span
            className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
            style={{
              color: gold.warm,
              background: 'rgba(200,168,75,0.15)',
              border: `1px solid ${gold.edge}`,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}
          >
            You
          </span>
        )}
        {member.eliminated && (
          <span
            className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
            style={{
              color: '#FEB2B2',
              background: 'rgba(252,129,129,0.10)',
              border: '1px solid rgba(252,129,129,0.30)',
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Out
          </span>
        )}
      </div>
      <div className="text-right">
        <div className="tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 13, fontWeight: 600 }}>
          {fmtUSD(member.equity, { decimals: 0 })}
        </div>
        <div className="tabular-nums text-[11px]" style={{ color: pnlColor, fontFamily: type_.mono }}>
          {pnl >= 0 ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
        </div>
      </div>
    </motion.div>
  )
}

export default function LeagueLeaderboard({ members, loaded, league, meId }) {
  const inverse = league.format === 'inverse-week'
  const sorted = useMemo(() => {
    const cp = [...(members || [])]
    cp.sort((a, b) => inverse ? a.equity - b.equity : b.equity - a.equity)
    return cp.map((m, i) => ({ ...m, position: i + 1 }))
  }, [members, inverse])

  return (
    <div className="flex flex-col gap-4 sticky top-24">
      <div
        className="rounded-3xl overflow-hidden"
        style={{
          background: surface.raised,
          border: `1px solid ${surface.borderHi}`,
          boxShadow: '0 1px 0 0 rgba(255,255,255,0.02) inset',
        }}
      >
        <div className="px-5 py-4 flex items-center justify-between" style={{ borderBottom: `1px solid ${surface.border}` }}>
          <h3
            style={{
              color: ink.hi,
              fontFamily: type_.serif,
              fontSize: 18,
              fontWeight: 500,
            }}
          >
            Leaderboard
          </h3>
          <div className="flex items-center gap-1.5 text-[11px]" style={{ color: ink.faint }}>
            <motion.span
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.8, repeat: Infinity }}
              className="w-1.5 h-1.5 rounded-full"
              style={{ background: st.profit }}
            />
            <span>Live</span>
          </div>
        </div>

        {!loaded ? (
          <div className="px-5 py-8 text-center text-[13px]" style={{ color: ink.faint, fontStyle: 'italic' }}>
            Loading members…
          </div>
        ) : sorted.length === 0 ? (
          <div className="px-5 py-8 text-center text-[13px]" style={{ color: ink.faint, fontStyle: 'italic' }}>
            No members yet.
          </div>
        ) : (
          <div>
            <AnimatePresence initial={false}>
              {sorted.map((m, i) => (
                <MemberRow key={m.user_id} member={m} i={i} isMe={m.user_id === meId} inverse={inverse} />
              ))}
            </AnimatePresence>
          </div>
        )}

        {inverse && (
          <div
            className="px-5 py-2.5 text-[11px] text-center"
            style={{
              background: 'rgba(246,135,179,0.06)',
              color: '#F687B3',
              borderTop: `1px solid rgba(246,135,179,0.25)`,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
            }}
          >
            Inverse · lowest equity wins
          </div>
        )}
      </div>

      {/* Invite-friends card */}
      {league.invite_code && (
        <div
          className="rounded-2xl px-5 py-4"
          style={{
            background: surface.raised,
            border: `1px solid ${surface.border}`,
          }}
        >
          <div className="text-[11px] mb-1.5 font-medium" style={{ color: ink.muted }}>
            Invite friends
          </div>
          <div className="flex items-center gap-2">
            <div
              className="flex-1 px-3 py-2 rounded-lg tabular-nums text-center"
              style={{
                background: surface.deep,
                color: ink.hi,
                fontFamily: type_.mono,
                fontSize: 17,
                fontWeight: 700,
                letterSpacing: '0.18em',
                border: `1px solid ${surface.border}`,
              }}
            >
              {league.invite_code}
            </div>
            <CopyButton text={league.invite_code} />
          </div>
        </div>
      )}
    </div>
  )
}

function CopyButton({ text }) {
  const [copied, setCopied] = React.useState(false)
  return (
    <button
      onClick={() => {
        navigator.clipboard?.writeText(text).then(() => {
          setCopied(true)
          setTimeout(() => setCopied(false), 1600)
        })
      }}
      className="px-3 py-2 rounded-lg text-[12px] font-medium transition-colors"
      style={{
        background: copied ? gold.faint : surface.deep,
        color: copied ? gold.warm : ink.muted,
        border: `1px solid ${copied ? gold.edge : surface.border}`,
      }}
    >
      {copied ? 'Copied ✓' : 'Copy'}
    </button>
  )
}
