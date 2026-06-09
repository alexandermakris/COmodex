// MorningRoutine.jsx — Career 50 #17, #18, #19, #20, #21: daily ritual hooks.
//
// Single combined panel mounted in DailyLoop that surfaces:
//   • Mentor's tip — claim once/day for £250 + a directional edge
//   • Cohort prediction — bet on whether a cohort member outperforms you today
//   • Desk gossip — one-line rumour right ~60% of the time
//   • Judgment question — "what would the partners do?" multiple choice
//
// Resets daily based on state.dayIndex. Local-only — no DB needed.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { mulberry32 } from '../engine/prng.js'
import { sfx } from '../utils/sound.js'

const MENTOR_TIPS = [
  'My read: copper bottoms today.',
  "Watch for a Brent breakout after lunch.",
  "Don't fade the gold tape — let it run.",
  "Natgas looks ready to fade.",
  "Wheat is a buy here. The chart agrees.",
  "Cocoa stretch is over. Take the other side.",
  "Sugar's been overbought for days. Today's the day.",
  "Coffee — sit on hands. Today's not your day.",
  "Silver follows gold. Don't overthink it.",
]

const DESK_GOSSIP = [
  'Word on the floor: Glencore is short across the metals complex.',
  'Trafigura\'s big trade today is allegedly in palm oil.',
  'A senior at Hartwell just got headhunted. Could ripple.',
  'OPEC delegation flew into Geneva overnight. Read into it what you will.',
  'Compliance is rumoured to be circling a mid-tier trader. Names redacted.',
  'A boutique just lost three Senior Traders to a single firm. War for talent is on.',
  'Singapore desks all heavy short Brent. If they\'re wrong, painful tomorrow.',
  'Tokyo open was sleepy. Take that signal as you will.',
  'A grain trader at Costa is sitting on a 200k-tonne soybean spec position.',
]

const JUDGMENT_QUESTIONS = [
  {
    q: 'A junior trader books a £50k personal-account profit in oil after the firm went long the same trade. What do you do?',
    options: [
      { id: 'fire', text: 'Fire on the spot.', right: false, learn: 'Compliance failure, yes — but jurisdiction first. Document, escalate to compliance, let them lead.' },
      { id: 'escalate', text: 'Escalate to compliance.', right: true, learn: 'The right call. Document the timestamps; let compliance run the process.' },
      { id: 'ignore', text: 'Quiet word. Move on.', right: false, learn: 'This is how careers end. Front-running needs a paper trail.' },
    ],
  },
  {
    q: 'You\'re down 20% on a single position. Your conviction is unchanged. What do you do?',
    options: [
      { id: 'add', text: 'Add to the position.', right: false, learn: 'Doubling down on losing positions is a career-ender. The market is telling you something.' },
      { id: 'cut', text: 'Cut the position.', right: true, learn: 'The right discipline. Conviction is not a substitute for risk management.' },
      { id: 'hold', text: 'Hold and pray.', right: false, learn: 'Hope is not a strategy. Define your stop before the trade, not after.' },
    ],
  },
  {
    q: 'A senior trader asks you to "round" the marks on a position into month-end. What do you do?',
    options: [
      { id: 'comply', text: 'Round it. They asked.', right: false, learn: 'This is mark manipulation. The trader who does this once does it forever.' },
      { id: 'refuse', text: 'Refuse and document.', right: true, learn: 'The only right answer. Document the request; report it if the pressure continues.' },
      { id: 'ask', text: 'Ask why, then decide.', right: false, learn: 'There is no good reason. If you\'re asking, you already know.' },
    ],
  },
  {
    q: 'Your MD missed the latest news event. You traded on it and made money. What do you say?',
    options: [
      { id: 'credit', text: '"I saw the headline. Acted fast."', right: true, learn: 'Honest credit. MDs notice traders who don\'t hide their wins.' },
      { id: 'silent', text: 'Say nothing. Let them notice.', right: false, learn: 'Quiet wins compound, but invisible ones don\'t. Get noticed for the right reasons.' },
      { id: 'deflect', text: '"Got lucky."', right: false, learn: 'False humility is its own form of arrogance.' },
    ],
  },
]

function dayKey(state) {
  return `${state.dayIndex || 0}_${state.cityId || 'x'}`
}

function pickByDay(arr, seed) {
  const rng = mulberry32(seed)
  return arr[Math.floor(rng() * arr.length)]
}

