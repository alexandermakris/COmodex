import React, { lazy, Suspense } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'

// CareerInterrupt — renders whatever the interrupt ledger stopped Advance for.
//
// The ledger (engine/interrupts.js) decides WHETHER the player is interrupted.
// This decides WHAT they see. Two paths:
//
//   1. A stop that already has a built surface renders that surface. These
//      screens read the store and dispatch their own dismissal, so mounting
//      one is all that is required — the same components DailyLoop blocked the
//      desk with, now reached through the Hub instead.
//   2. A tier-1 opportunity with no dedicated screen renders the generic
//      opportunity card below. These are the ledger's own proposals —
//      "something you hold moved", "a print landed on your exposure" — which
//      never existed as screens because nothing used to raise them.
//
// Ignoring an opportunity is free. The card says so, in as many words, because
// CORE_LOOP §2.3 makes it a rule and players will not believe it otherwise.

const SCREENS = {
  cohort_review:       lazy(() => import('./CohortQuarterlyReview.jsx')),
  quarterly_review:    lazy(() => import('./QuarterlyReview.jsx')),
  annual_review:       lazy(() => import('./AnnualReview.jsx')),
  manage_out:          lazy(() => import('./ManageOutCinematic.jsx')),
  headhunter_offer:    lazy(() => import('./TransferMarket.jsx')),
  career_track:        lazy(() => import('./CareerTrackScreen.jsx')),
  sabbatical:          lazy(() => import('./SabbaticalScreen.jsx')),
  challenge_failed:    lazy(() => import('./ChallengeModeScreen.jsx')),
  geopolitical_crisis: lazy(() => import('./GeopoliticalCrisisScreen.jsx')),
  legacy_trade:        lazy(() => import('./LegacyTradeScreen.jsx')),
  regime_transition:   lazy(() => import('./RegimeTransitionScreen.jsx')),
  year_end_bonus:      lazy(() => import('./YearEndBonus.jsx')),
  annual_report:       lazy(() => import('./AnnualReportScreen.jsx')),
  gala:                lazy(() => import('./AnnualGala.jsx')),
  where_were_you:      lazy(() => import('./WhereWereYouCard.jsx')),
  career_arc:          lazy(() => import('./CareerArcCinematic.jsx')),
}

// The store flag each stop reason is waiting on. While it is still set the
// interrupt stays up; once the surface clears it, the Hub returns.
const FLAG = {
  cohort_review:       (s) => s.pendingCohortReview,
  quarterly_review:    (s) => s.quarterlyReview,
  annual_review:       (s) => s.annualReviewPending,
  monthly_checkin:     (s) => s.monthlyCheckIn,
  manage_out:          (s) => s.pendingManageOut,
  headhunter_offer:    (s) => s.headhunterOffer,
  career_track:        (s) => s.pendingCareerTrack && !s.careerTrack,
  sabbatical:          (s) => s.sabbatical,
  challenge_failed:    (s) => s.challengeFailed,
  geopolitical_crisis: (s) => s.geopoliticalCrisis,
  legacy_trade:        (s) => s.legacyTradeOffer || s.legacyTradeResult,
  regime_transition:   (s) => s.pendingRegimeTransition,
  year_end_bonus:      (s) => s.yearEndBonus,
  annual_report:       (s) => s.annualReport,
  gala:                (s) => s.pendingGala,
  where_were_you:      (s) => s.pendingWhereWereYou,
  career_arc:          (s) => s.pendingCareerArc,
}

export function interruptFlagStillSet(state, reason) {
  const probe = FLAG[reason]
  return probe ? !!probe(state) : false
}

// ─── Copy for the ledger's own opportunity proposals ───────────────────────

