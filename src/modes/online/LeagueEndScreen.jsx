// LeagueEndScreen.jsx
// Online Phase 6-5 — End-of-league cinematic.
//
// Fires when the player's in-league day has crossed the league's
// duration_days. Shows a celebration card:
//   - League name + theme accent
//   - Final position + total members
//   - Final equity + P&L vs initial
//   - Top 3 members on a podium
//   - "Copy share text" + "Back to leagues"
//
// Self-contained — pulls everything from the membership rows + the league
// row passed in by LeagueGameView. No engine wiring beyond that.

import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from '../competitions/scenarios/index.js'
import { getTheme } from '../../engine/leagueThemes.js'
import { sfx } from '../../utils/sound.js'
import { evaluateLeagueFinish, awardBadges, BADGE_INDEX } from '../../engine/leagueBadges.js'
import { recordLeagueFinish } from '../../engine/leagueExtras.js'
import { archiveLeague } from '../../engine/leagueLegacy.js'
import {
  gold, surface, text as ink, status as st, type as type_, cls,
} from '../../styles/tokens.js'

function dollars(n, opts = {}) {
  return fmtUSD(n, { decimals: 0, ...opts })
}

export default function LeagueEndScreen({ league, members, meId, onExit }) {
  const [copied, setCopied] = useState(false)

  const theme = getTheme(league.config?.theme_id)
  const accent = theme?.accent || gold.base

  const inverse = league.format === 'inverse-week'
  const sorted = useMemo(() => {
    const cp = [...(members || [])]
    cp.sort((a, b) => inverse ? a.equity - b.equity : b.equity - a.equity)
    return cp.map((m, i) => ({ ...m, position: i + 1 }))
  }, [members, inverse])

  const me = sorted.find(m => m.user_id === meId)
  const position = me?.position || sorted.length
  const total = sorted.length
  const finalEquity = me?.equity ?? 50000
  const startCash = league.config?.starting_cash || 50000
  const pnl = finalEquity - startCash
  const pnlPositive = pnl >= 0
  const pnlGood = inverse ? !pnlPositive : pnlPositive
  const top3 = sorted.slice(0, 3)
  const won = position === 1

  // F17: evaluate badges + record history at league end.
  const [newBadges, setNewBadges] = useState([])
  useEffect(() => {
    sfx.cinematic()
    if (won) setTimeout(() => sfx.achievement(), 500)
    const ids = evaluateLeagueFinish({
      league,
      finalRank: position,
      memberCount: total,
      leagueDays: league.duration_days || 7,
      undefeatedDays: won ? (league.duration_days || 7) : 0,
    })
    const fresh = awardBadges(ids)
    if (fresh.length > 0) setNewBadges(fresh)
    recordLeagueFinish({
      league_id: league.id,
      final_rank: position,
      member_count: total,
    })
    archiveLeague({ league, members, meId, theme })
  }, [won, position, total])

  function copyShareText() {
    const sign = pnl >= 0 ? '+' : ''
    const text =
      `COmodex · ${league.name} ${theme ? `(${theme.name})` : ''}\n` +
      `Finished #${position} of ${total} · final equity ${dollars(finalEquity)} (${sign}${dollars(pnl)})\n` +
      (won ? '🏆 Winner.' : '')
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => window.prompt('Copy your result:', text))
  }

  return (
    <div className={cls.page}>
      <div className="max-w-2xl mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-8">
          <button
            onClick={onExit}
            className="text-[14px] font-medium flex items-center gap-2"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
          >
            <span>←</span> All leagues
          </button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        {/* Hero card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 18 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 240, damping: 22 }}
          className="relative overflow-hidden rounded-3xl p-8 sm:p-10 mb-8"
          style={{
            background: `linear-gradient(165deg, ${accent}1a 0%, ${surface.warm} 40%, ${surface.deep} 100%)`,
            border: `1px solid ${accent}66`,
            boxShadow: `0 40px 100px -32px ${accent}40, 0 0 0 1px ${accent}14 inset`,
          }}
        >
          {/* Ambient glow */}
          <div
            className="pointer-events-none absolute"
            style={{
              top: -160,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 540,
              height: 540,
              background: `radial-gradient(closest-side, ${accent}33, transparent 70%)`,
              filter: 'blur(10px)',
            }}
          />
          <div className="relative">
            {theme && (
              <div className="mb-3" style={{ color: accent, fontSize: 11, fontWeight: 600, letterSpacing: '0.36em', textTransform: 'uppercase' }}>
                {theme.glyph} {theme.name} · {FORMAT_LABEL[league.format] || league.format}
              </div>
            )}
            <h1
              className="mb-1"
              style={{
                color: ink.hi,
                fontFamily: type_.serif,
                fontSize: 'clamp(2rem, 5vw, 2.8rem)',
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
                fontWeight: 500,
              }}
            >
              {league.name}
            </h1>
            <div className="italic mb-7" style={{ color: ink.body, fontFamily: type_.serif, fontSize: 16 }}>
              {league.duration_days}-day season closed.
            </div>

            <div className="text-[12px] mb-2 font-medium" style={{ color: ink.muted }}>
              Your final standing
            </div>
            <motion.div
              initial={{ opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.25, type: 'spring', stiffness: 240, damping: 22 }}
              className="flex items-baseline gap-4 mb-7"
            >
              <div
                className="tabular-nums"
                style={{
                  color: won ? accent : ink.hi,
                  fontFamily: type_.serif,
                  fontSize: 'clamp(3.5rem, 12vw, 5.5rem)',
                  lineHeight: 0.9,
                  fontWeight: 500,
                  letterSpacing: '-0.04em',
                  textShadow: won ? `0 8px 40px ${accent}88` : 'none',
                }}
              >
                #{position}
              </div>
              <div style={{ color: ink.muted, fontSize: 22, fontFamily: type_.serif }}>
                of {total}
              </div>
              {won && (
                <div
                  className="ml-auto px-3 py-1 rounded-full text-[11px] font-bold"
                  style={{
                    color: accent,
                    background: `${accent}1a`,
                    border: `1px solid ${accent}55`,
                    letterSpacing: '0.2em',
                  }}
                >
                  🏆 WINNER
                </div>
              )}
            </motion.div>

            <div className="flex items-baseline gap-3 pt-5" style={{ borderTop: `1px solid ${surface.border}` }}>
              <div>
                <div className="text-[11px] mb-1.5 font-medium" style={{ color: ink.muted }}>Final equity</div>
                <div
                  className="tabular-nums"
                  style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 28, fontWeight: 600, letterSpacing: '-0.01em' }}
                >
                  {dollars(finalEquity)}
                </div>
              </div>
              <div className="ml-auto text-right">
                <div className="text-[11px] mb-1.5 font-medium" style={{ color: ink.muted }}>P&L</div>
                <div
                  className="tabular-nums"
                  style={{
                    color: pnlGood ? st.profit : st.loss,
                    fontFamily: type_.mono,
                    fontSize: 28,
                    fontWeight: 600,
                    letterSpacing: '-0.01em',
                  }}
                >
                  {pnlPositive ? '+' : ''}{dollars(pnl)}
                </div>
              </div>
            </div>

            <motion.button
              onClick={copyShareText}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.97 }}
              className={cls.ctaPrimary + ' w-full mt-8'}
              style={{ fontSize: 16, paddingTop: 16, paddingBottom: 16 }}
            >
              {copied ? '✓ Copied to clipboard' : 'Copy result card'}
            </motion.button>
          </div>
        </motion.div>

        {/* Podium */}
        {top3.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mb-8"
          >
            <div className="text-[12px] font-medium mb-4" style={{ color: ink.muted }}>
              Podium
            </div>
            <div className="space-y-2">
              {top3.map((m, i) => {
                const isMe = m.user_id === meId
                const podiumAccent = i === 0 ? accent : i === 1 ? '#586A5B' : '#7B341E'
                return (
                  <div
                    key={m.user_id}
                    className="flex items-center gap-4 px-5 py-4 rounded-2xl"
                    style={{
                      background: isMe ? `${accent}10` : surface.raised,
                      border: `1px solid ${isMe ? accent + '55' : surface.borderHi}`,
                    }}
                  >
                    <div
                      className="w-9 text-center tabular-nums"
                      style={{
                        color: podiumAccent,
                        fontFamily: type_.serif,
                        fontSize: 28,
                        fontWeight: 600,
                      }}
                    >
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉'}
                    </div>
                    <div className="flex-1 truncate">
                      <div style={{ color: ink.hi, fontSize: 16, fontFamily: type_.serif, fontWeight: 500 }}>
                        {m.display_name}
                        {isMe && (
                          <span
                            className="ml-2 text-[10px] px-1.5 py-0.5 rounded-full"
                            style={{ color: accent, background: `${accent}1a`, border: `1px solid ${accent}55`, letterSpacing: '0.1em' }}
                          >
                            YOU
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="text-right tabular-nums" style={{ color: ink.hi, fontFamily: type_.mono, fontSize: 16, fontWeight: 600 }}>
                      {dollars(m.equity)}
                    </div>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}

        {/* F17 — newly earned badges */}
        {newBadges.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="rounded-2xl px-5 py-4 mb-6"
            style={{
              background: `linear-gradient(165deg, ${gold.faint} 0%, ${surface.raised} 100%)`,
              border: `1px solid ${gold.edge}`,
            }}
          >
            <div
              className="mb-3 flex items-center gap-2"
              style={{
                color: gold.warm,
                fontSize: 11,
                fontWeight: 700,
                letterSpacing: '0.24em',
                textTransform: 'uppercase',
              }}
            >
              <span>🎖️</span>
              <span>{newBadges.length} new badge{newBadges.length === 1 ? '' : 's'}</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {newBadges.map(b => {
                const meta = BADGE_INDEX[b.id]
                if (!meta) return null
                return (
                  <div
                    key={b.id}
                    className="flex items-center gap-2 px-3 py-1.5 rounded-full"
                    style={{
                      background: surface.deep,
                      border: `1px solid ${gold.edge}`,
                    }}
                  >
                    <span>{meta.icon}</span>
                    <span style={{ color: ink.hi, fontSize: 12, fontFamily: type_.serif }}>
                      {meta.name}
                    </span>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}

        <div className="text-center">
          <motion.button
            onClick={onExit}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className={cls.ctaSecondary}
          >
            Back to leagues →
          </motion.button>
        </div>
      </div>
    </div>
  )
}