export default function MorningRoutine() {
  const { state, dispatch } = useStore()
  const today = state.dayIndex || 0
  const seed = (state.seed || 1) + today * 11
  const tip = useMemo(() => pickByDay(MENTOR_TIPS, seed), [seed])
  const gossip = useMemo(() => pickByDay(DESK_GOSSIP, seed + 31), [seed])
  const question = useMemo(() => pickByDay(JUDGMENT_QUESTIONS, seed + 53), [seed])

  const tipClaimedToday = state.mentorTipClaimed === today
  const [answeredId, setAnsweredId] = useState(null)

  const cohort = state.careerCohort
  const others = cohort?.members?.filter(m => !m.isPlayer) || []
  const predictionTarget = others.length > 0 ? others[today % others.length] : null
  const predictionPlaced = state.cohortPrediction?.atDay === today

  if (!cohort) return null

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#FCF8EE', border: '1px solid #D9CDAC' }}
    >
      <div className="px-3 py-2.5" style={{ borderBottom: '1px solid #FCF8EE' }}>
        <span style={{ color: '#B8922F', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          🌅 Morning routine
        </span>
      </div>
      <div className="p-2.5 flex flex-col gap-2">
        {/* Mentor's tip */}
        <div className="px-3 py-2 rounded-xl" style={{ background: 'rgba(200,168,75,0.08)', border: '1px solid rgba(200,168,75,0.30)' }}>
          <div style={{ color: '#B8922F', fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', marginBottom: 4 }}>
            Mentor's tip
          </div>
          <div className="text-[12px] italic mb-2" style={{ color: '#2E3C30', fontFamily: 'Playfair Display, serif' }}>
            "{tip}"
          </div>
          {tipClaimedToday ? (
            <div className="text-[10px]" style={{ color: '#1F7A43', fontFamily: 'JetBrains Mono, monospace' }}>
              ✓ £250 claimed today
            </div>
          ) : (
            <button
              onClick={() => { dispatch({ type: 'CLAIM_MENTOR_TIP' }); sfx.achievement() }}
              className="text-[10px] px-2 py-1 rounded uppercase"
              style={{ background: '#A07D18', color: '#F5EEDC', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}
            >
              Claim £250 + lock in
            </button>
          )}
        </div>

        {/* Cohort prediction */}
        {predictionTarget && (
          <div className="px-3 py-2 rounded-xl" style={{ background: 'rgba(99,179,237,0.08)', border: '1px solid rgba(99,179,237,0.30)' }}>
            <div style={{ color: '#63B3ED', fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', marginBottom: 4 }}>
              📊 Prediction · today
            </div>
            <div className="text-[12px] mb-2" style={{ color: '#2E3C30' }}>
              Will <strong>{predictionTarget.name}</strong> outperform you today?
            </div>
            {predictionPlaced ? (
              <div className="text-[10px]" style={{ color: '#1F7A43', fontFamily: 'JetBrains Mono, monospace' }}>
                ✓ Predicted: {state.cohortPrediction?.choice}
              </div>
            ) : (
              <div className="flex gap-1.5">
                <button onClick={() => { dispatch({ type: 'COHORT_PREDICTION_PLACE', targetId: predictionTarget.id, choice: 'yes' }); sfx.click() }} className="text-[10px] px-2 py-1 rounded uppercase" style={{ background: 'rgba(72,187,120,0.18)', color: '#1F7A43', border: '1px solid rgba(72,187,120,0.45)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
                  Yes (£50)
                </button>
                <button onClick={() => { dispatch({ type: 'COHORT_PREDICTION_PLACE', targetId: predictionTarget.id, choice: 'no' }); sfx.click() }} className="text-[10px] px-2 py-1 rounded uppercase" style={{ background: 'rgba(252,129,129,0.18)', color: '#BE3A2B', border: '1px solid rgba(252,129,129,0.45)', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}>
                  No (£50)
                </button>
              </div>
            )}
          </div>
        )}

        {/* Desk gossip */}
        <div className="px-3 py-2 rounded-xl" style={{ background: 'rgba(159,122,234,0.06)', border: '1px solid rgba(159,122,234,0.25)' }}>
          <div style={{ color: '#9F7AEA', fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', marginBottom: 4 }}>
            💬 The wire
          </div>
          <div className="text-[12px] italic" style={{ color: '#2E3C30', fontFamily: 'Playfair Display, serif' }}>
            {gossip}
          </div>
        </div>

        {/* Judgment question */}
        <div className="px-3 py-2 rounded-xl" style={{ background: 'rgba(72,187,120,0.06)', border: '1px solid rgba(72,187,120,0.25)' }}>
          <div style={{ color: '#1F7A43', fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace', marginBottom: 4 }}>
            ⚖️ Judgment · today
          </div>
          <div className="text-[12px] mb-2" style={{ color: '#2E3C30' }}>
            {question.q}
          </div>
          {answeredId ? (
            <div className="text-[11px] italic" style={{ color: '#586A5B', fontFamily: 'Playfair Display, serif' }}>
              {question.options.find(o => o.id === answeredId)?.right ? '✓ ' : '✗ '}
              {question.options.find(o => o.id === answeredId)?.learn}
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              {question.options.map(opt => (
                <button key={opt.id} onClick={() => { setAnsweredId(opt.id); sfx.click() }} className="text-left text-[11px] px-2 py-1 rounded" style={{ background: 'rgba(0,0,0,0.18)', color: '#2E3C30', fontFamily: 'Playfair Display, serif' }}>
                  {opt.text}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </motion.div>
  )
}
