// AnnualReview.jsx — the year-end review, per design/references/
// 15_Annual_Review_Promotion.png. All figures are the real F9 snapshot
// (state.annualReviewPending: yearNumber / startEquity / equity / ret /
// stats / rank / salary); the MD is the city's real managing director.
//
// This screen is a pure debrief — it does not pay a bonus. Compensation
// is the engine's existing year-end mechanic (state.yearEndBonus, queued
// by the same year-boundary step in socialStep.js and paid out by the
// separate YearEndBonus screen DailyLoop renders right after this one is
// dismissed). An earlier version of this screen dispatched its own bonus
// into personalWealth, which double-paid every year-end alongside that
// flow — dropped in favor of the one real mechanism.

import React from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { CITIES } from '../data/cities.js'
import { rankById } from '../engine/ranks.js'
import { deskLabelForFirm } from '../data/firms.js'
import { fmtUSD } from '../utils/format.js'
import { RefIcon, ref, RefLabel, RefFooter } from './shared/RefKit.jsx'
import { sfx } from '../utils/sound.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const RED = '#E0564C'

export default function AnnualReview({ onNav }) {
  const { state, dispatch } = useStore()
  const review = state.annualReviewPending
  if (!review) return null

  const city = CITIES[state.cityId]
  const rank = rankById(state.rank)
  // review.rank is state.rank as of the year-boundary tick — by display
  // time state.rank still equals it (the day route is blocked until this
  // is confirmed), so comparing the two is never true. A promotion during
  // the reviewed year is instead detected from when the rank last changed:
  // lastPromotionDay starts equal to a fresh career's starting dayIndex
  // (not a real promotion), so a strict `>` excludes that initial value
  // landing exactly on the window boundary.
  const yearStartDay = state.dayIndex - 365
  const promoted = typeof state.lastPromotionDay === 'number' && state.lastPromotionDay > yearStartDay
  const pnl = (review.equity ?? 0) - (review.startEquity ?? 0)
  const ret = Number.isFinite(review.ret) ? review.ret : 0

  const s = review.stats || {}
  const riskLabel = (s.risk ?? 65) >= 85 ? 'Strong' : (s.risk ?? 65) >= 60 ? 'Steady' : 'Loose'
  const d = s.decision || 0
  const grade = d >= 60 ? 'A' : d >= 45 ? 'A−' : d >= 32 ? 'B+' : d >= 20 ? 'B' : d >= 10 ? 'B−' : 'C+'
  const repScore = Math.round((((state.reputation ?? 0) + 20) / 40) * 100)
  const objs = state.rankObjectives?.objectives || []
  const objsDone = objs.filter(o => o.done).length

  const fmtPnl = `${pnl < 0 ? '−' : '+'}$${Math.abs(pnl) >= 1e6 ? (Math.abs(pnl) / 1e6).toFixed(1) + 'm' : Math.round(Math.abs(pnl)).toLocaleString('en-US')}`
  const tiles = [
    { l: 'Career P&L', v: fmtPnl, c: pnl >= 0 ? GREEN : RED, icon: 'trend' },
    { l: 'Risk discipline', v: riskLabel, icon: 'shield' },
    { l: 'Decision quality', v: grade, icon: 'star' },
    { l: 'Desk reputation', v: `${repScore}/100`, icon: 'globe' },
    { l: 'Objectives completed', v: objs.length ? `${objsDone} of ${objs.length}` : '—', icon: 'target' },
  ]

  const mdQuote = promoted
    ? 'You’ve shown outstanding judgment and poise in complex markets. You’re ready for a larger mandate. Earn it.'
    : ret >= 0.15
      ? 'A strong year. The desk sees the consistency — keep the discipline and the mandate will follow.'
      : ret >= 0
        ? 'A workmanlike year. Protect the downside and press the edge harder in the next twelve months.'
        : 'A difficult year. I want a written plan for the next quarter on my desk by Monday.'
  const mdInitials = (city?.md?.name || 'MD').replace(/[^A-Za-z ]/g, '').split(/\s+/).filter(Boolean).map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const confirm = () => {
    sfx.achievement()
    dispatch({ type: 'ADD_TIMELINE', entry: {
      day: state.dayIndex,
      kind: 'annual_review',
      text: `Year ${review.yearNumber} review: ${promoted ? `promoted to ${rank?.label || 'new rank'}` : `retained as ${rank?.label || 'trader'}`}`,
    } })
    // Compensation is settled here rather than on a second full-screen card.
    // The old YearEndBonus screen fired immediately after this one and was the
    // only place COLLECT_YEAR_END_BONUS was dispatched; with it deleted the
    // review owns the payout, which is where an annual review belongs anyway.
    if (state.yearEndBonus) dispatch({ type: 'COLLECT_YEAR_END_BONUS' })
    dispatch({ type: 'DISMISS_ANNUAL_REVIEW' })
  }

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 800, background: ref.bg, overflow: 'hidden' }}>
      {/* Trophy monument art, feathered into the navy like the other heroes */}
      <img src="/home/annual-review-art.jpg" alt="" className="absolute pointer-events-none" draggable="false"
        style={{
          right: 0, top: 28, width: 582, height: 424, objectFit: 'cover',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0, black 130px), linear-gradient(to top, transparent 0, black 110px), linear-gradient(to bottom, transparent 0, black 60px)',
          WebkitMaskComposite: 'source-in, source-in',
          maskImage: 'linear-gradient(to right, transparent 0, black 130px), linear-gradient(to top, transparent 0, black 110px), linear-gradient(to bottom, transparent 0, black 60px)',
          maskComposite: 'intersect',
        }} />

      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <RefLabel top={100} left={84}>Annual review</RefLabel>
        <h1 className="absolute" style={{ top: 122, left: 83, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 55, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Year {review.yearNumber} Review
        </h1>
        <div className="absolute" style={{ top: 206, left: 84, fontSize: 17, color: '#9B9BA0', lineHeight: 1 }}>
          Another year of decisions. Another step forward.
        </div>

        {/* Stat tiles */}
        {tiles.map((t, i) => {
          const x = 83 + i * 160
          return (
            <React.Fragment key={t.l}>
              <div className="absolute" style={{ left: x, top: 262, width: 146, height: 123, borderRadius: 10, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
              <div className="absolute text-center uppercase" style={{ left: x, top: 283, width: 146, fontSize: 10.5, fontWeight: 600, letterSpacing: '0.1em', color: '#9B9BA0', lineHeight: '13px', padding: '0 10px' }}>{t.l}</div>
              <div className="absolute text-center" style={{ left: x, top: 313, width: 146, fontFamily: ref.serif, fontSize: 25, fontWeight: 500, color: t.c || '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>{t.v}</div>
              <div className="absolute flex justify-center" style={{ left: x, top: 350, width: 146, color: '#C9C9C5' }}><RefIcon name={t.icon} size={19} stroke={1.4} /></div>
            </React.Fragment>
          )
        })}

        {/* Promotion outcome card */}
        <div className="absolute" style={{ left: 83, top: 419, width: 1281, height: 278, borderRadius: 12, border: `1px solid ${ref.border}`, background: 'rgba(7,16,23,0.55)' }} />
        <RefLabel top={449} left={126}>Promotion outcome</RefLabel>
        <h2 className="absolute" style={{ top: 471, left: 125, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 47, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          {promoted ? `Promoted to ${rank?.label || 'Trader'}` : `Retained as ${rank?.label || 'Trader'}`}
        </h2>
        <span className="absolute flex items-center" style={{ left: 126, top: 540, gap: 9, color: ref.gold }}>
          <RefIcon name="people" size={17} stroke={1.6} />
          <span style={{ fontSize: 15, lineHeight: 1 }}>{rank?.label || 'Trader'}</span>
          <span style={{ fontSize: 10, color: '#85858A', margin: '0 3px' }}>•</span>
          <span style={{ fontSize: 15, lineHeight: 1 }}>{deskLabelForFirm(state.firmId)}</span>
        </span>
        <span className="absolute" style={{ left: 126, top: 566, width: 48, height: 2, background: ref.gold }} />

        <RefLabel top={601} left={230} size={11.5} color="#9B9BA0">Managing director</RefLabel>
        <span className="absolute rounded-full flex items-center justify-center"
          style={{ left: 126, top: 592, width: 80, height: 80, border: '1.5px solid #E8AF62' }}>
          <span style={{ fontFamily: ref.serif, fontWeight: 600, fontSize: 27, color: ref.gold, letterSpacing: '0.02em' }}>{mdInitials}</span>
        </span>
        <span className="absolute" style={{ left: 230, top: 624, fontFamily: ref.serif, fontSize: 27, color: ref.gold, lineHeight: 1 }}>“</span>
        <div className="absolute" style={{ left: 252, top: 628, fontSize: 15, color: '#D3D2D2', lineHeight: '25px', maxWidth: 480 }}>
          {mdQuote} <span style={{ fontFamily: ref.serif, fontSize: 22, color: ref.gold }}>”</span>
        </div>
        <div className="absolute" style={{ left: 252, top: 601, fontSize: 12.5, color: '#85858A', lineHeight: 1 }}>{city?.md?.name || 'The desk'}</div>

        {/* Right column */}
        <span className="absolute" style={{ left: 783, top: 449, width: 1, height: 218, background: 'rgba(255,255,255,0.08)' }} />
        <RefLabel top={461} left={816} size={11.5} color="#9B9BA0">New role</RefLabel>
        <span className="absolute" style={{ left: 816, top: 484, fontFamily: ref.serif, fontSize: 21, color: ref.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>{rank?.label || 'Trader'}</span>
        <RefLabel top={525} left={816} size={11.5} color="#9B9BA0">Desk</RefLabel>
        <span className="absolute" style={{ left: 816, top: 548, fontFamily: ref.serif, fontSize: 21, color: ref.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>{deskLabelForFirm(state.firmId)}</span>
        <RefLabel top={525} left={1052} size={11.5} color="#9B9BA0">Location</RefLabel>
        <span className="absolute" style={{ left: 1052, top: 548, fontFamily: ref.serif, fontSize: 21, color: ref.gold, lineHeight: 1, whiteSpace: 'nowrap' }}>
          {city ? `${city.name}, ${city.country}` : '—'}
        </span>

        <button onClick={confirm}
          className="absolute flex items-center justify-center transition-colors"
          style={{ left: 816, top: 611, width: 212, height: 50, borderRadius: 8, border: `1.5px solid ${ref.gold}`, gap: 12, color: ref.gold, fontFamily: ref.serif, fontSize: 17.5, fontWeight: 500 }}
          onMouseEnter={e => (e.currentTarget.style.background = 'rgba(238,183,101,0.08)')}
          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}>
          Begin Year {(review.yearNumber || 0) + 1}
          <RefIcon name="arrow" size={16} stroke={1.7} />
        </button>
        {onNav && (
          <button onClick={() => onNav('stats')}
            className="absolute transition-colors"
            style={{ left: 1063, top: 628, fontSize: 15, color: '#D3D2D2', lineHeight: 1, borderBottom: '1px solid rgba(255,255,255,0.35)', paddingBottom: 3 }}
            onMouseEnter={e => (e.currentTarget.style.color = ref.ink)}
            onMouseLeave={e => (e.currentTarget.style.color = '#D3D2D2')}>
            Review performance
          </button>
        )}
        <div className="absolute" style={{ left: 816, top: 675, fontSize: 12.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>
          {state.yearEndBonus
            ? `Bonus ${fmtUSD(state.yearEndBonus.bonusAmount, { decimals: 0 })} · ${state.yearEndBonus.grade} · settles on confirm.`
            : ''}
        </div>

        <RefFooter top={740} />
      </motion.div>
    </div>
  )
}
