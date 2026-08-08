// LeagueLeaderboard — rail panel showing every member of this league
// with live equity. Updates via realtime subscription set up in
// LeagueGameView; this component is presentational.

import React, { useEffect, useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import {
  gold, surface, text as ink, status as st, type as type_,
} from '../../styles/tokens.js'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
import { listOtherLeaguesForMember } from './leagueApi.js'

function MemberRow({ member, i, isMe, inverse, blind, initial, leagueId, commissionerId, deputyId }) {
  const isCommissioner = member.user_id && member.user_id === commissionerId
  const isDeputy = member.user_id && member.user_id === deputyId
  const hideForBlind = blind && !isMe
  const pnl = member.equity - initial
  const pnlGood = inverse ? pnl < 0 : pnl >= 0
  const pnlColor = pnlGood ? st.profit : st.loss

  // F5: lazy-load other leagues for this member when their row expands.
  const [expanded, setExpanded] = useState(false)
  const [others, setOthers] = useState(null)
  useEffect(() => {
    if (!expanded || others !== null || isMe) return
    let cancelled = false
    listOtherLeaguesForMember(member.user_id, leagueId).then(list => {
      if (!cancelled) setOthers(list)
    })
    return () => { cancelled = true }
  }, [expanded, others, member.user_id, leagueId, isMe])
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -6 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 6 }}
      transition={{ type: 'spring', stiffness: 280, damping: 26, delay: i * 0.02 }}
      className="flex flex-col"
      style={{
        background: isMe ? gold.faint : 'transparent',
        borderBottom: `1px solid ${surface.border}`,
        borderLeft: isMe ? `3px solid ${gold.base}` : '3px solid transparent',
        cursor: isMe ? 'default' : 'pointer',
      }}
      onClick={() => { if (!isMe) setExpanded(v => !v) }}
    ><div className="flex items-center gap-3 px-4 py-3">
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
              background: 'rgba(238,183,101,0.15)',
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
        {isCommissioner && (
          <span
            className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
            style={{
              color: gold.warm,
              background: gold.faint,
              border: `1px solid ${gold.edge}`,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
            title="Commissioner — the league creator"
          >
            🏛️ Commish
          </span>
        )}
        {isDeputy && !isCommissioner && (
          <span
            className="text-[10px] px-1.5 py-0.5 rounded-full shrink-0"
            style={{
              color: ink.body,
              background: surface.deep,
              border: `1px solid ${surface.borderHi}`,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              fontFamily: type_.mono,
            }}
            title="Deputy — promoted by the commissioner"
          >
            Deputy
          </span>
        )}
      </div>
      <div className="text-right">
        {hideForBlind ? (
          <>
            <div className="tabular-nums" style={{ color: ink.faint, fontFamily: type_.mono, fontSize: 13, fontWeight: 600 }}>
              ●●●●●
            </div>
            <div className="tabular-nums text-[11px]" style={{ color: ink.ghost, fontFamily: type_.mono }}>
              blind
            </div>
          </>
        ) : (
          <>
            <div className="tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 13, fontWeight: 600 }}>
              {fmtUSD(member.equity, { decimals: 0 })}
            </div>
            <div className="tabular-nums text-[11px]" style={{ color: pnlColor, fontFamily: type_.mono }}>
              {pnl >= 0 ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
            </div>
          </>
        )}
      </div>
    </div>
      {/* F5 — friend-of-friend visibility: tap-expand reveals other leagues */}
      {expanded && !isMe && (
        <div
          className="px-4 pb-3 -mt-1 flex flex-wrap gap-1.5"
          style={{ borderTop: `1px dashed ${surface.border}` }}
        >
          {others === null ? (
            <span style={{ color: ink.ghost, fontSize: 11, paddingTop: 8 }}>Loading other leagues…</span>
          ) : others.length === 0 ? (
            <span style={{ color: ink.ghost, fontSize: 11, paddingTop: 8, fontStyle: 'italic' }}>
              No other leagues you both share
            </span>
          ) : (
            <>
              <span
                className="text-[10px]"
                style={{
                  color: ink.faint,
                  letterSpacing: '0.16em',
                  textTransform: 'uppercase',
                  fontFamily: type_.mono,
                  paddingTop: 8,
                  width: '100%',
                }}
              >
                Also in
              </span>
              {others.map(l => (
                <span
                  key={l.id}
                  className="px-2 py-0.5 rounded-full text-[10px]"
                  style={{
                    color: ink.body,
                    background: surface.deep,
                    border: `1px solid ${surface.borderHi}`,
                    fontFamily: type_.mono,
                  }}
                >
                  {l.name} · {FORMAT_LABEL[l.format] || l.format}
                </span>
              ))}
            </>
          )}
        </div>
      )}
    </motion.div>
  )
}

export default function LeagueLeaderboard({ members, loaded, league, meId }) {
  const inverse = league.format === 'inverse-week'
  const initial = league?.config?.starting_cash || 50_000
  // F20: Blind league — sort by display_name so position numbers don't
  // leak the ranking. Members still see their own equity (handled in row).
  const blind = !!(league?.config?.twists?.blind || league?.blind)
  const sorted = useMemo(() => {
    const cp = [...(members || [])]
    if (blind) {
      cp.sort((a, b) => (a.display_name || '').localeCompare(b.display_name || ''))
      return cp.map((m, i) => ({ ...m, position: i + 1 }))
    }
    cp.sort((a, b) => inverse ? a.equity - b.equity : b.equity - a.equity)
    return cp.map((m, i) => ({ ...m, position: i + 1 }))
  }, [members, inverse, blind])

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
            {blind && (
              <span
                className="ml-2 align-middle text-[10px] px-1.5 py-0.5 rounded-full"
                style={{
                  color: gold.warm,
                  background: gold.faint,
                  border: `1px solid ${gold.edge}`,
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  fontFamily: type_.mono,
                }}
                title="Blind league — P&L hidden until the end"
              >
                Blind
              </span>
            )}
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
                <MemberRow
                  key={m.user_id}
                  member={m}
                  i={i}
                  isMe={m.user_id === meId}
                  inverse={inverse}
                  blind={blind}
                  initial={initial}
                  leagueId={league.id}
                  commissionerId={league.created_by}
                  deputyId={league.config?.deputy_user_id}
                />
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
            <ShareLinkButton league={league} />
          </div>
        </div>
      )}
    </div>
  )
}

