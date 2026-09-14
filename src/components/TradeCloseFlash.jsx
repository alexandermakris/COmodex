// Post-close dramatic beat. Full-screen flash (green/red) fades in for ~350ms
// then settles into a card with an animated P&L ticker counting from 0 up to
// the final number, a one-line narrative, and an extra-loud badge if a
// personal best was broken.
//
// F10: Career-defining trades get a golden full-screen treatment with a formal trade name.
// F2:  "See breakdown" button opens TradePostMortem for decision-quality debrief.

import React, { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD, fmtPct } from '../utils/format.js'
import TradePostMortem from './TradePostMortem.jsx'
import TradeCoachPanel from './TradeCoachPanel.jsx'
import { useSound } from '../utils/useSound.js'

function getWhyExplanation(flash, state) {
  if (!flash) return null
  const v = state?.variables || {}
  const { commodityId, direction, pnl } = flash
  const won = pnl >= 0

  const explanations = {
    // Qualitative only for the chain-owned variables. `eia` and `refinery` are
    // the physical chain's TRUE running values, written every day by
    // deriveVarPatch — and the Intel page sells exactly those numbers as a
    // paid, error-banded nowcast that only firms up on print day. Printing
    // `${v.eia.toFixed(1)}mb` here handed the player the real figure on any
    // crude close, days ahead of the print, which is the belief-only rule
    // broken in the one place no test was looking. The direction is fair
    // colour after the fact; the number is not ours to give.
    CRUDE: {
      long: {
        won: `The barrel found bids while you were long${v.opec != null ? ` — OPEC compliance holding near ${v.opec.toFixed(0)}%` : ''}.`,
        lost: `Supply came back faster than your long allowed for.`
      },
      short: {
        won: `Length came out of the market while you were short — supply overwhelmed demand.`,
        lost: `The barrel squeezed higher against your short.`
      }
    },
    NATGAS: {
      long: {
        won: `Storage deficit of ${Math.abs(v.storage?.toFixed(0))}% below seasonal norms drove the move.`,
        lost: `Storage was more comfortable than expected — mild weather hurt your long.`
      },
      short: {
        won: `Warm weather reduced heating demand, validating your short.`,
        lost: `Storage tightened unexpectedly, squeezing your short.`
      }
    },
    GOLD: {
      long: {
        won: v.realRate < 0
          ? `Negative real rates (${v.realRate?.toFixed(1)}%) are gold's sweet spot — your long captured the move.`
          : `Safe-haven demand carried your long.`,
        lost: `Rising real rates (${v.realRate?.toFixed(1)}%) were a headwind for your gold long.`
      },
      short: {
        won: `Rising real rates compressed the gold premium — your short paid off.`,
        lost: `Safe-haven demand and soft real rates worked against your gold short.`
      }
    },
    COPPER: {
      long: {
        won: `Chinese PMI at ${v.pmi?.toFixed(1)} confirmed manufacturing expansion — copper followed.`,
        lost: `PMI disappointed at ${v.pmi?.toFixed(1)} — demand weaker than your thesis expected.`
      },
      short: {
        won: `PMI slipped below 50, confirming the demand slowdown you positioned for.`,
        lost: `PMI surprised to the upside, squeezing your copper short.`
      }
    },
    WHEAT: {
      long: {
        won: `Supply disruption index stayed elevated (${v.blackSea?.toFixed(1)}) — your long benefited.`,
        lost: `Weather improved and supply concerns faded, working against your wheat long.`
      },
      short: {
        won: `Harvest conditions improved, easing supply fears and validating your short.`,
        lost: `Supply disruptions persisted — market tighter than expected.`
      }
    }
  }

  const commodity = commodityId?.toUpperCase()
  const dir = direction?.toLowerCase()
  const outcome = won ? 'won' : 'lost'

  try {
    const entry = explanations[commodity]?.[dir]
    if (!entry) return null
    return typeof entry[outcome] === 'string' ? entry[outcome] : entry[outcome]
  } catch {
    return null
  }
}

const BEST_LABEL = {
  biggestWin:       'NEW BEST: Biggest Winner',
  biggestLoss:      'NEW LOW: Biggest Loss',
  longestWinStreak: 'NEW BEST: Longest Win Streak'
}

