// RankContentPanel.jsx — Career 50 Tier 2: per-rank content (#9-16).
//
// One panel that renders a different sub-surface based on the player's
// current rank. Each rank gets unique daily content so promotions
// unlock new things, not just bigger numbers.
//
//   intern    → coffee runs (#9)
//   graduate  → research projects (#10, lite version)
//   analyst   → research projects (#10, full)
//   junior    → first client call (#11) — fires once at this rank
//   trader    → assigned LP portfolio (#12)
//   senior    → mentor selection (#13)
//   vp        → boardroom monthly meeting (#14)
//   partner   → write the year-end letter (#15)

import React, { useMemo, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { FIRMS } from '../data/firms.js'
import { sfx } from '../utils/sound.js'

// ─── Sub-surfaces ──────────────────────────────────────────────────────────

function CoffeeRunSurface() {
  const { state, dispatch } = useStore()
  const today = state.dayIndex || 0
  const doneToday = state.coffeeRunToday === today
  const MD = state.cityId ? `${state.cityId} MD` : 'MD'
  const targets = [
    { id: 'md', label: `Bring coffee to the ${MD}`, reward: '+1 relationship', kind: 'rel' },
    { id: 'senior', label: 'Senior trader on metals desk', reward: '+1 knowledge', kind: 'kno' },
    { id: 'compliance', label: 'Compliance officer', reward: '+1 risk discipline', kind: 'risk' },
  ]
  if (doneToday) {
    return (
      <div className="text-[11px]" style={{ color: '#1F7A43', fontFamily: 'JetBrains Mono, monospace' }}>
        ✓ Coffee run done today
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-[11px]" style={{ color: '#2E3C30' }}>Pick who you bring coffee to:</div>
      {targets.map(t => (
        <button
          key={t.id}
          onClick={() => { dispatch({ type: 'COFFEE_RUN', target: t.id, kind: t.kind }); sfx.click() }}
          className="text-left px-2 py-1.5 rounded text-[11px]"
          style={{ background: 'rgba(0,0,0,0.18)', color: '#2E3C30', border: '1px solid #D9CDAC' }}
        >
          <div style={{ color: '#17271B' }}>{t.label}</div>
          <div className="text-[10px]" style={{ color: '#1F7A43', fontFamily: 'JetBrains Mono, monospace' }}>{t.reward}</div>
        </button>
      ))}
    </div>
  )
}

const RESEARCH_TOPICS = [
  { id: 'opec_drift', label: 'OPEC compliance drift Q3', commodity: 'CRUDE' },
  { id: 'china_pmi',  label: 'China PMI vs copper basis', commodity: 'COPPER' },
  { id: 'wheat_belt', label: 'US corn-belt drought tracker', commodity: 'CORN' },
  { id: 'lng_freight',label: 'LNG freight rates 6m forward', commodity: 'NATGAS' },
  { id: 'cocoa_west', label: 'West African cocoa harvest model', commodity: 'COCOA' },
]

function ResearchSurface() {
  const { state, dispatch } = useStore()
  const active = state.activeResearch
  if (active) {
    const daysLeft = Math.max(0, (active.dueDay || 0) - (state.dayIndex || 0))
    return (
      <div>
        <div className="text-[11px] mb-1" style={{ color: '#2E3C30' }}>
          Working: <strong style={{ color: '#17271B' }}>{active.label}</strong>
        </div>
        <div className="text-[10px] mb-2" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace' }}>
          {daysLeft > 0 ? `${daysLeft} days remaining` : 'Due today'}
        </div>
        {daysLeft <= 0 && (
          <button
            onClick={() => { dispatch({ type: 'COMPLETE_RESEARCH' }); sfx.achievement() }}
            className="text-[10px] px-2 py-1 rounded uppercase"
            style={{ background: '#1F7A43', color: '#F5EEDC', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}
          >
            Submit + claim +2 knowledge
          </button>
        )}
      </div>
    )
  }
  return (
    <div>
      <div className="text-[11px] mb-1.5" style={{ color: '#2E3C30' }}>Take on a research project (5-day):</div>
      <div className="flex flex-col gap-1">
        {RESEARCH_TOPICS.slice(0, 3).map(r => (
          <button
            key={r.id}
            onClick={() => { dispatch({ type: 'START_RESEARCH', topic: r }); sfx.click() }}
            className="text-left px-2 py-1 rounded text-[11px]"
            style={{ background: 'rgba(0,0,0,0.18)', color: '#2E3C30', border: '1px solid #D9CDAC' }}
          >
            {r.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function FirstClientCallSurface() {
  const { state, dispatch } = useStore()
  const done = state.firstClientCallDone
  if (done) {
    return (
      <div className="text-[11px]" style={{ color: '#1F7A43', fontFamily: 'JetBrains Mono, monospace' }}>
        ✓ First client call handled — {state.firstClientCallLp || 'Maple Capital'} sentiment recorded
      </div>
    )
  }
  return (
    <div>
      <div className="text-[11px] mb-2 italic" style={{ color: '#2E3C30', fontFamily: 'Playfair Display, serif' }}>
        Maple Capital is on the line. The senior trader nods at you to pick up.
      </div>
      <div className="flex flex-col gap-1">
        {[
          { id: 'confident', text: 'Walk them through your thesis confidently.', delta: +10 },
          { id: 'careful',   text: 'Be careful, hedge the answer.', delta: +3 },
          { id: 'defer',     text: 'Hand back to the senior trader.', delta: -5 },
        ].map(opt => (
          <button
            key={opt.id}
            onClick={() => { dispatch({ type: 'FIRST_CLIENT_CALL', choice: opt.id, delta: opt.delta }); sfx.achievement() }}
            className="text-left px-2 py-1.5 rounded text-[11px]"
            style={{ background: 'rgba(0,0,0,0.18)', color: '#17271B', border: '1px solid #D9CDAC' }}
          >
            {opt.text}
          </button>
        ))}
      </div>
    </div>
  )
}

function AssignedLpSurface() {
  const { state } = useStore()
  const lp = state.assignedLp || { name: 'Maple Capital', sentiment: 60 }
  const sentColour = lp.sentiment >= 70 ? '#1F7A43' : lp.sentiment >= 40 ? '#586A5B' : '#BE3A2B'
  return (
    <div>
      <div className="text-[11px] mb-1" style={{ color: '#2E3C30' }}>
        Your assigned LP: <strong style={{ color: '#17271B' }}>{lp.name}</strong>
      </div>
      <div className="text-[10px] mb-2" style={{ color: sentColour, fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
        Sentiment · {lp.sentiment}/100
      </div>
      <div className="text-[10px] italic" style={{ color: '#586A5B' }}>
        Your quarterly P&L feeds their happiness directly. Reach out in the LP Inbox to nudge sentiment.
      </div>
    </div>
  )
}

function MentorSelectionSurface() {
  const { state, dispatch } = useStore()
  const mentees = state.menteeIds || []
  const candidates = [
    { id: 'mentee_amir',  name: 'Amir Hassan',     hint: 'Quiet, sharp on metals' },
    { id: 'mentee_lia',   name: 'Lia Petrov',      hint: 'Aggressive — needs steering' },
    { id: 'mentee_yumi',  name: 'Yumi Sato',       hint: 'Quant, fluent in models' },
  ].filter(c => !mentees.includes(c.id))
  if (mentees.length >= 1) {
    return (
      <div>
        <div className="text-[11px] mb-1" style={{ color: '#2E3C30' }}>Mentoring:</div>
        {mentees.map(id => (
          <div key={id} className="text-[11px]" style={{ color: '#1F7A43', fontFamily: 'JetBrains Mono, monospace' }}>
            ✓ {id.replace('mentee_', '').replace(/^./, l => l.toUpperCase())}
          </div>
        ))}
      </div>
    )
  }
  return (
    <div>
      <div className="text-[11px] mb-1.5" style={{ color: '#2E3C30' }}>Pick a junior to mentor:</div>
      <div className="flex flex-col gap-1">
        {candidates.map(c => (
          <button
            key={c.id}
            onClick={() => { dispatch({ type: 'SELECT_MENTEE', menteeId: c.id }); sfx.achievement() }}
            className="text-left px-2 py-1 rounded text-[11px]"
            style={{ background: 'rgba(0,0,0,0.18)', color: '#2E3C30', border: '1px solid #D9CDAC' }}
          >
            <div style={{ color: '#17271B' }}>{c.name}</div>
            <div className="text-[10px] italic" style={{ color: '#586A5B' }}>{c.hint}</div>
          </button>
        ))}
      </div>
    </div>
  )
}

function BoardroomSurface() {
  const { state, dispatch } = useStore()
  const lastMonth = state.lastBoardroomMonth || 0
  const currentMonth = Math.floor((state.dayIndex || 0) / 20)
  const due = currentMonth > lastMonth
  if (!due) {
    return (
      <div className="text-[11px]" style={{ color: '#586A5B' }}>
        Next board meeting in {20 - ((state.dayIndex || 0) % 20)} days.
      </div>
    )
  }
  const decisions = [
    { id: 'hire',   text: 'Hire two new juniors at Tier-2 cost', kind: 'expand' },
    { id: 'cut',    text: 'Cut underperforming London desk by 20%', kind: 'cut' },
    { id: 'expand', text: 'Open a Singapore desk', kind: 'expand' },
  ]
  return (
    <div>
      <div className="text-[11px] mb-1.5 italic" style={{ color: '#2E3C30', fontFamily: 'Playfair Display, serif' }}>
        Monthly board. Cast your vote:
      </div>
      <div className="flex flex-col gap-1">
        {decisions.map(d => (
          <button
            key={d.id}
            onClick={() => { dispatch({ type: 'BOARDROOM_VOTE', decision: d.id, month: currentMonth }); sfx.click() }}
            className="text-left px-2 py-1.5 rounded text-[11px]"
            style={{ background: 'rgba(0,0,0,0.18)', color: '#17271B', border: '1px solid #D9CDAC' }}
          >
            {d.text}
          </button>
        ))}
      </div>
    </div>
  )
}

function YearEndLetterSurface() {
  const { state, dispatch } = useStore()
  const [tone, setTone] = useState(state.lastYearEndLetter?.tone || null)
  const [highlight, setHighlight] = useState(null)
  const submitted = state.lastYearEndLetter?.year === new Date().getFullYear()
  if (submitted) {
    return (
      <div className="text-[11px]" style={{ color: '#1F7A43', fontFamily: 'JetBrains Mono, monospace' }}>
        ✓ This year's letter signed ({state.lastYearEndLetter.tone})
      </div>
    )
  }
  return (
    <div className="flex flex-col gap-1.5">
      <div className="text-[11px]" style={{ color: '#2E3C30' }}>Annual partner letter — pick a tone:</div>
      <div className="flex gap-1">
        {['Proud', 'Measured', 'Blunt'].map(t => (
          <button
            key={t}
            onClick={() => setTone(t)}
            className="flex-1 text-[10px] px-2 py-1 rounded uppercase"
            style={{
              background: tone === t ? 'rgba(200,168,75,0.25)' : 'rgba(0,0,0,0.18)',
              color: tone === t ? '#B8922F' : '#2E3C30',
              border: tone === t ? '1px solid #B8922F' : '1px solid #D9CDAC',
              fontFamily: 'JetBrains Mono, monospace',
              letterSpacing: '0.08em',
            }}
          >
            {t}
          </button>
        ))}
      </div>
      <div className="text-[11px]" style={{ color: '#2E3C30' }}>Highlight one win:</div>
      <div className="flex flex-col gap-1">
        {['Our metals desk', 'Our LP relationships', 'Our junior promotions'].map(h => (
          <button
            key={h}
            onClick={() => setHighlight(h)}
            className="text-left px-2 py-1 rounded text-[10px]"
            style={{
              background: highlight === h ? 'rgba(200,168,75,0.18)' : 'rgba(0,0,0,0.18)',
              color: highlight === h ? '#B8922F' : '#2E3C30',
              border: highlight === h ? '1px solid #B8922F' : '1px solid #D9CDAC',
            }}
          >
            {h}
          </button>
        ))}
      </div>
      <button
        onClick={() => { dispatch({ type: 'SIGN_YEAR_END_LETTER', tone, highlight, year: new Date().getFullYear() }); sfx.achievement() }}
        disabled={!tone || !highlight}
        className="text-[10px] px-2 py-1.5 rounded uppercase disabled:opacity-40"
        style={{ background: '#A07D18', color: '#F5EEDC', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.08em' }}
      >
        Sign + send
      </button>
    </div>
  )
}

// ─── Top-level switcher ────────────────────────────────────────────────────

const RANK_HEADERS = {
  intern:    { label: '☕ Coffee run', kind: 'Daily' },
  graduate:  { label: '📝 Research project', kind: 'Weekly' },
  analyst:   { label: '📝 Research project', kind: 'Weekly' },
  junior:    { label: '☎️ First client call', kind: 'One-time' },
  trader:    { label: '👤 Assigned LP', kind: 'Quarterly' },
  senior:    { label: '🎓 Mentor selection', kind: 'Quarterly' },
  vp:        { label: '🏛️ Boardroom', kind: 'Monthly' },
  partner:   { label: '✍️ Year-end letter', kind: 'Annual' },
}

export default function RankContentPanel() {
  const { state } = useStore()
  const rank = state.rank || 'intern'
  const header = RANK_HEADERS[rank] || RANK_HEADERS.intern
  const Surface = useMemo(() => {
    switch (rank) {
      case 'intern':   return CoffeeRunSurface
      case 'graduate': return ResearchSurface
      case 'analyst':  return ResearchSurface
      case 'junior':   return FirstClientCallSurface
      case 'trader':   return AssignedLpSurface
      case 'senior':   return MentorSelectionSurface
      case 'vp':       return BoardroomSurface
      case 'partner':  return YearEndLetterSurface
      default:         return CoffeeRunSurface
    }
  }, [rank])

  return (
    <motion.div
      initial={{ opacity: 0, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl overflow-hidden"
      style={{ background: '#FCF8EE', border: '1px solid #D9CDAC' }}
    >
      <div className="px-3 py-2.5 flex items-baseline justify-between" style={{ borderBottom: '1px solid #FCF8EE' }}>
        <span style={{ color: '#B8922F', fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
          {header.label}
        </span>
        <span className="text-[9px]" style={{ color: '#7B8B7C', fontFamily: 'JetBrains Mono, monospace' }}>
          {header.kind}
        </span>
      </div>
      <div className="p-3">
        <Surface />
      </div>
    </motion.div>
  )
}
