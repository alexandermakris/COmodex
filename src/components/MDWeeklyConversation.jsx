import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { selectMDConversation } from '../data/mdConversations.js'

const TONE_STYLES = {
  positive: {
    border: 'border-l-4 border-amber-400',
    badge: 'bg-amber-400/10 text-amber-300 border border-amber-400/30',
    badgeText: 'Positive Feedback',
    dot: 'bg-amber-400',
  },
  neutral: {
    border: 'border-l-4 border-slate-500',
    badge: 'bg-slate-700/50 text-slate-300 border border-slate-600',
    badgeText: 'Weekly Check-In',
    dot: 'bg-slate-400',
  },
  concern: {
    border: 'border-l-4 border-orange-500',
    badge: 'bg-orange-500/10 text-orange-300 border border-orange-500/30',
    badgeText: 'Concern Raised',
    dot: 'bg-orange-400',
  },
  warning: {
    border: 'border-l-4 border-red-500',
    badge: 'bg-red-500/10 text-red-300 border border-red-500/30',
    badgeText: 'Formal Warning',
    dot: 'bg-red-500',
  },
}

const ELABORATIONS = [
  "The fundamentals I keep coming back to are position sizing and process. Every decision should be repeatable and explainable. If you can't write it down in three sentences, the thesis isn't solid enough to trade.",
  "What I mean is this: the market doesn't reward being right — it rewards being right and sized correctly. Think about your last five trades. How many of those position sizes matched your conviction level?",
  "I'll put it plainly: at your level, the edge comes from doing the same thing well, consistently, over time. Not from finding the perfect trade. Find a process that works and repeat it.",
]

const FOCUS_SUGGESTIONS = {
  positive: "Keep doing what you're doing, but document it. Write down why each trade is on the book before you put it on. The habit of articulating the thesis is what separates a trader from a speculator.",
  neutral: "This week: focus on one commodity. Know it better than anyone on the desk. Read the morning brief, check the data, understand the supply chain. Depth over breadth.",
  concern: "This week I want to see smaller positions, more research notes before each trade, and a written thesis on every open position. Bring it to me at the end of the week.",
  warning: "Immediate priority: review everything in your book with fresh eyes. I want you to identify every position you can't fully defend and close it. Clean the book. Then we rebuild.",
}

function MdAvatar() {
  return (
    <div className="relative flex-shrink-0">
      <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-amber-400/60 flex items-center justify-center shadow-lg">
        <span className="text-xl font-bold text-amber-300 tracking-wide">RH</span>
      </div>
      <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-green-500 border-2 border-slate-900" title="In office" />
    </div>
  )
}

function MDRelationshipBar({ value }) {
  const clamped = Math.max(-10, Math.min(10, value || 0))
  const pct = ((clamped + 10) / 20) * 100
  const color = clamped >= 3 ? 'bg-amber-400' : clamped <= -3 ? 'bg-red-500' : 'bg-slate-400'
  const label = clamped >= 5 ? 'Strong — MD actively supports you'
    : clamped >= 2 ? 'Good — MD is pleased with your progress'
    : clamped <= -5 ? 'Strained — MD has serious concerns'
    : clamped <= -2 ? 'Tense — MD is watching closely'
    : 'Neutral — standard professional relationship'
  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-1">
        <span className="text-xs text-slate-400 uppercase tracking-wider font-medium">MD Relationship</span>
        <span className="text-xs text-slate-300 font-semibold">{clamped > 0 ? '+' : ''}{clamped} / 10</span>
      </div>
      <div className="relative h-2 bg-slate-700 rounded-full overflow-hidden">
        <div
          className={`absolute top-0 left-0 h-full rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${pct}%` }}
        />
        <div className="absolute top-0 left-1/2 w-px h-full bg-slate-500/60" />
      </div>
      <p className="text-xs text-slate-500 mt-1 italic">{label}</p>
    </div>
  )
}

