import React, { useEffect, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { fmtUSD } from '../../utils/format.js'
import { FORMAT_LABEL } from './scenarios/index.js'
import { competitionLeaderboard, loadCompetitionCareer } from './competitionState.js'
import {
  gold, surface, text as ink, status as st, type as type_, motion as mo, cls,
} from '../../styles/tokens.js'

function buildShareString(scenario, finalEquity, position, total, meta) {
  const sign = finalEquity >= 50_000 ? '+' : ''
  const pnl = finalEquity - 50_000
  const tag = FORMAT_LABEL[scenario.format]
  if (meta.eliminated) {
    return `COmodex · ${scenario.title} (${tag}) · Eliminated Day ${meta.eliminatedAtDay} · Final equity ${fmtUSD(finalEquity, { decimals: 0 })} (${sign}${fmtUSD(pnl, { decimals: 0 })})`
  }
  if (meta.speedrunWin) {
    return `COmodex · ${scenario.title} (${tag}) · Hit target on Day ${meta.speedrunDay} · Final equity ${fmtUSD(finalEquity, { decimals: 0 })}`
  }
  return `COmodex · ${scenario.title} (${tag}) · Finished #${position}/${total} · Final equity ${fmtUSD(finalEquity, { decimals: 0 })} (${sign}${fmtUSD(pnl, { decimals: 0 })})`
}

// Soft confetti — six gold motes drift from above the hero card.
// Only fires on a finish that isn't an elimination.
function GoldConfetti({ active }) {
  const motes = useMemo(() => {
    return Array.from({ length: 14 }, (_, i) => ({
      x: -50 + (i * 100) / 14 + (Math.random() * 8 - 4),
      delay: i * 0.05,
      drift: (Math.random() - 0.5) * 30,
      hue: [gold.base, gold.warm, gold.bright][i % 3],
      size: 6 + Math.random() * 5,
    }))
  }, [])
  if (!active) return null
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {motes.map((m, i) => (
        <motion.span
          key={i}
          className="absolute block rounded-full"
          initial={{ top: '-10%', left: `${50 + m.x}%`, opacity: 0 }}
          animate={{
            top: '120%',
            left: `${50 + m.x + m.drift}%`,
            opacity: [0, 1, 1, 0],
            rotate: 360,
          }}
          transition={{
            duration: 2.6,
            delay: m.delay,
            ease: [0.22, 1, 0.36, 1],
          }}
          style={{
            width: m.size,
            height: m.size,
            background: m.hue,
            boxShadow: `0 0 8px ${m.hue}66`,
          }}
        />
      ))}
    </div>
  )
}

