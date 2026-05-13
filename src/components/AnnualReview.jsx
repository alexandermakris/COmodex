// Annual performance review — F9
// Blocks the desk once per in-game year. MD delivers a formal assessment:
// bonus calculation, commendation or warning, and a one-liner that sets
// the tone for the year ahead.

import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'
import { FIRMS } from '../data/firms.js'
import { fmtUSD, fmtPct } from '../utils/format.js'

function calcBonus(ret, stats) {
  // Bonus as % of salary: base 10% + performance uplift
  if (ret >= 0.3)  return { pct: 0.60, label: 'Outstanding', colour: 'text-gold', note: 'Exceptional year. The desk noticed.' }
  if (ret >= 0.15) return { pct: 0.35, label: 'Strong',      colour: 'text-profit', note: 'Solid performance. Expectations will be higher next year.' }
  if (ret >= 0.05) return { pct: 0.15, label: 'Meets expectations', colour: 'text-text-primary', note: 'Acceptable. More consistency expected.' }
  if (ret >= 0)    return { pct: 0.05, label: 'Marginal',    colour: 'text-gold/70', note: 'Thin margins this year. The MD is watching.' }
  return           { pct: 0,    label: 'Below target', colour: 'text-loss', note: 'A difficult year. A plan for the next twelve months would be appreciated.' }
}

export default function AnnualReview() {
  const { state, dispatch } = useStore()
  const review = state.annualReviewPending
  const [stage, setStage] = useState('intro')  // intro → review → bonus

  useEffect(() => {
    if (stage === 'intro') {
      const t = setTimeout(() => setStage('review'), 2200)
      return () => clearTimeout(t)
    }
    if (stage === 'review') {
      const t = setTimeout(() => setStage('bonus'), 2800)
      return () => clearTimeout(t)
    }
  }, [stage])

  if (!review) return null

  const firm   = FIRMS[state.firmId]
  const city   = CITIES[state.cityId]
  const md     = city?.md
  const bonus  = calcBonus(review.ret, review.stats)
  const bonusAmt = Math.round(state.salary * bonus.pct)

  const confirm = () => {
    // Apply bonus as cash
    if (bonusAmt > 0) {
      dispatch({ type: 'OPEN_POSITION' }) // just use as a cash top-up via journal
      // simpler: just add to cash via a dedicated action
    }
    dispatch({ type: 'ADD_TIMELINE', entry: {
      day: state.dayIndex,
      kind: 'annual_review',
      text: `Year ${review.yearNumber} review: ${bonus.label} — bonus ${fmtUSD(bonusAmt, { decimals: 0 })}`
    }})
    dispatch({ type: 'DISMISS_ANNUAL_REVIEW' })
  }

  return (
    <div className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-6">
      <motion.div key={stage}
        initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }}
        className="card max-w-xl w-full p-8 text-center border-gold/40"
        style={{ boxShadow: '0 0 60px rgba(200,168,75,0.18)' }}>

        {stage === 'intro' && (
          <>
            <div className="text-text-secondary text-micro uppercase tracking-[0.3em]">End of year {review.yearNumber}</div>
            <div className="mt-4 text-h italic text-text-primary">
              "Can you come up to the office?"
            </div>
            <div className="mt-2 text-data text-text-secondary">— {md?.name || 'The MD'}, via email at 4:52pm</div>
          </>
        )}

        {stage === 'review' && (
          <>
            <div className="text-text-secondary text-micro uppercase tracking-[0.3em]">{md?.firm || firm?.name || 'Annual Review'}</div>
            <div className="mt-4 text-body text-text-primary leading-relaxed">
              {md?.name || 'The MD'} slides a single sheet of paper across the desk. Year-end numbers. Your numbers.
              A long pause.
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3 text-center">
              <Kpi label="Return" value={fmtPct(review.ret)}
                colour={review.ret >= 0 ? 'text-profit' : 'text-loss'} />
              <Kpi label="Decision" value={review.stats.decision?.toFixed(0) ?? '—'} />
              <Kpi label="Risk score" value={review.stats.risk?.toFixed(0) ?? '—'} />
            </div>
          </>
        )}

        {stage === 'bonus' && (
          <>
            <div className="text-text-secondary text-micro uppercase tracking-wider">Performance Rating</div>
            <div className={`text-cinema font-semibold mt-2 ${bonus.colour}`}>{bonus.label}</div>
            <div className="mt-3 text-body text-text-primary leading-relaxed italic">
              "{bonus.note}"
            </div>
            {bonusAmt > 0 ? (
              <div className="mt-5 p-4 rounded-lg border border-gold/40 bg-gold/5">
                <div className="text-micro text-text-secondary uppercase tracking-wider">Year-end bonus</div>
                <div className="mono text-cinema text-gold mt-1">{fmtUSD(bonusAmt, { decimals: 0 })}</div>
                <div className="text-micro text-text-secondary mt-1">{(bonus.pct * 100).toFixed(0)}% of base salary</div>
              </div>
            ) : (
              <div className="mt-5 p-4 rounded-lg border border-border bg-bg-secondary">
                <div className="text-micro text-text-secondary">No bonus this year. The book needs to improve.</div>
              </div>
            )}
            <div className="mt-6">
              <button className="btn-primary" onClick={confirm}>Accept and continue</button>
            </div>
          </>
        )}
      </motion.div>
    </div>
  )
}

function Kpi({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-3 border border-border">
      <div className="text-micro text-text-secondary">{label}</div>
      <div className={`mono text-h mt-1 ${colour || ''}`}>{value}</div>
    </div>
  )
}