export default function MDWeeklyConversation() {
  const { state, dispatch } = useStore()
  const [acknowledged, setAcknowledged] = useState(false)
  const [showElaboration, setShowElaboration] = useState(false)
  const [showFocusSuggestion, setShowFocusSuggestion] = useState(false)

  const template = selectMDConversation(state)
  if (!template) return null

  const stats = {
    daysPlayed: state.daysPlayed || 0,
    complianceWarning: state.flags?.complianceWarning || 0,
  }
  const mdText = typeof template.mdText === 'function'
    ? template.mdText(state.name || 'Trader', stats)
    : template.mdText

  const toneStyle = TONE_STYLES[template.tone] || TONE_STYLES.neutral
  const elaboration = ELABORATIONS[Math.floor((state.daysPlayed || 0) / 3) % ELABORATIONS.length]
  const focusSuggestion = FOCUS_SUGGESTIONS[template.tone] || FOCUS_SUGGESTIONS.neutral

  const mdRel = state.flags?.mdRel?.[state.cityId] ?? 0

  // Calendar info
  const weekNumber = Math.floor((state.daysPlayed || 0) / 7) + 1
  const dayLabels = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
  const dayOfWeek = dayLabels[(state.dayIndex || 0) % 7] || 'Monday'

  const handleAcknowledge = () => {
    dispatch({
      type: 'LOG_MD_CONVERSATION',
      entry: { day: state.dayIndex, id: template.id, tone: template.tone }
    })
    setAcknowledged(true)
  }

  const conversationLog = state.mdConversationLog || []
  const recentLog = conversationLog.slice(-3)

  const TONE_LABEL = {
    positive: 'Positive',
    neutral: 'Check-In',
    concern: 'Concern',
    warning: 'Warning',
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-4 md:p-8">
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <p className="text-xs text-amber-400/70 uppercase tracking-widest font-semibold mb-1">
            {dayOfWeek} · Week {weekNumber}
          </p>
          <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
            Managing Director — Weekly 1:1
          </h1>
          <p className="text-slate-400 text-sm mt-1">Hartwell's office, {state.cityId === 'LONDON' ? 'London' : state.cityId === 'GENEVA' ? 'Geneva' : state.cityId === 'SINGAPORE' ? 'Singapore' : state.cityId === 'DUBAI' ? 'Dubai' : 'Houston'}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left: MD Profile Card */}
          <div className="lg:col-span-1">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-xl">
              <div className="flex items-center gap-4 mb-5">
                <MdAvatar />
                <div>
                  <p className="font-bold text-white text-base leading-tight">Richard Hartwell</p>
                  <p className="text-xs text-slate-400 mt-0.5">Managing Director</p>
                  <p className="text-xs text-amber-400/80 font-medium">London Commodities</p>
                </div>
              </div>

              <div className="space-y-3 text-sm border-t border-slate-800 pt-4">
                <div className="flex justify-between">
                  <span className="text-slate-500">Industry experience</span>
                  <span className="text-slate-200 font-semibold">28 years</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Specialisation</span>
                  <span className="text-slate-200 font-semibold">Energy & Metals</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Previous roles</span>
                  <span className="text-slate-200 font-semibold">JPM, Vitol, Trafigura</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Reputation</span>
                  <span className="text-slate-200 font-semibold">Demanding but fair</span>
                </div>
              </div>

              <div className="mt-5 border-t border-slate-800 pt-4">
                <MDRelationshipBar value={mdRel} />
              </div>

              <div className="mt-4">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${toneStyle.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${toneStyle.dot}`} />
                  {toneStyle.badgeText}
                </span>
              </div>
            </div>

            {/* Previous conversations */}
            {recentLog.length > 0 && (
              <div className="mt-4 bg-slate-900/60 border border-slate-800 rounded-xl p-4">
                <p className="text-xs text-slate-500 uppercase tracking-wider font-semibold mb-3">Previous Conversations</p>
                <div className="space-y-2">
                  {recentLog.map((entry, i) => (
                    <div key={i} className="flex items-center justify-between text-xs">
                      <span className="text-slate-400">Day {entry.day}</span>
                      <span className={`px-2 py-0.5 rounded-full border text-xs font-medium ${
                        entry.tone === 'positive' ? 'bg-amber-400/10 text-amber-300 border-amber-400/20'
                        : entry.tone === 'warning' ? 'bg-red-500/10 text-red-300 border-red-500/20'
                        : entry.tone === 'concern' ? 'bg-orange-500/10 text-orange-300 border-orange-500/20'
                        : 'bg-slate-700/50 text-slate-400 border-slate-600'
                      }`}>
                        {TONE_LABEL[entry.tone] || 'Check-In'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Right: Conversation */}
          <div className="lg:col-span-2 flex flex-col gap-4">

            {/* Scene setter */}
            <div className="bg-slate-900/40 border border-slate-800/60 rounded-lg px-4 py-2.5 text-sm text-slate-500 italic">
              Hartwell gestures to the chair across the desk. He finishes a note, sets down his pen, and looks up.
            </div>

            {/* MD main message */}
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: 'easeOut' }}
              className={`bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-lg ${toneStyle.border}`}
            >
              <div className="flex items-start gap-3 mb-3">
                <div className="w-7 h-7 rounded-full bg-slate-800 border border-amber-400/40 flex items-center justify-center flex-shrink-0 mt-0.5">
                  <span className="text-[10px] font-bold text-amber-300">RH</span>
                </div>
                <div>
                  <span className="text-xs font-semibold text-slate-400">Richard Hartwell</span>
                  <span className="ml-2 text-xs text-slate-600">MD</span>
                </div>
              </div>
              <p className="text-slate-200 text-sm leading-relaxed tracking-wide">
                {mdText}
              </p>
            </motion.div>

            {/* Follow-up */}
            {template.followUp && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.35, ease: 'easeOut' }}
                className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 ml-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-1 rounded-full bg-slate-500" />
                  <span className="text-xs text-slate-500 italic">A beat. He leans back.</span>
                </div>
                <p className="text-slate-400 text-sm leading-relaxed italic">
                  "{template.followUp}"
                </p>
              </motion.div>
            )}

            {/* Elaboration if shown */}
            {showElaboration && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 ml-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-1 rounded-full bg-amber-400/60" />
                  <span className="text-xs text-slate-500 italic">Hartwell elaborates.</span>
                </div>
                <p className="text-slate-300 text-sm leading-relaxed">
                  {elaboration}
                </p>
              </motion.div>
            )}

            {/* Focus suggestion if shown */}
            {showFocusSuggestion && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3 }}
                className="bg-amber-950/30 border border-amber-800/40 rounded-xl p-4 ml-4"
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-1 rounded-full bg-amber-400" />
                  <span className="text-xs text-amber-500/80 italic">Hartwell on priorities.</span>
                </div>
                <p className="text-amber-200/80 text-sm leading-relaxed">
                  {focusSuggestion}
                </p>
              </motion.div>
            )}

            {/* Response buttons */}
            {!acknowledged ? (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5 }}
                className="flex flex-col sm:flex-row gap-2 mt-1"
              >
                <button
                  onClick={handleAcknowledge}
                  className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm px-4 py-2.5 rounded-lg transition-colors"
                >
                  Understood. I'll review my process.
                </button>
                <button
                  onClick={() => setShowElaboration(true)}
                  disabled={showElaboration}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-sm px-4 py-2.5 rounded-lg border border-slate-700 transition-colors"
                >
                  Can you elaborate?
                </button>
                <button
                  onClick={() => setShowFocusSuggestion(true)}
                  disabled={showFocusSuggestion}
                  className="flex-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-200 text-sm px-4 py-2.5 rounded-lg border border-slate-700 transition-colors"
                >
                  What should I focus on?
                </button>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-slate-900/50 border border-slate-800 rounded-xl p-4 text-center"
              >
                <p className="text-slate-500 text-sm italic">
                  You nod. Hartwell picks up his pen. The meeting is over.
                </p>
                <div className="mt-3 flex items-center justify-center gap-2 text-xs text-slate-600">
                  <div className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                  Conversation logged — Day {state.dayIndex}
                </div>
              </motion.div>
            )}

            {/* Contextual note */}
            <div className="bg-slate-900/30 border border-slate-800/40 rounded-lg p-3 text-xs text-slate-600 leading-relaxed">
              <span className="font-semibold text-slate-500">About these meetings: </span>
              Weekly 1:1s with the MD are based on your actual performance metrics — win rate, compliance record, position sizing, and research activity. The feedback is specific to your book.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
