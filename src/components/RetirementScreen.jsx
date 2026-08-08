// Retirement Ceremony & Legacy Score.
// Available at Partner rank + 500+ days played.
// Generates a full career retrospective with a legacy score 1-100.
// On completion, the player can start a new career with a small reputation bonus.

import React, { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore, totalEquity } from '../state/store.jsx'
import { fmtUSD, fmtPct } from '../utils/format.js'
import { FIRMS } from '../data/firms.js'
import { CITIES } from '../data/cities.js'
import { saveLegacyTrader } from '../engine/legacyTraders.js'
// Career bible Feature 4 — Career Memoir export (HTML+print → Save as PDF)
import CareerMemoirExport from './CareerMemoirExport.jsx'

function calcLegacyScore(state) {
  const equity = totalEquity(state)
  const ret = (equity - state.initialCash) / state.initialCash
  const closedTrades = state.closedTrades || []
  const wins = closedTrades.filter(t => t.pnl > 0).length
  const winRate = closedTrades.length > 0 ? wins / closedTrades.length : 0
  const stats = state.stats || {}
  const timeline = state.careerTimeline || []
  const jt = state.juniorTrader
  const prestige = (() => {
    const tier = { intern: 0, intern_ii: 0.5, analyst: 1, analyst_ii: 1.5, analyst_iii: 2, vp: 2.5, partner: 3 }
    return tier[state.rank] || 0
  })()

  let score = 0
  // Return (max 30 points)
  score += Math.min(30, Math.max(0, ret * 60))
  // Win rate (max 20 points)
  score += winRate * 20
  // Stats quality (max 20 points)
  score += Math.min(20, ((stats.decision || 0) + (stats.risk || 0) + (stats.knowledge || 0)) / 15)
  // Career milestones (max 15 points)
  score += Math.min(15, timeline.length * 1.5)
  // Legacy — junior trader performance (max 10 points)
  if (jt) score += Math.min(10, Math.max(0, jt.rating / 10))
  // Prestige bonus (max 5 points)
  score += prestige

  return Math.min(100, Math.max(1, Math.round(score)))
}

function legacyLabel(score) {
  if (score >= 90) return { label: 'Legend', colour: '#EEB765', desc: 'A career that will be talked about for decades.' }
  if (score >= 75) return { label: 'Elite', colour: '#EEB765', desc: 'A genuinely outstanding run. Few reach this level.' }
  if (score >= 60) return { label: 'Respected', colour: '#63B3ED', desc: 'A solid career. The desk will remember you well.' }
  if (score >= 45) return { label: 'Competent', colour: '#A6A5A9', desc: 'You did the job. Not every career ends in glory.' }
  if (score >= 30) return { label: 'Mixed', colour: '#F6AD55', desc: 'Highs and lows in equal measure.' }
  return { label: 'Difficult', colour: '#FC8181', desc: 'The market was unkind, or the choices were.' }
}

