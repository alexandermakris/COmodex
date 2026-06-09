import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'

function generateQuestion(state) {
  const v = state.variables || {}
  const questions = []

  // OPEC-based
  if (v.opec !== undefined) {
    if (v.opec < 78) questions.push({
      q: `OPEC compliance has fallen to ${v.opec?.toFixed(0)}%. What does this typically mean for crude oil prices?`,
      options: ['Prices tend to rise — less oil is being produced', 'Prices tend to fall — members are producing more than agreed', "No effect — OPEC doesn't influence prices"],
      correct: 1,
      explanation: 'When OPEC members pump more than their agreed quota (low compliance), effective supply increases — this is bearish for crude prices.'
    })
    else if (v.opec > 90) questions.push({
      q: `OPEC compliance is at ${v.opec?.toFixed(0)}% — unusually high. What does this signal?`,
      options: ['Supply is being tightly controlled — bullish for crude', 'Members are pumping too much — bearish', 'The cartel has disbanded'],
      correct: 0,
      explanation: 'High compliance means members are genuinely cutting production as agreed — this reduces supply and is typically bullish for crude prices.'
    })
  }

  // Real rates / gold
  if (v.realRate !== undefined) {
    if (v.realRate > 2) questions.push({
      q: `Real interest rates are at ${v.realRate?.toFixed(1)}%. What does this typically mean for gold?`,
      options: ['Bullish — gold rises when rates are high', 'Bearish — gold pays no yield, so high real rates increase the opportunity cost of holding it', 'No relationship'],
      correct: 1,
      explanation: 'Gold pays no dividend or interest. When real returns on bonds and cash are high, investors prefer yielding assets — reducing gold demand.'
    })
    else if (v.realRate < 0) questions.push({
      q: 'Real interest rates have turned negative. Which commodity typically benefits most?',
      options: ['Crude oil — energy demand rises', 'Gold — as a store of value when cash loses purchasing power', 'Wheat — food prices always rise with inflation'],
      correct: 1,
      explanation: "Negative real rates erode the purchasing power of cash. Gold is historically the primary beneficiary — it's a non-yielding asset that stores value."
    })
  }

  // PMI / copper
  if (v.pmi !== undefined) {
    if (v.pmi < 49) questions.push({
      q: `The manufacturing PMI just printed at ${v.pmi?.toFixed(1)}. What does a reading below 50 mean?`,
      options: ['Manufacturing is expanding', 'Manufacturing is contracting', 'Survey was inconclusive'],
      correct: 1,
      explanation: 'PMI (Purchasing Managers\' Index) uses 50 as the expansion/contraction line. Below 50 means more managers reported worsening conditions than improving — bearish for industrial commodities like copper.'
    })
  }

  // EIA
  if (v.eia !== undefined && Math.abs(v.eia) > 1.5) {
    const draw = v.eia < 0
    questions.push({
      q: `The EIA reported an inventory ${draw ? 'draw' : 'build'} this week. What is the typical price impact on crude?`,
      options: [
        draw ? 'Bullish — less supply in storage means tighter markets' : 'Bearish — more supply in storage means looser markets',
        draw ? 'Bearish — draws mean demand is weak' : 'Bullish — builds signal strong production',
        'No impact — inventory data is always expected'
      ],
      correct: 0,
      explanation: draw
        ? 'An inventory draw means more crude is being consumed than produced. Tighter storage = tighter supply = typically bullish for prices.'
        : 'An inventory build means more crude is being stored than consumed. Surplus supply puts downward pressure on prices.'
    })
  }

  // Black Sea
  if (v.blackSea !== undefined && v.blackSea > 6) questions.push({
    q: 'Black Sea disruption is elevated. Which commodity is most directly affected?',
    options: ['Crude oil — most pipelines pass through the Black Sea', 'Wheat — Ukraine and Russia supply ~30% of global exports', 'Copper — major mines border the Black Sea'],
    correct: 1,
    explanation: 'Ukraine and Russia together account for approximately 30% of global wheat exports. Black Sea shipping disruption directly impacts wheat supply chains and prices.'
  })

  // Generic fallback
  questions.push({
    q: 'Which of these best describes the difference between a "long" and "short" position?',
    options: [
      'Long = you profit if the price rises; Short = you profit if the price falls',
      'Long = large position size; Short = small position size',
      'Long = holding for weeks; Short = closing within a day'
    ],
    correct: 0,
    explanation: 'Direction is the most fundamental trading concept: long means you own the commodity (profit from price rises), short means you\'ve sold it (profit from price falls).'
  })

  // Return one question based on day index for variety
  return questions[state.dayIndex % questions.length] || questions[0]
}

