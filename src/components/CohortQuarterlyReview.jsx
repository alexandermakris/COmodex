// CohortQuarterlyReview.jsx — Career v2 Phase 3: the 60-day cinematic.
//
// Sibling of the existing QuarterlyReview.jsx (which does formal MD
// assessment every 90 days). This is the cohort league-table moment —
// where you stand vs the 5 named peers at your firm at your rank.
//
// Triggered by the reducer setting state.pendingCohortReview to a
// payload; modal renders + dismisses via DISMISS_COHORT_REVIEW.

import React, { useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { rankedCohort } from '../engine/careerCohort.js'
import { sfx } from '../utils/sound.js'

function mdReadFor(position, total, ret, name) {
  const first = (name || 'Trader').split(' ')[0]
  if (position === 1) {
    if (ret > 0.05) return `${first}, you owned the quarter. The whole desk noticed. Keep the discipline; don't get drunk on it.`
    return `${first}, top of the cohort with consistency. The partners noticed. We see you.`
  }
  if (position <= Math.ceil(total / 3)) {
    if (ret > 0.03) return `${first}, you're in the promotion zone. Sustain this and the conversation changes by year-end.`
    return `${first}, holding the upper third. Quiet quarters compound — keep doing what's working.`
  }
  if (position >= total - 1) {
    if (ret < -0.02) return `${first}, this was a hard quarter. The desk wants to see the trade thesis — not the P&L recovery, the framework.`
    return `${first}, bottom of the rail. Not the end of the world; next quarter is yours to claim back.`
  }
  return `${first}, mid-pack. The desk wants a tiebreaker — show us something distinctive this next quarter.`
}

export default function CohortQuarterlyReview() {
  const { state, dispatch } = useStore()
  const payload = state.pendingCohortReview
  const cohort = state.careerCohort

  const ranked = useMemo(() => cohort ? rankedCohort(cohort) : [], [cohort])
  const me = ranked.find(r => r.isPlayer)
  const mdLine = useMemo(
    () => me ? mdReadFor(me.position, ranked.length, me.return, state.name) : '',
    [me, ranked.length, state.name],
  )

  useEffect(() => {
    if (payload) sfx.cinematic()
  }, [!!payload])

  if (!payload || !cohort || ranked.length === 0) return null
  const quarterLabel = `Q${payload.quarterIndex || 1}`

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-[80] flex items-center justify-center p-4"
        style={{ background: 'rgba(5,8,16,0.92)' }}
      >
        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          className="rounded-3xl w-full max-w-2xl overflow-hidden"
          style={{
            background: 'linear-gradient(165deg, #14110A 0%, #071017 60%, #050810 100%)',
            border: '1px solid rgba(238,183,101,0.45)',
            boxShadow: '0 24px 60px -16px rgba(0,0,0,0.6)',
          }}
        >
          <div className="px-7 py-7">
            <div
              className="mb-2"
              style={{
                color: '#F2C778',
                fontSize: 10,
                letterSpacing: '0.32em',
                textTransform: 'uppercase',
                fontFamily: 'JetBrains Mono, monospace',
              }}
            >
              Cohort review · {quarterLabel}
            </div>
            <h1
              className="mb-5"
              style={{
                color: '#FCFBFA',
                fontFamily: 'Playfair Display, serif',
                fontSize: 'clamp(2rem, 5vw, 2.8rem)',
                fontWeight: 500,
                lineHeight: 1.05,
                letterSpacing: '-0.02em',
              }}
            >
              {me ? `#${me.position} of ${ranked.length}.` : 'The desk publishes.'}
            </h1>

            <div className="flex flex-col gap-1.5 mb-5">
              {ranked.map((r, i) => (
                <motion.div
                  key={r.memberId}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.2 + i * 0.08 }}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg"
                  style={{
                    background: r.isPlayer ? 'rgba(238,183,101,0.12)' : 'rgba(255,255,255,0.03)',
                    border: r.isPlayer ? '1px solid rgba(238,183,101,0.40)' : '1px solid rgba(45,55,72,0.5)',
                  }}
                >
                  <div
                    className="w-7 tabular-nums text-right"
                    style={{
                      color: r.position === 1 ? '#F2C778' : (r.isPlayer ? '#F2C778' : '#85858A'),
                      fontFamily: 'JetBrains Mono, monospace',
                      fontSize: 14,
                      fontWeight: r.position === 1 || r.isPlayer ? 700 : 400,
                    }}
                  >
                    #{r.position}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div
                      className="truncate"
                      style={{
                        color: '#FCFBFA',
                        fontFamily: 'Playfair Display, serif',
                        fontSize: 14,
                        fontWeight: r.isPlayer ? 600 : 400,
                      }}
                    >
                      {r.name}
                      {r.isPlayer && (
                        <span
                          className="ml-1.5 text-[9px] px-1.5 py-0.5 rounded-full align-middle"
                          style={{ color: '#F2C778', background: 'rgba(238,183,101,0.15)', border: '1px solid rgba(238,183,101,0.35)' }}
                        >
                          YOU
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <div
                      className="tabular-nums"
                      style={{
                        color: r.return >= 0 ? '#48BB78' : '#FC8181',
                        fontFamily: 'JetBrains Mono, monospace',
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {r.return >= 0 ? '+' : ''}{(r.return * 100).toFixed(1)}%
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 + ranked.length * 0.08 + 0.2 }}
              className="px-4 py-3 rounded-xl mb-5 italic"
              style={{
                background: 'rgba(0,0,0,0.25)',
                border: '1px solid rgba(45,55,72,0.5)',
                color: '#D3D2D2',
                fontFamily: 'Playfair Display, serif',
                fontSize: 15,
                lineHeight: 1.5,
              }}
            >
              "{mdLine}"
              <div className="mt-1 text-[11px] not-italic" style={{ color: '#85858A', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                — Your MD
              </div>
            </motion.div>

            <button
              onClick={() => dispatch({ type: 'DISMISS_COHORT_REVIEW' })}
              className="w-full px-4 py-3 rounded-full font-medium transition-colors"
              style={{
                background: '#EEB765',
                color: '#050B13',
                fontFamily: 'JetBrains Mono, monospace',
                fontSize: 13,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
              }}
            >
              Next quarter starts tomorrow →
            </button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
