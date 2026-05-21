// TradeJournalWeeklyGrade.jsx — Career 50 #28: weekly trade-grading.
//
// Once per Sunday (or whenever the week boundary crosses), the panel
// surfaces the last 5 trades + asks the player to grade each as
// "thesis" / "chase" / "mistake". Pattern detection feeds the Mentor's
// Notebook over time.

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'

const GRADES = [
  { id: 'thesis',  label: 'Thesis trade',  colour: '#48BB78', note: 'Followed your plan. The desk respects this.' },
  { id: 'chase',   label: 'Chased the tape', colour: '#F6AD55', note: 'You saw a move and jumped. Sometimes right, never repeatable.' },
  { id: 'mistake', label: 'A mistake',       colour: '#FC8181', note: 'Acknowledge it. The notebook remembers.' },
]

export default function TradeJournalWeeklyGrade() {
  const { state, dispatch } = useStore()
  const today = state.dayIndex || 0
  const lastGradedWeek = state.lastGradedWeek || 0
  const currentWeek = Math.floor(today / 5)
  // Show only once per week + only on Sunday-ish (day % 5 === 4)
  const due = currentWeek > lastGradedWeek && (today % 5 === 4 || today % 5 === 0)
  const recent = useMemo(() => (state.closedTrades || []).slice(-5).reverse(), [state.closedTrades])
  const [grades, setGrades] = useState({})

  if (!due || recent.length === 0) return null

  function submit() {
    dispatch({
      type: 'GRADE_WEEK',
      week: currentWeek,
      grades: recent.map((t, i) => ({ tradeId: t.id || `t${i}`, grade: grades[i] || 'thesis' })),
    })
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#0D1220', border: '1px solid rgba(99,179,237,0.40)' }}
    >
      <div className="px-3 py-2.5" style={{ borderBottom: '1px solid #1C2333' }}>
        <span style={{ color: '#63B3ED', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          📓 Weekly journal · grade your trades
        </span>
      </div>
      <div className="p-3">
        <div className="text-[11px] mb-2 italic" style={{ color: '#A0AEC0', fontFamily: 'Playfair Display, serif' }}>
          Last 5 trades. Be honest — the notebook remembers.
        </div>
        {recent.map((t, i) => (
          <div key={t.id || i} className="mb-2 px-2 py-1.5 rounded" style={{ background: 'rgba(0,0,0,0.18)', border: '1px solid #2D3748' }}>
            <div className="flex items-baseline justify-between mb-1">
              <span style={{ color: '#F7FAFC', fontSize: 11 }}>
                {t.direction === 'long' ? 'Long' : 'Short'} {t.commodityId}
              </span>
              <span className="tabular-nums" style={{ color: (t.pnl || 0) >= 0 ? '#48BB78' : '#FC8181', fontFamily: 'JetBrains Mono, monospace', fontSize: 11 }}>
                {(t.pnl || 0) >= 0 ? '+' : ''}${Math.round(t.pnl || 0)}
              </span>
            </div>
            <div className="flex gap-1">
              {GRADES.map(g => (
                <button
                  key={g.id}
                  onClick={() => setGrades({ ...grades, [i]: g.id })}
                  className="flex-1 px-2 py-0.5 rounded text-[9px] uppercase"
                  style={{
                    background: grades[i] === g.id ? `${g.colour}26` : 'transparent',
                    color: grades[i] === g.id ? g.colour : '#A0AEC0',
                    border: `1px solid ${grades[i] === g.id ? g.colour : '#2D3748'}`,
                    fontFamily: 'JetBrains Mono, monospace',
                    letterSpacing: '0.08em',
                  }}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <button
          onClick={submit}
          className="w-full px-2 py-1.5 rounded text-[11px] uppercase"
          style={{ background: '#63B3ED', color: '#0A0E1A', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}
        >
          Submit week → notebook
        </button>
      </div>
    </motion.div>
  )
}