function opportunityCopy(stop, state) {
  const d = stop.detail || {}
  switch (stop.reason) {
    case 'book_move': {
      const name = COMMODITIES[d.commodityId]?.name || d.commodityId
      const up = (d.movePct || 0) > 0
      return {
        eyebrow: 'Your book moved',
        title: `${name} ${up ? 'up' : 'down'} ${Math.abs(d.movePct || 0).toFixed(1)}%`,
        body: `You are carrying ${name}. The move is large enough relative to your exposure that it is worth a look before you carry on.`,
        note: 'You can also do nothing. A position you still believe in does not need managing because the price moved.',
      }
    }
    case 'relevant_event':
      return {
        eyebrow: 'Landed on your exposure',
        title: d.title || 'A print you are exposed to',
        body: 'This one touches what you are holding, which is why you are seeing it and someone on another desk is not.',
        note: 'Ignoring it costs you nothing directly. Whatever it does to the market, it does either way.',
      }
    case 'position_closed':
      return {
        eyebrow: 'Filled while you were away',
        title: (d.closed || 1) > 1 ? `${d.closed} positions closed themselves` : 'A position closed itself',
        body: 'A stop, a target or an expiry did what you told it to do. The book is smaller than when you last looked.',
        note: 'Nothing to action — this is a notification, not a decision.',
      }
    case 'crisis_mode':
      return {
        eyebrow: 'Drawdown',
        title: 'The book is in trouble',
        body: 'Losses have run far enough that the desk has noticed. Reducing, hedging or sitting still are all defensible; carrying on unchanged is the one that needs a reason.',
        note: null,
      }
    case 'insider_offer':
      return {
        eyebrow: 'Off the record',
        title: 'Someone offered you something they should not have',
        body: 'Open the desk to hear it out, or leave it. Compliance does not forget either answer.',
        note: null,
      }
    case 'client_request':
      return {
        eyebrow: 'Client',
        title: 'A client wants something',
        body: 'It is waiting on the desk whenever you want it.',
        note: 'Requests expire. The message will still be there afterwards.',
      }
    case 'transfer_offer':
      return {
        eyebrow: 'Approach',
        title: 'Another desk is interested',
        body: 'An offer has landed. It stays open for a while, then it does not.',
        note: 'Not answering is an answer. The approach stays in your record either way.',
      }
    case 'client_portfolio':
      return {
        eyebrow: 'Mandate',
        title: 'A book has been offered to you',
        body: 'Taking it means running someone else\'s money alongside your own.',
        note: null,
      }
    case 'partner_retirement':
      return {
        eyebrow: 'The desk',
        title: 'A partner is stepping down',
        body: 'A seat is opening. Whether it has anything to do with you depends on where you are standing when it does.',
        note: null,
      }
    case 'margin_call':
      return {
        eyebrow: 'Forced',
        title: `${(d.count || 1) > 1 ? `${d.count} positions were` : 'A position was'} liquidated`,
        body: 'Maintenance margin was breached and the desk closed you out. This was not optional and it is not reversible.',
        note: null,
      }
    default:
      return {
        eyebrow: stop.category || 'Desk',
        title: String(stop.reason || '').replace(/_/g, ' '),
        body: 'Something on the desk wants your attention.',
        note: null,
      }
  }
}

function OpportunityCard({ stop, onDismiss, onOpenBook }) {
  const { state } = useStore()
  const copy = opportunityCopy(stop, state)
  const consequential = stop.tier >= 2

  return (
    <div className="min-h-screen bg-[#0A0E1A] flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-[560px] rounded-xl border bg-[#0D1220] p-8"
        style={{ borderColor: consequential ? 'rgba(252,129,129,0.35)' : '#1C2333' }}
      >
        <div
          className="mono text-[10px] uppercase tracking-[0.28em]"
          style={{ color: consequential ? '#FC8181' : '#8899AA' }}
        >
          {copy.eyebrow}
        </div>

        <h2
          className="mt-3 text-[26px] leading-tight font-semibold text-[#F7FAFC]"
          style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
        >
          {copy.title}
        </h2>

        <p className="mt-4 text-[14px] leading-relaxed text-[#CBD5E0]">{copy.body}</p>

        {copy.note && (
          <p className="mt-4 border-l pl-4 text-[13px] leading-relaxed text-[#8899AA]"
             style={{ borderColor: '#2D3748' }}>
            {copy.note}
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            onClick={onOpenBook}
            className="px-5 py-2.5 rounded-lg text-[13px] font-semibold min-h-[44px] transition-colors"
            style={{ background: '#C8A84B', color: '#0A0E1A' }}
          >
            Open the desk
          </button>
          <button
            onClick={onDismiss}
            className="px-5 py-2.5 rounded-lg text-[13px] min-h-[44px] border transition-colors text-[#A0AEC0] hover:text-[#F7FAFC]"
            style={{ borderColor: '#2D3748' }}
          >
            {consequential ? 'Acknowledge' : 'Carry on'}
          </button>
        </div>

        <div className="mt-6 mono text-[10px] uppercase tracking-[0.22em] text-[#5A6878]">
          {stop.category} · tier {stop.tier}
          {typeof stop.salience === 'number' && stop.tier < 2
            ? ` · relevance ${(stop.salience * 100).toFixed(0)}%`
            : ''}
        </div>
      </motion.div>
    </div>
  )
}

export default function CareerInterrupt({ stop, onDismiss, onOpenBook }) {
  const { state, dispatch } = useStore()
  if (!stop) return null

  // Monthly check-in is the one built surface that takes a dismiss handler.
  if (stop.reason === 'monthly_checkin' && state.monthlyCheckIn) {
    return (
      <Suspense fallback={null}>
        <MonthlyCheckInLazy onDismiss={() => { dispatch({ type: 'DISMISS_MONTHLY_CHECKIN' }); onDismiss() }} />
      </Suspense>
    )
  }

  const Screen = SCREENS[stop.reason]
  if (Screen && interruptFlagStillSet(state, stop.reason)) {
    return (
      <Suspense fallback={null}>
        <Screen />
      </Suspense>
    )
  }

  return <OpportunityCard stop={stop} onDismiss={onDismiss} onOpenBook={onOpenBook} />
}

const MonthlyCheckInLazy = lazy(() => import('./MonthlyCheckIn.jsx'))
