import React, { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { calendarFor } from '../state/calendar.js'

function buildQuestions(state) {
  const v = state.marketVariables || {}
  const opec = v.opecCompliance ?? 82
  const realRate = v.realRate ?? 0
  const pmi = v.globalPMI ?? 50
  const blackSea = v.blackSeaDisruption ?? 40
  const storage = v.natgasStorage ?? 85

  const q = []

  // OPEC question
  q.push({
    question: `OPEC compliance is currently at ${opec}%. What does this mean for crude oil supply?`,
    options: [
      { text: 'Higher compliance = members are cutting more = tighter supply = bullish crude', correct: true },
      { text: 'Higher compliance = members are producing more = looser supply = bearish crude', correct: false },
      { text: 'OPEC compliance has no direct effect on spot prices', correct: false }
    ],
    explanation: 'OPEC compliance measures how closely members stick to their agreed production cuts. High compliance = less oil being pumped = tighter market = bullish for price.'
  })

  // Real rates / gold
  q.push({
    question: `Real interest rates are at ${realRate.toFixed(1)}%. What is the typical impact on gold?`,
    options: [
      { text: realRate < 0 ? 'Negative real rates reduce the opportunity cost of holding gold — bullish' : 'Positive real rates increase the opportunity cost of holding gold — bearish', correct: true },
      { text: realRate < 0 ? 'Negative real rates make gold expensive — bearish' : 'Positive real rates make gold cheap — bullish', correct: false },
      { text: 'Real rates have no established relationship with gold prices', correct: false }
    ],
    explanation: 'Gold pays no yield. When real rates are negative, bonds lose purchasing power — gold becomes more attractive. When real rates are high, bonds compete with gold for capital.'
  })

  // PMI / copper
  q.push({
    question: `Global manufacturing PMI is at ${pmi}. A reading above 50 means:`,
    options: [
      { text: 'Manufacturing sector is expanding — positive for industrial commodity demand', correct: true },
      { text: 'Manufacturing sector is contracting — negative for industrial commodity demand', correct: false },
      { text: 'PMI above 50 indicates inflationary pressure only, not demand', correct: false }
    ],
    explanation: 'PMI (Purchasing Managers\' Index) is a survey of factory managers. Above 50 = expansion. Copper and other industrial metals track PMI closely because factories buy them.'
  })

  return q
}

export default function WeeklyQuiz({ onDone }) {
  const { state, dispatch } = useStore()
  const [step, setStep] = useState(0)
  const [answers, setAnswers] = useState([])
  const [selected, setSelected] = useState(null)
  const [revealed, setRevealed] = useState(false)

  const cal = state.dayIndex ? calendarFor(state.dayIndex) : null
  const questions = useMemo(() => buildQuestions(state), [])

  const q = questions[step]

  const choose = (idx) => {
    if (revealed) return
    setSelected(idx)
    setRevealed(true)
    const correct = q.options[idx].correct
    if (correct) {
      dispatch({ type: 'UPDATE_STATS', stats: { knowledge: 2 } })
    }
    setAnswers(a => [...a, { correct }])
  }

  const next = () => {
    if (step < questions.length - 1) {
      setStep(s => s + 1)
      setSelected(null)
      setRevealed(false)
    } else {
      // Quiz done
      if (cal) dispatch({ type: 'SET_LAST_QUIZ_WEEK', week: Math.floor(state.dayIndex / 5) })
      onDone && onDone()
    }
  }

  const skip = () => {
    if (cal) dispatch({ type: 'SET_LAST_QUIZ_WEEK', week: Math.floor(state.dayIndex / 5) })
    onDone && onDone()
  }

  const score = answers.filter(a => a.correct).length

  return (
    <div className="card p-5 border border-gold/20 space-y-4 mb-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-micro uppercase tracking-wider text-gold">Monday Morning Quiz</div>
          <div className="text-h font-semibold mt-0.5">Market Knowledge Check</div>
          <div className="text-data text-text-secondary">Question {step + 1} of {questions.length}</div>
        </div>
        <button onClick={skip} className="text-micro text-text-secondary hover:text-text-primary">Skip →</button>
      </div>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}>
          <div className="text-data font-semibold mb-3 leading-relaxed">{q.question}</div>
          <div className="space-y-2">
            {q.options.map((opt, i) => {
              let cls = 'card p-3 text-data text-left w-full transition-all cursor-pointer hover:border-gold/40'
              if (revealed) {
                if (opt.correct) cls += ' border-profit/60 bg-profit/5'
                else if (i === selected && !opt.correct) cls += ' border-loss/60 bg-loss/5'
              } else if (i === selected) {
                cls += ' border-gold/60'
              }
              return (
                <button key={i} onClick={() => choose(i)} disabled={revealed} className={cls}>
                  <span className="text-text-secondary mr-2">{String.fromCharCode(65 + i)}.</span>
                  {opt.text}
                </button>
              )
            })}
          </div>
          {revealed && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-3 p-3 bg-bg-secondary rounded text-data text-text-secondary">
              <span className="font-semibold" style={{ color: q.options[selected]?.correct ? '#48BB78' : '#FC8181' }}>
                {q.options[selected]?.correct ? '✓ Correct' : '✗ Incorrect'}
              </span>
              {q.options[selected]?.correct && ' +2 Knowledge'} — {q.explanation}
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>

      {revealed && (
        <div className="flex justify-between items-center">
          <div className="text-micro text-text-secondary">{score}/{answers.length} correct so far</div>
          <button onClick={next} className="btn-primary text-data">
            {step < questions.length - 1 ? 'Next question →' : `Finish (${score}/${questions.length} correct)`}
          </button>
        </div>
      )}
    </div>
  )
}