export default function TradeCloseFlash() {
  const { state, dispatch } = useStore()
  const f = state.tradeFlash
  const [dismissed, setDismissed] = useState(false)
  const [showPostMortem, setShowPostMortem] = useState(false)
  const [showCoach, setShowCoach] = useState(false)
  const { playProfit, playLoss, playCareerDefining } = useSound()

  useEffect(() => {
    if (f) {
      setDismissed(false)
      setShowPostMortem(false)
      setShowCoach(false)
      // F14: Play sound on trade close
      if (f.isCareerDefining) playCareerDefining()
      else if (f.pnl >= 0) playProfit()
      else playLoss()
    }
  }, [f?.id])

  if (!f || dismissed) return null
  const c = COMMODITIES[f.commodityId]
  const positive = f.pnl >= 0

  const close = () => {
    setDismissed(true)
    setTimeout(() => dispatch({ type: 'CLEAR_TRADE_FLASH' }), 250)
  }

  // F10: career-defining trades get a distinct gold treatment
  if (f.isCareerDefining) {
    return (
      <>
        <AnimatePresence>
          <motion.div key={f.id}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            style={{ background: positive
              ? 'radial-gradient(ellipse at 50% 40%, rgba(238,183,101,0.35), rgba(0,0,0,0.92))'
              : 'radial-gradient(ellipse at 50% 40%, rgba(252,129,129,0.30), rgba(0,0,0,0.92))' }}>
            <motion.div
              initial={{ scale: 0.88, y: 30 }} animate={{ scale: 1, y: 0 }}
              className="card w-full max-w-lg p-8 space-y-4 text-center border-gold/70"
              style={{ boxShadow: '0 0 70px rgba(238,183,101,0.40)' }}>
              <div className="text-micro mono uppercase tracking-[0.4em] text-gold">Career-Defining Trade</div>
              {f.tradeName && (
                <div className="flex flex-col items-center gap-1">
                  <div className="text-h font-semibold text-gold italic">"{f.tradeName}"</div>
                  {/* Career bible Feature 19 — Player-named markets.
                      Player can override the auto-generated name. The new name
                      surfaces in CommodTimes / Society Page / timeline. */}
                  <button
                    onClick={() => {
                      const next = window.prompt(
                        'Name this trade — it\'ll show up in your timeline and the press will reference it.',
                        f.tradeName
                      )
                      if (next && next.trim() && next.trim() !== f.tradeName) {
                        dispatch({ type: 'RENAME_TRADE', tradeId: f.id, name: next, day: f.day })
                      }
                    }}
                    className="text-micro text-gold/70 hover:text-gold underline"
                  >
                    Rename
                  </button>
                </div>
              )}
              <div className="text-data text-text-secondary">
                <span style={{ color: c.colour }}>{c.symbol}</span>
                <span className="mx-2">·</span>
                <span className={positive ? 'text-profit' : 'text-loss'}>{f.direction.toUpperCase()}</span>
              </div>
              <PnLTicker target={f.pnl} positive={positive} />
              <div className={`mono text-data ${positive ? 'text-profit' : 'text-loss'}`}>{fmtPct(f.move)} move</div>
              {f.brokeBest && (
                <motion.div initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.5, type: 'spring' }}
                  className="mx-auto chip border-gold text-gold animate-pulseGold inline-block">
                  ★ {BEST_LABEL[f.brokeBest]}
                </motion.div>
              )}
              <div className="text-data italic text-text-secondary leading-relaxed">{f.narrative}</div>
              {(() => {
                const why = getWhyExplanation(f, state)
                if (!why) return null
                return (
                  <div className="text-micro text-text-secondary bg-bg-secondary rounded-lg p-3 text-left border border-border">
                    <div className="text-[10px] uppercase tracking-wider text-text-secondary/60 mb-1">Why this happened</div>
                    <div className="leading-relaxed">{why}</div>
                  </div>
                )
              })()}
              <div className="flex gap-3 justify-center flex-wrap">
                {f.retrospective && (
                  <button onClick={() => setShowPostMortem(true)} className="btn text-micro">
                    See breakdown
                  </button>
                )}
                <button onClick={() => setShowCoach(true)} className="btn text-micro">📋 Get coached</button>
                <button onClick={close} className="btn-primary">Continue</button>
              </div>
            </motion.div>
          </motion.div>
        </AnimatePresence>
        {showPostMortem && (
          <TradePostMortem flash={f} onClose={() => setShowPostMortem(false)} />
        )}
        {showCoach && (
          <TradeCoachPanel
            flash={{ ...f, holdDays: f.entryDay != null ? (state.dayIndex - f.entryDay) : null }}
            onClose={() => setShowCoach(false)}
          />
        )}
      </>
    )
  }

  return (
    <>
      <AnimatePresence>
        <motion.div key={f.id}
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          style={{
            background: positive
              ? 'radial-gradient(ellipse at center, rgba(72,187,120,0.25), rgba(0,0,0,0.85))'
              : 'radial-gradient(ellipse at center, rgba(252,129,129,0.25), rgba(0,0,0,0.85))'
          }}>
          <motion.div
            initial={{ scale: 0.9, y: 20 }} animate={{ scale: 1, y: 0 }}
            className="card w-full max-w-lg p-8 space-y-4 text-center"
            style={{
              borderColor: positive ? '#48BB78' : '#FC8181',
              boxShadow: positive ? '0 0 40px rgba(72,187,120,0.35)' : '0 0 40px rgba(252,129,129,0.35)'
            }}>
            <div className="text-text-secondary text-micro uppercase tracking-[0.3em]">
              {positive ? 'Position Closed — Profit' : 'Position Closed — Loss'}
            </div>
            <div className="text-h">
              <span style={{ color: c.colour }}>{c.symbol}</span>
              <span className="text-text-secondary mx-2">·</span>
              <span className={positive ? 'text-profit' : 'text-loss'}>{f.direction.toUpperCase()}</span>
            </div>
            <PnLTicker target={f.pnl} positive={positive} />
            <div className={`mono text-data ${positive ? 'text-profit' : 'text-loss'}`}>{fmtPct(f.move)} move</div>
            {f.brokeBest && (
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                transition={{ delay: 0.5, type: 'spring' }}
                className="mx-auto chip border-gold text-gold animate-pulseGold inline-block">
                ★ {BEST_LABEL[f.brokeBest]}
              </motion.div>
            )}
            <div className="text-data italic text-text-secondary leading-relaxed">{f.narrative}</div>
            {(() => {
              const why = getWhyExplanation(f, state)
              if (!why) return null
              return (
                <div className="text-micro text-text-secondary bg-bg-secondary rounded-lg p-3 text-left border border-border">
                  <div className="text-[10px] uppercase tracking-wider text-text-secondary/60 mb-1">Why this happened</div>
                  <div className="leading-relaxed">{why}</div>
                </div>
              )
            })()}
            {state.deskReaction && state.deskReaction.tradeId === f.entryDay?.toString() || true ? null : null}
            {state.deskReaction && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.2 }}
                className="text-micro text-text-secondary italic border-t border-border pt-3 mt-1">
                {state.deskReaction.text}
              </motion.div>
            )}
            <div className="flex gap-3 justify-center flex-wrap">
              {f.retrospective && (
                <button onClick={() => setShowPostMortem(true)} className="btn text-micro">
                  See breakdown
                </button>
              )}
              <button onClick={() => setShowCoach(true)} className="btn text-micro">📋 Get coached</button>
              <button onClick={() => { close(); dispatch({ type: 'CLEAR_DESK_REACTION' }) }} className="btn-primary mt-2">Continue</button>
            </div>
          </motion.div>
        </motion.div>
      </AnimatePresence>
      {showPostMortem && (
        <TradePostMortem flash={f} onClose={() => setShowPostMortem(false)} />
      )}
      {showCoach && (
        <TradeCoachPanel
          flash={{ ...f, holdDays: f.entryDay != null ? (state.dayIndex - f.entryDay) : null }}
          onClose={() => setShowCoach(false)}
        />
      )}
    </>
  )
}

function PnLTicker({ target, positive }) {
  const [value, setValue] = useState(0)
  const startRef = useRef(null)
  useEffect(() => {
    const duration = 1100
    const start = performance.now()
    startRef.current = start
    let raf
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration)
      const eased = 1 - Math.pow(1 - t, 3)
      setValue(target * eased)
      if (t < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])
  return (
    <div className={`mono text-cinema font-bold ${positive ? 'text-profit' : 'text-loss'}`}>
      {fmtUSD(value, { sign: true, decimals: 0 })}
    </div>
  )
}