// The MD's letter cites the actual career — best ticket, worst ticket,
// the city arc, the junior left behind — not a template pleasantry.
function generateRetirementLetter(state) {
  const name = state.name || 'Trader'
  const rank = state.rank || 'analyst'
  const equity = totalEquity(state)
  const pnl = equity - (state.initialCash || state.startingEquity || 10000)
  const trades = state.closedTrades || []
  const years = Math.floor((state.daysPlayed || state.dayIndex || 0) / 260) + 1
  const jt = state.juniorTrader

  const bestTrade = trades.reduce((best, t) => (t.pnl || 0) > (best?.pnl || 0) ? t : best, null)
  const worstTrade = trades.reduce((worst, t) => (t.pnl || 0) < (worst?.pnl || 0) ? t : worst, null)

  const rankLine = {
    intern: 'You arrived an intern and left one. Stranger careers have started better and ended worse.',
    intern_ii: 'You showed enough that people stopped double-checking your tickets. On this floor, that is the compliment.',
    analyst: 'You showed enough that people stopped double-checking your tickets. On this floor, that is the compliment.',
    analyst_ii: 'You came in green and left knowing which end of a forward curve bites.',
    analyst_iii: 'You came in green and left knowing which end of a forward curve bites.',
    junior: 'You came in green and left knowing which end of a forward curve bites.',
    trader: 'You ran a real book and the firm is still standing. The two facts are related.',
    senior: 'Most careers on this floor end quieter than yours. Take that as intended.',
    vp: 'The floor will argue about your calls for years. That is the best that can be said of anyone.',
    partner: 'Partner. There is no higher desk to walk away from.'
  }[rank] || 'You did the job. Not everyone does.'

  const parts = [`${name} — ${years} year${years !== 1 ? 's' : ''} on the desk, and now this. ${rankLine}`]

  if (bestTrade && bestTrade.pnl > 0) {
    const label = bestTrade.tradeName ? `"${bestTrade.tradeName}"` : `the ${bestTrade.commodityId} ${bestTrade.direction || 'trade'}`
    parts.push(`Nobody here has forgotten ${label} — ${fmtUSD(bestTrade.pnl, { decimals: 0 })} on one ticket. The retelling adds ten percent a year. The ledger does not.`)
  }
  if (worstTrade && worstTrade.pnl < 0 && worstTrade !== bestTrade) {
    parts.push(`The ${worstTrade.commodityId} position that cost ${fmtUSD(Math.abs(worstTrade.pnl), { decimals: 0 })} gets left out of the retelling. You came in the next morning anyway. It was noted at the time.`)
  }

  const cityNames = [...new Set([
    ...Object.keys(state.flags?.mdRel || {}),
    state.cityId,
  ])].map(id => CITIES[id]?.name).filter(Boolean)
  if (cityNames.length >= 2) {
    parts.push(`${cityNames.join(', then ')}. The desks change accent. The margin calls do not.`)
  }

  if (jt?.name) {
    parts.push(`${jt.name} runs a book now — rated ${jt.rating}/100 the day you left. That entry sits on your ledger too.`)
  }

  parts.push(pnl >= 0
    ? `You leave the firm ${fmtUSD(pnl, { decimals: 0 })} better than you found it. Accounts settled.`
    : `The book closes ${fmtUSD(Math.abs(pnl), { decimals: 0 })} light. We have agreed not to dwell.`)
  parts.push('Clear the desk by Friday. — The MD')

  return parts.join(' ')
}

function buildShareCode(state, score) {
  const equity = totalEquity(state)
  const summary = {
    n: state.name || 'Trader',
    r: state.rank || '—',
    s: score,
    e: Math.round(equity),
    d: state.daysPlayed || state.dayIndex || 0,
    t: (state.closedTrades || []).length,
  }
  try {
    return btoa(JSON.stringify(summary))
  } catch {
    return '—'
  }
}

const STAGES = ['intro', 'career', 'trades', 'score', 'done']