// Online F24: Deep-link league invites. Builds a join URL the recipient
// can tap in WhatsApp / iMessage; uses navigator.share when available
// (mobile native share sheet) and falls back to clipboard copy.
function buildJoinUrl(code) {
  try {
    const origin = typeof window !== 'undefined' ? window.location.origin : ''
    return `${origin}/?join=${encodeURIComponent(code)}`
  } catch {
    return `?join=${encodeURIComponent(code)}`
  }
}

function ShareLinkButton({ league }) {
  const [copied, setCopied] = React.useState(false)
  const url = buildJoinUrl(league.invite_code)
  return (
    <button
      onClick={async () => {
        try {
          if (navigator.share) {
            await navigator.share({
              title: `Join my COmodex league — ${league.name}`,
              text: `${league.name} on COmodex. Tap to join.`,
              url,
            })
            return
          }
        } catch { /* user cancelled or share failed — fall through */ }
        try {
          await navigator.clipboard?.writeText(url)
          setCopied(true)
          setTimeout(() => setCopied(false), 1600)
        } catch {}
      }}
      className="px-3 py-2 rounded-lg text-[12px] font-medium transition-colors"
      style={{
        background: surface.deep,
        color: gold.warm,
        border: `1px solid ${gold.edge}`,
        fontFamily: type_.mono,
      }}
      title="Share a one-tap join link"
    >
      {copied ? '✓ Link' : 'Share'}
    </button>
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