export default function DailyMarketQuestion({ onDone }) {
  const { state, dispatch } = useStore()
  const [selected, setSelected] = useState(null)
  const [revealed, setRevealed] = useState(false)

  // Only show once per day
  const alreadyAnswered = (state.marketQuestionLog || []).some(q => q.day === state.dayIndex)
  if (alreadyAnswered) return null

  const question = generateQuestion(state)

  const totalAnswered = (state.marketQuestionLog || []).length
  const totalCorrect = (state.marketQuestionLog || []).filter(q => q.correct).length
  const accuracy = totalAnswered > 0 ? Math.round((totalCorrect / totalAnswered) * 100) : null

  const handleAnswer = (idx) => {
    if (revealed) return
    setSelected(idx)
    setRevealed(true)
    const wasCorrect = idx === question.correct
    dispatch({
      type: 'LOG_MARKET_QUESTION',
      entry: { day: state.dayIndex, correct: wasCorrect }
    })
    if (wasCorrect) {
      dispatch({ type: 'UPDATE_STATS', delta: { knowledge: 1 } })
    }
  }

  const handleSkip = () => {
    dispatch({
      type: 'LOG_MARKET_QUESTION',
      entry: { day: state.dayIndex, correct: false, skipped: true }
    })
    onDone()
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="card p-5 border border-[#A07D18]/20"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-1">
        <div>
          <div className="text-micro uppercase tracking-widest text-[#A07D18] font-semibold">
            Morning check-in
          </div>
          <div className="text-data text-text-secondary mt-0.5">
            Before you read the brief...
          </div>
        </div>
        <button
          onClick={handleSkip}
          className="text-micro text-text-secondary hover:text-text-primary flex-none"
        >
          Skip
        </button>
      </div>
      <div className="text-micro text-text-secondary italic mb-4">
        Answer to unlock the brief — or skip.
      </div>

      {/* Question */}
      <p className="text-body text-text-primary leading-relaxed mb-4">
        {question.q}
      </p>

      {/* Options */}
      <div className="space-y-2">
        {question.options.map((opt, idx) => {
          let cls = 'text-left w-full p-3 rounded-lg border text-data transition-all '
          if (!revealed) {
            cls += 'border-border bg-bg-secondary hover:border-gold hover:text-text-primary text-text-secondary cursor-pointer'
          } else if (idx === question.correct) {
            cls += 'border-profit bg-profit/10 text-profit'
          } else if (idx === selected && idx !== question.correct) {
            cls += 'border-loss bg-loss/10 text-loss'
          } else {
            cls += 'border-border bg-bg-secondary text-text-secondary opacity-60'
          }

          return (
            <button
              key={idx}
              className={cls}
              onClick={() => handleAnswer(idx)}
              disabled={revealed}
            >
              <span className="mono text-micro mr-2 opacity-60">{String.fromCharCode(65 + idx)}.</span>
              {opt}
              {revealed && idx === question.correct && (
                <span className="ml-2 text-profit">✓</span>
              )}
              {revealed && idx === selected && idx !== question.correct && (
                <span className="ml-2 text-loss">✗</span>
              )}
            </button>
          )
        })}
      </div>

      {/* Explanation — revealed after answer */}
      <AnimatePresence>
        {revealed && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="mt-4 p-3 rounded-lg bg-bg-secondary border border-border"
          >
            <div className="text-micro text-text-secondary leading-relaxed">
              {question.explanation}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Footer row */}
      <div className="flex items-center justify-between mt-5 gap-3">
        <div className="text-micro text-text-secondary">
          {accuracy !== null
            ? `Your accuracy: ${totalCorrect} of ${totalAnswered} correct (${accuracy}%)`
            : 'No answers recorded yet.'}
        </div>
        {revealed && (
          <button onClick={onDone} className="btn-primary text-micro">
            Continue to brief →
          </button>
        )}
      </div>
    </motion.div>
  )
}