export default function RetirementScreen() {
  // Career bible Feature 4 — Career Memoir export button (toggles overlay).
  // Hook lives at the top so the Memoir's own modal sits over everything.
  const [showMemoir, setShowMemoir] = React.useState(false)
  const { state, dispatch } = useStore()
  const [stage, setStage] = useState('intro')
  const [ceremonyPhase, setCeremonyPhase] = useState(0)
  const [copied, setCopied] = useState(false)

  const equity = totalEquity(state)
  const ret = (equity - state.initialCash) / state.initialCash
  const closedTrades = state.closedTrades || []
  const wins = closedTrades.filter(t => t.pnl > 0)
  const losses = closedTrades.filter(t => t.pnl <= 0)
  const bigWin = closedTrades.reduce((best, t) => t.pnl > (best?.pnl || -Infinity) ? t : best, null)
  const bigLoss = closedTrades.reduce((worst, t) => t.pnl < (worst?.pnl || Infinity) ? t : worst, null)
  const timeline = state.careerTimeline || []
  const score = calcLegacyScore(state)
  const { label: legLabel, colour, desc } = legacyLabel(score)
  const firm = FIRMS[state.firmId]
  const city = CITIES[state.cityId]
  const jt = state.juniorTrader
  const mdLetter = generateRetirementLetter(state)
  const shareCode = buildShareCode(state, score)
  const years = (((state.daysPlayed || state.dayIndex || 0) / 365)).toFixed(1)

  // Advance ceremony phases when on the 'done' (ceremony) stage
  useEffect(() => {
    if (stage !== 'done') return
    const timers = [
      setTimeout(() => setCeremonyPhase(1), 400),
      setTimeout(() => setCeremonyPhase(2), 2000),
      setTimeout(() => setCeremonyPhase(3), 4000),
    ]
    return () => timers.forEach(clearTimeout)
  }, [stage])

  const advance = () => {
    const idx = STAGES.indexOf(stage)
    if (idx < STAGES.length - 1) setStage(STAGES[idx + 1])
  }

  const startNew = () => {
    saveLegacyTrader(state, 'retirement', { legacyScore: score })
    dispatch({ type: 'RETIRE_CONFIRM', legacyScore: score })
  }

  const copyCode = () => {
    navigator.clipboard.writeText(shareCode).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    })
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg-primary px-4 py-12">
      <AnimatePresence mode="wait">

        {/* Stage 1: Intro */}
        {stage === 'intro' && (
          <motion.div key="intro" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="card max-w-lg w-full p-10 text-center space-y-6">
            <div className="text-micro mono uppercase tracking-[0.4em] text-gold">End of an Era</div>
            <div className="text-cinema font-semibold text-text-primary leading-tight">
              {state.name || 'You'} retires from the desk.
            </div>
            <div className="text-body text-text-secondary leading-relaxed">
              After {state.daysPlayed} days on the trading floor — {years} years — you have decided the time has come.
              The book is flat. The terminal is dark. The desk is quiet.
            </div>
            <div className="text-data text-text-secondary">
              {firm?.name || 'Your firm'} · {city?.name || 'Unknown'} · {state.rank}
            </div>
            <button onClick={advance} className="btn-primary px-8">Begin the retrospective →</button>
          </motion.div>
        )}

        {/* Stage 2: Career summary */}
        {stage === 'career' && (
          <motion.div key="career" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="card max-w-lg w-full p-8 space-y-5">
            <div className="text-micro mono uppercase tracking-wider text-text-secondary">Career Summary</div>
            <div className="grid grid-cols-2 gap-3 text-data">
              <Kpi label="Final Equity" value={fmtUSD(equity, { decimals: 0 })} colour={ret >= 0 ? 'text-profit' : 'text-loss'} />
              <Kpi label="Total Return" value={fmtPct(ret)} colour={ret >= 0 ? 'text-profit' : 'text-loss'} />
              <Kpi label="Days Traded" value={state.daysPlayed} />
              <Kpi label="Final Rank" value={state.rank} />
              <Kpi label="Trades Closed" value={closedTrades.length} />
              <Kpi label="Win Rate" value={closedTrades.length > 0 ? `${((wins.length / closedTrades.length) * 100).toFixed(0)}%` : '—'} />
            </div>
            {jt && (
              <div className="p-3 rounded-lg bg-bg-secondary border border-border">
                <div className="text-micro text-text-secondary uppercase">Junior Trader Legacy</div>
                <div className="text-data mt-1">{jt.name} finished with a {jt.rating}/100 rating and {fmtUSD(jt.pnl, { sign: true, decimals: 0 })} P&L.</div>
              </div>
            )}
            {timeline.length > 0 && (
              <div>
                <div className="text-micro text-text-secondary uppercase mb-2">Career Milestones</div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {timeline.slice(-6).reverse().map((t, i) => (
                    <div key={i} className="flex gap-2 text-data">
                      <span className="mono text-gold w-14 shrink-0">D{t.day}</span>
                      <span className="text-text-secondary">{t.text}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="flex justify-end">
              <button onClick={advance} className="btn-primary">Trade record →</button>
            </div>
          </motion.div>
        )}

        {/* Stage 3: Hall of Trades */}
        {stage === 'trades' && (
          <motion.div key="trades" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="card max-w-lg w-full p-8 space-y-5">
            <div className="text-micro mono uppercase tracking-wider text-text-secondary">Hall of Trades</div>
            {bigWin && (
              <div className="p-4 rounded-lg border border-profit/30 bg-profit/5">
                <div className="text-micro text-profit uppercase tracking-wider">Best Trade</div>
                <div className="text-h font-semibold mt-1">
                  {bigWin.tradeName ? `"${bigWin.tradeName}"` : `${bigWin.commodityId} ${bigWin.direction}`}
                </div>
                <div className="mono text-profit mt-1">{fmtUSD(bigWin.pnl, { sign: true, decimals: 0 })}</div>
                <div className="text-micro text-text-secondary mt-1">Day {bigWin.openedDay} → {bigWin.exitDay}</div>
              </div>
            )}
            {bigLoss && (
              <div className="p-4 rounded-lg border border-loss/30 bg-loss/5">
                <div className="text-micro text-loss uppercase tracking-wider">Worst Trade</div>
                <div className="text-h font-semibold mt-1">
                  {bigLoss.commodityId} {bigLoss.direction}
                </div>
                <div className="mono text-loss mt-1">{fmtUSD(bigLoss.pnl, { sign: true, decimals: 0 })}</div>
                <div className="text-micro text-text-secondary mt-1">Day {bigLoss.openedDay} → {bigLoss.exitDay}</div>
              </div>
            )}
            <div className="grid grid-cols-2 gap-2 text-data">
              <Kpi label="Winning trades" value={wins.length} colour="text-profit" />
              <Kpi label="Losing trades" value={losses.length} colour="text-loss" />
              <Kpi label="Best win streak" value={state.personalBests?.longestWinStreak ?? '—'} />
              <Kpi label="Biggest single win" value={state.personalBests?.biggestWin > 0 ? fmtUSD(state.personalBests.biggestWin, { decimals: 0 }) : '—'} colour="text-profit" />
            </div>
            <div className="flex justify-end">
              <button onClick={advance} className="btn-primary">Legacy score →</button>
            </div>
          </motion.div>
        )}

        {/* Stage 4: Legacy score */}
        {stage === 'score' && (
          <motion.div key="score" initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
            className="card max-w-lg w-full p-10 text-center space-y-6"
            style={{ boxShadow: `0 0 60px ${colour}22` }}>
            <div className="text-micro mono uppercase tracking-[0.4em] text-text-secondary">Legacy Score</div>
            <motion.div
              initial={{ scale: 0.5 }} animate={{ scale: 1 }}
              transition={{ type: 'spring', delay: 0.2 }}
              className="text-[80px] font-bold mono"
              style={{ color: colour }}
            >
              {score}
            </motion.div>
            <div className="text-h font-semibold" style={{ color: colour }}>{legLabel}</div>
            <div className="text-body text-text-secondary leading-relaxed">{desc}</div>
            <div className="text-data text-text-secondary italic">
              "{state.name || 'The trader'} spent {state.daysPlayed} days on the floor.
              {ret >= 0.5 ? ' The returns were exceptional.' : ret >= 0.1 ? ' The returns were solid.' : ret >= 0 ? ' The returns were modest.' : ' The returns were disappointing.'}
              {jt ? ` They mentored ${jt.name}, leaving a mark on the next generation.` : ''}
              The desk remembers."
            </div>
            <button onClick={advance} className="btn-primary px-8">One last thing →</button>
          </motion.div>
        )}

        {/* Stage 5: Full ceremony */}
        {stage === 'done' && (
          <motion.div key="done" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="max-w-lg w-full space-y-6">

            {/* Phase 0 → 1: Career Complete header */}
            <AnimatePresence>
              {ceremonyPhase >= 0 && (
                <motion.div
                  key="header"
                  initial={{ opacity: 0, y: -20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8 }}
                  className="card p-8 text-center space-y-3"
                  style={{ boxShadow: `0 0 40px ${colour}33` }}
                >
                  <div className="text-micro mono uppercase tracking-[0.5em] text-gold">Career Complete</div>
                  <div className="text-cinema font-bold text-text-primary">{state.name || 'Trader'}</div>
                  <div className="flex justify-center gap-3 text-data text-text-secondary flex-wrap">
                    <span className="chip border-gold text-gold">{state.rank}</span>
                    <span>{city?.name || 'Unknown'}</span>
                    <span>·</span>
                    <span>{years} years</span>
                  </div>
                  <div className="text-[40px] font-bold mono mt-2" style={{ color: colour }}>{score}</div>
                  <div className="text-data font-semibold" style={{ color: colour }}>{legLabel}</div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Phase 2: Career highlight stats */}
            <AnimatePresence>
              {ceremonyPhase >= 2 && (
                <motion.div
                  key="stats"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7 }}
                  className="card p-6 space-y-4"
                >
                  <div className="text-micro mono uppercase tracking-wider text-text-secondary">Career Highlights</div>
                  <div className="grid grid-cols-2 gap-3">
                    <Kpi label="Final Equity" value={fmtUSD(equity, { decimals: 0 })} colour={ret >= 0 ? 'text-profit' : 'text-loss'} />
                    <Kpi label="Total P&L" value={fmtUSD(equity - state.initialCash, { sign: true, decimals: 0 })} colour={ret >= 0 ? 'text-profit' : 'text-loss'} />
                    <Kpi label="Total Trades" value={closedTrades.length} />
                    <Kpi label="Win Rate" value={closedTrades.length > 0 ? `${((wins.length / closedTrades.length) * 100).toFixed(0)}%` : '—'} />
                  </div>
                  {bigWin && (
                    <div className="p-3 rounded-lg border border-profit/30 bg-profit/5 text-data">
                      <div className="text-micro text-profit uppercase tracking-wider mb-1">Best Trade</div>
                      <div className="font-semibold">
                        {bigWin.tradeName ? `"${bigWin.tradeName}"` : `${bigWin.commodityId} ${bigWin.direction}`}
                      </div>
                      <div className="mono text-profit">{fmtUSD(bigWin.pnl, { sign: true, decimals: 0 })}</div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>

            {/* Phase 3: MD Letter + share + button */}
            <AnimatePresence>
              {ceremonyPhase >= 3 && (
                <motion.div
                  key="ceremony"
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.7 }}
                  className="space-y-4"
                >
                  {/* MD Letter */}
                  <div className="card p-6 border border-gold/20 space-y-3">
                    <div className="text-micro mono uppercase tracking-wider text-gold">A Letter from the MD</div>
                    <p className="text-data text-text-secondary leading-relaxed italic">
                      "{mdLetter}"
                    </p>
                  </div>

                  {/* Share code */}
                  <div className="card p-4 bg-bg-secondary space-y-2">
                    <div className="text-micro uppercase tracking-wider text-text-secondary">Career Summary Code</div>
                    <div className="flex gap-2 items-center">
                      <code className="flex-1 text-micro font-mono text-text-secondary bg-bg-primary rounded px-2 py-1 truncate">
                        {shareCode}
                      </code>
                      <button
                        onClick={copyCode}
                        className="text-micro px-3 py-1 rounded border border-border text-text-secondary hover:text-text-primary transition-colors shrink-0"
                      >
                        {copied ? 'Copied!' : 'Copy'}
                      </button>
                    </div>
                    <div className="text-micro text-text-secondary opacity-60">Share your career code with classmates or instructors.</div>
                  </div>

                  {/* New career bonus */}
                  <div className="card p-4 rounded-lg bg-bg-secondary border border-gold/30">
                    <div className="text-micro text-gold uppercase tracking-wider">New career bonus</div>
                    <div className="text-data mt-1">+{Math.round(score / 10) * 500} starting capital · "Veteran" reputation tag</div>
                  </div>

                  {/* Final action */}
                  <div className="text-center pb-4 space-y-3">
                    <button
                      onClick={() => setShowMemoir(true)}
                      className="block mx-auto px-8 py-2.5 rounded-full text-data font-semibold"
                      style={{
                        background: 'rgba(238,183,101,0.12)',
                        color: '#F2C778',
                        border: '1px solid rgba(238,183,101,0.40)',
                      }}
                    >
                      Export career memoir (PDF) →
                    </button>
                    <button onClick={startNew} className="btn-primary px-10 py-3 text-body">
                      Begin a new career →
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}

      </AnimatePresence>

      {showMemoir && <CareerMemoirExport onClose={() => setShowMemoir(false)} />}
    </div>
  )
}

function Kpi({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-2 border border-border">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className={`mono text-data ${colour || ''}`}>{value ?? '—'}</div>
    </div>
  )
}