export default function CompetitionEnd({ scenario, meta, unlocks = [], onBackToList }) {
  const [copied, setCopied] = useState(false)

  const career = useMemo(() => loadCompetitionCareer(scenario.id), [scenario.id])
  const finalEquity = meta.finalEquity ?? 50_000
  const playerName = career?.name || 'You'

  const board = useMemo(() => {
    return competitionLeaderboard(scenario, finalEquity, scenario.durationDays, playerName)
  }, [scenario.id, finalEquity, playerName])

  const me = board.find(m => m.isPlayer)
  const position = me?.position || board.length
  const total = board.length

  const pnl = finalEquity - 50_000
  const pnlPct = (pnl / 50_000) * 100
  const pnlPositive = pnl >= 0
  const inverse = scenario.format === 'inverse-week'
  // For Inverse Week, losses help you — flip the success colour.
  const pnlGood = inverse ? !pnlPositive : pnlPositive
  const isWin = !meta.eliminated && (position <= 5 || meta.speedrunWin || (inverse && position <= 5))

  const handleCopy = () => {
    const text = buildShareString(scenario, finalEquity, position, total, meta)
    navigator.clipboard?.writeText(text).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }).catch(() => {
      window.prompt('Copy your result:', text)
    })
  }

  // Show top 10 + always include the player if they're outside it.
  const visible = useMemo(() => {
    const top = board.slice(0, 10)
    if (!top.some(m => m.isPlayer) && me) {
      return [...top, { ...me, isFiller: true }]
    }
    return top
  }, [board, me])

  return (
    <div className={cls.page}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Top nav */}
        <div className="flex items-center justify-between mb-8">
          <motion.button
            onClick={onBackToList}
            whileHover={{ x: -3 }}
            className="text-[14px] font-medium flex items-center gap-2"
            style={{ color: ink.muted }}
            onMouseEnter={e => (e.currentTarget.style.color = gold.warm)}
            onMouseLeave={e => (e.currentTarget.style.color = ink.muted)}
          >
            <span>←</span> All competitions
          </motion.button>
          <div className={cls.ceremonialLabel}>COmodex</div>
        </div>

        {/* Result card — hero, celebration */}
        <motion.div
          {...mo.springIn}
          className="relative overflow-hidden mb-10 rounded-3xl"
          style={{
            background: `linear-gradient(165deg, ${surface.warm} 0%, ${surface.raised} 60%, ${surface.deep} 100%)`,
            border: `1px solid ${gold.edge}`,
            boxShadow: '0 40px 100px -32px rgba(200,168,75,0.30), 0 0 0 1px rgba(200,168,75,0.08) inset',
          }}
        >
          <GoldConfetti active={isWin} />

          {/* Subtle ambient gold glow at the top */}
          <div
            className="pointer-events-none absolute"
            style={{
              top: -160,
              left: '50%',
              transform: 'translateX(-50%)',
              width: 540,
              height: 540,
              background: `radial-gradient(closest-side, ${gold.glow}, transparent 70%)`,
              filter: 'blur(8px)',
            }}
          />

          <div className="relative px-7 sm:px-10 pt-10 pb-9">
            <div
              className="mb-3"
              style={{
                color: gold.warm,
                fontSize: 11,
                letterSpacing: '0.36em',
                textTransform: 'uppercase',
                fontWeight: 500,
              }}
            >
              {FORMAT_LABEL[scenario.format]} · {scenario.durationDays} days
            </div>

            <h1
              className="mb-1.5"
              style={{
                color: gold.base,
                fontFamily: type_.serif,
                fontSize: 'clamp(2rem, 6vw, 3rem)',
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
                fontWeight: 500,
              }}
            >
              {scenario.title}
            </h1>
            <div
              className="italic mb-8"
              style={{ color: ink.body, fontFamily: type_.serif, fontSize: 16 }}
            >
              {scenario.tagline}
            </div>

            {scenario.format === 'inverse-week' && !meta.eliminated && (
              <div className="mb-5 inline-block px-3 py-1 rounded-full text-[11px]"
                style={{ color: '#F687B3', background: 'rgba(246,135,179,0.10)', border: '1px solid rgba(246,135,179,0.3)', letterSpacing: '0.2em', textTransform: 'uppercase' }}>
                Inverse · lowest equity wins
              </div>
            )}
            {scenario.format === 'speedrun' && meta.speedrunWin && (
              <div className="mb-5 inline-block px-3 py-1 rounded-full text-[11px]"
                style={{ color: '#A3E635', background: 'rgba(163,230,53,0.10)', border: '1px solid rgba(163,230,53,0.3)', letterSpacing: '0.2em', textTransform: 'uppercase' }}>
                Target hit · Day {meta.speedrunDay}
              </div>
            )}

            {meta.eliminated ? (
              <div className="space-y-4">
                <div
                  className="px-3 py-1 inline-block rounded-full text-[11px] font-semibold"
                  style={{
                    color: '#FEB2B2',
                    background: 'rgba(252,129,129,0.10)',
                    border: '1px solid rgba(252,129,129,0.3)',
                    letterSpacing: '0.2em',
                    textTransform: 'uppercase',
                  }}
                >
                  Eliminated
                </div>
                <div
                  style={{
                    color: '#FEB2B2',
                    fontFamily: type_.serif,
                    fontSize: 'clamp(2.4rem, 7vw, 3.6rem)',
                    fontWeight: 500,
                    lineHeight: 1,
                    letterSpacing: '-0.01em',
                  }}
                >
                  Out · Day {meta.eliminatedAtDay}
                </div>
                <div style={{ color: ink.muted, fontSize: 15, lineHeight: 1.5 }}>
                  Bottom 10% — back to the bench. Try another format.
                </div>
              </div>
            ) : (
              <div className="space-y-5">
                <div className="text-[12px] font-medium" style={{ color: ink.muted }}>
                  Final standing
                </div>
                <motion.div
                  initial={{ opacity: 0, scale: 0.85 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.2, type: 'spring', stiffness: 240, damping: 22 }}
                  className="flex items-baseline gap-4"
                >
                  <div
                    className="tabular-nums"
                    style={{
                      color: gold.base,
                      fontFamily: type_.serif,
                      fontSize: 'clamp(3.5rem, 12vw, 5.5rem)',
                      lineHeight: 0.9,
                      fontWeight: 500,
                      letterSpacing: '-0.04em',
                      textShadow: `0 8px 40px ${gold.glow}`,
                    }}
                  >
                    #{position}
                  </div>
                  <div style={{ color: ink.muted, fontSize: 22, fontFamily: type_.serif }}>
                    of {total}
                  </div>
                </motion.div>

                <div
                  className="flex items-baseline gap-3 pt-5"
                  style={{ borderTop: `1px solid ${surface.border}` }}
                >
                  <div>
                    <div className="text-[11px] mb-1.5 font-medium" style={{ color: ink.muted }}>
                      Final equity
                    </div>
                    <div
                      className="tabular-nums"
                      style={{
                        color: ink.hi,
                        fontFamily: type_.mono,
                        fontSize: 28,
                        fontWeight: 600,
                        letterSpacing: '-0.01em',
                      }}
                    >
                      {fmtUSD(finalEquity, { decimals: 0 })}
                    </div>
                  </div>
                  <div className="ml-auto text-right">
                    <div className="text-[11px] mb-1.5 font-medium" style={{ color: ink.muted }}>
                      P&amp;L
                    </div>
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
                      {pnlPositive ? '+' : ''}{fmtUSD(pnl, { decimals: 0 })}
                      <span style={{ fontSize: 14, marginLeft: 6, opacity: 0.75 }}>
                        ({pnlPositive ? '+' : ''}{pnlPct.toFixed(1)}%)
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            <motion.button
              onClick={handleCopy}
              whileHover={{ scale: 1.015 }}
              whileTap={{ scale: 0.97 }}
              transition={{ type: 'spring', stiffness: 360, damping: 22 }}
              className={cls.ctaPrimary + ' w-full mt-9'}
              style={{ fontSize: 16, paddingTop: 16, paddingBottom: 16 }}
            >
              {copied ? '✓ Copied to clipboard' : 'Copy result card'}
            </motion.button>
          </div>
        </motion.div>

        {/* Newly unlocked badges */}
        {unlocks.length > 0 && (
          <motion.div
            {...mo.fadeUp}
            transition={{ ...mo.fadeUp.transition, delay: 0.2 }}
            className="mb-10 p-6 sm:p-7 rounded-3xl"
            style={{
              background: surface.raised,
              border: `1px solid ${gold.edge}`,
              boxShadow: '0 16px 40px -20px rgba(200,168,75,0.20)',
            }}
          >
            <div
              className="mb-5"
              style={{
                color: gold.warm,
                fontSize: 11,
                letterSpacing: '0.36em',
                textTransform: 'uppercase',
                fontWeight: 500,
              }}
            >
              {unlocks.length === 1 ? 'Badge unlocked' : `${unlocks.length} badges unlocked`}
            </div>
            <div className="space-y-4">
              {unlocks.map((b, i) => (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.08, duration: 0.35 }}
                  className="flex items-center gap-4"
                >
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                    style={{
                      background: gold.faint,
                      border: `1px solid ${gold.edge}`,
                      color: gold.bright,
                      fontSize: 22,
                      boxShadow: `0 0 24px -8px ${gold.glow}`,
                    }}
                  >
                    {b.icon}
                  </div>
                  <div>
                    <div style={{ color: ink.hi, fontSize: 15, fontWeight: 600 }}>{b.label}</div>
                    <div style={{ color: ink.muted, fontSize: 13, marginTop: 2 }}>{b.description}</div>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        )}

        {/* Leaderboard */}
        <motion.div
          {...mo.fadeUp}
          transition={{ ...mo.fadeUp.transition, delay: 0.25 }}
        >
          <h2
            className="mb-4"
            style={{
              color: ink.hi,
              fontFamily: type_.serif,
              fontSize: 22,
              fontWeight: 500,
            }}
          >
            Final leaderboard
          </h2>
          <div
            className="overflow-hidden rounded-2xl"
            style={{
              background: surface.raised,
              border: `1px solid ${surface.borderHi}`,
            }}
          >
            {visible.map((m, i) => (
              <motion.div
                key={`${m.position}-${m.name}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.3 + i * 0.025 }}
                className="flex items-center gap-4 px-5 py-3.5"
                style={{
                  borderBottom: i === visible.length - 1 ? 'none' : `1px solid ${surface.border}`,
                  background: m.isPlayer ? gold.faint : 'transparent',
                  borderLeft: m.isPlayer ? `3px solid ${gold.base}` : '3px solid transparent',
                }}
              >
                <div
                  className="w-8 text-right tabular-nums"
                  style={{
                    color: m.isPlayer ? gold.warm : ink.faint,
                    fontFamily: type_.mono,
                    fontSize: 14,
                    fontWeight: m.isPlayer ? 600 : 400,
                  }}
                >
                  {m.position}
                </div>
                <div className="flex-1 truncate flex items-center gap-2">
                  <span
                    style={{
                      color: m.isPlayer ? ink.hi : ink.body,
                      fontSize: 14,
                      fontWeight: m.isPlayer ? 600 : 400,
                      fontFamily: type_.serif,
                    }}
                  >
                    {m.name}
                  </span>
                  {m.isPlayer && (
                    <span
                      className="text-[10px] px-1.5 py-0.5 rounded-full"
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
                </div>
                <div
                  className="tabular-nums"
                  style={{
                    color: m.isPlayer ? ink.hi : ink.body,
                    fontFamily: type_.mono,
                    fontSize: 14,
                    fontWeight: m.isPlayer ? 600 : 400,
                  }}
                >
                  {fmtUSD(m.equity, { decimals: 0 })}
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

        <div className="mt-10 text-center">
          <motion.button
            onClick={onBackToList}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            className={cls.ctaSecondary}
          >
            Back to competitions →
          </motion.button>
        </div>
      </div>
    </div>
  )
}
