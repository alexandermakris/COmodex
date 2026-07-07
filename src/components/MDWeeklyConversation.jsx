import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { selectMDConversation } from '../data/mdConversations.js'
import { gold, surface, text as ink, status, type as type_, cls, motion as mo } from '../styles/tokens.js'

const TONE_STYLES = {
  positive: {
    accent: gold.base,
    border: 'border-l-4 border-[#C8A84B]',
    badge: 'bg-[#C8A84B]/10 text-[#E8C56B] border border-[#C8A84B]/30',
    badgeText: 'Positive',
    dot: 'bg-[#C8A84B]',
  },
  neutral: {
    accent: ink.muted,
    border: 'border-l-4 border-[#2D3748]',
    badge: 'bg-[#1C2333]/60 text-[#A0AEC0] border border-[#2D3748]',
    badgeText: 'Check-in',
    dot: 'bg-[#A0AEC0]',
  },
  concern: {
    accent: status.warn,
    border: 'border-l-4 border-[#F6AD55]',
    badge: 'bg-[#F6AD55]/10 text-[#F6AD55] border border-[#F6AD55]/30',
    badgeText: 'Concern raised',
    dot: 'bg-[#F6AD55]',
  },
  warning: {
    accent: status.loss,
    border: 'border-l-4 border-[#FC8181]',
    badge: 'bg-[#FC8181]/10 text-[#FC8181] border border-[#FC8181]/30',
    badgeText: 'Formal warning',
    dot: 'bg-[#FC8181]',
  },
}

// Hartwell, when asked to elaborate. He distrusts adjectives, praises briefly,
// and reaches for the Vitol years when a point needs weight.
const ELABORATIONS = {
  positive: [
    "You want elaboration on a good week. Fine. The entries were early enough, the sizes matched the conviction, and you got out without ceremony. That's the whole review. At Vitol we'd have said nothing at all and let the book speak.",
    "'Good' is an adjective and I don't trade adjectives. What I can measure: entry timing, sizing against conviction, exit discipline. This week the three agreed with each other. That happens less often than you'd think.",
    "Not much to add. You did the work and the numbers followed. Write down what you did — precisely, no flattery — because in the next drawdown you won't remember it, and the notebook will.",
  ],
  neutral: [
    "Position sizing and process. Every decision repeatable and explainable. If the thesis doesn't fit in three sentences, it isn't a thesis. It's a mood with a ticket attached.",
    "The market doesn't pay you for being right. It pays you for being right and sized properly. Go back through your last five tickets and count how many sizes actually matched the conviction. The number is usually smaller than people expect.",
    "Edge at your level is doing one thing well, repeatedly, for a long time. Not the perfect trade — there's no such instrument. There's a process, run daily, until the compounding shows up in the book.",
    "Ten years at Vitol taught me one thing worth repeating: the traders who lasted were not the clever ones. They were the ones whose Tuesday looked like their Thursday. Consistency is a skill. Treat it like one.",
  ],
  concern: [
    "When a book drifts it's rarely one bad trade. It's ten small permissions you gave yourself, one at a time. I've watched it happen at three firms. Find the first permission and revoke it.",
    "I sat next to a man at Vitol who was twice as clever as either of us and blew up twice. Cleverness wasn't the issue. He couldn't say 'I don't know' with money on the line. Practice saying it. It's cheaper than the alternative.",
    "Here's what I mean, without decoration: your losses are behaving normally and your winners aren't paying for them. That's a process problem, and process problems don't fix themselves. They calcify.",
  ],
  warning: [
    "Elaboration: the sequence is warning, infraction, escalation, and then a conversation with people who don't work in this building. I've seen careers end at step three. Yours is at step one. Keep it there.",
    "I'll say this once, plainly. Talent buys you patience from me. It buys you nothing from the regulator. At Vitol I watched a twenty-year man walk out with a box over one shortcut he'd taken forty times before. The forty-first counted.",
    "You want more detail. The detail is that I now read your book before I read anyone else's, and I would like to stop. What changes that is boring, defensible trading, documented, for several consecutive weeks.",
  ],
}

// Hartwell on priorities, per tone.
const FOCUS_SUGGESTIONS = {
  positive: [
    "Keep the process. Document it. One line per ticket: why it's on, what kills it. The habit of writing the thesis down is what separates a trader from a customer.",
    "This week, do nothing new. Same setups, same sizes. I want to see whether the edge survives being ordinary.",
    "Pick your best trade of the week and write down what you'd have done at half conviction. Sizing to conviction is the next skill. The rest you have.",
  ],
  neutral: [
    "One commodity. Know it better than anyone on this floor. Morning brief, the data, the supply chain end to end. Depth beats breadth at your stage — breadth is what you buy later with depth.",
    "Before each ticket this week, write the exit first. Both directions. If you can't name the price where you're wrong, you don't have a position. You have an opinion.",
    "Spend one evening with your closed trades and sort them by what you knew at entry, not what happened after. The market grades on outcomes. I grade on process. Only one of those is in your control.",
    "Read the morning brief before you look at the prices, not after. Prices first turns research into rationalisation. I've watched it ruin better readers than you.",
  ],
  concern: [
    "Smaller positions, more written theses, and a note on every open position by Friday. On my desk. Not because I enjoy paperwork — because writing it down makes the weak ones obvious.",
    "This week you cut every position you can't defend in two sentences. Not trim. Cut. Then we look at what's left and decide if it deserves the capital.",
    "No new positions before noon. Use the morning to read. A forced pause does more for a drifting book than any amount of advice from me.",
  ],
  warning: [
    "Immediate priority: go through the book line by line and close anything you can't fully defend. Clean it. Then we rebuild from zero, slowly, with everything written down.",
    "This week the book stays small enough that nothing in it can hurt the firm. That is not a suggestion. Show me a flat, documented, boring week and we'll talk about limits again.",
    "Every ticket this week comes with a written thesis before it goes on, and you copy compliance on all of it. Tedious, yes. Tedium is what rebuilding trust looks like.",
  ],
}

function pickFromPool(pool, tone, seed) {
  const bucket = pool[tone] || pool.neutral
  return bucket[Math.abs(seed) % bucket.length]
}

function MdAvatar() {
  return (
    <div className="relative flex-shrink-0">
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center"
        style={{
          backgroundColor: surface.raisedHi,
          border: `2px solid ${gold.edge}`,
          boxShadow: `0 0 24px -6px ${gold.glow}`,
        }}
      >
        <span
          className="text-xl tracking-wide"
          style={{ fontFamily: type_.serif, color: gold.warm }}
        >
          RH
        </span>
      </div>
      <span
        className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-[#48BB78]"
        style={{ border: `2px solid ${surface.deep}` }}
        title="In office"
      />
    </div>
  )
}

function MDRelationshipBar({ value }) {
  const clamped = Math.max(-10, Math.min(10, value || 0))
  const pct = ((clamped + 10) / 20) * 100
  const barColor = clamped >= 3 ? gold.base : clamped <= -3 ? status.loss : ink.faint
  const label = clamped >= 5 ? 'Strong — he takes your calls first'
    : clamped >= 2 ? 'Good — he reads your book without frowning'
    : clamped <= -5 ? 'Strained — he reads your book first, and not kindly'
    : clamped <= -2 ? 'Tense — he is watching closely'
    : 'Neutral — strictly professional'
  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-1">
        <span className={cls.sectionLabel}>MD relationship</span>
        <span
          className="text-xs font-semibold"
          style={{ fontFamily: type_.mono, color: ink.body }}
        >
          {clamped > 0 ? '+' : ''}{clamped} / 10
        </span>
      </div>
      <div className="relative h-2 rounded-full overflow-hidden" style={{ backgroundColor: surface.border }}>
        <div
          className="absolute top-0 left-0 h-full rounded-full transition-all duration-700"
          style={{ width: `${pct}%`, backgroundColor: barColor }}
        />
        <div className="absolute top-0 left-1/2 w-px h-full" style={{ backgroundColor: surface.borderHi }} />
      </div>
      <p className="text-xs mt-1 italic" style={{ color: ink.faint }}>{label}</p>
    </div>
  )
}

const CITY_LABELS = {
  LONDON: 'London',
  GENEVA: 'Geneva',
  SINGAPORE: 'Singapore',
  DUBAI: 'Dubai',
  HOUSTON: 'Houston',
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
  const weekSeed = Math.floor((state.daysPlayed || 0) / 7)
  const elaboration = pickFromPool(ELABORATIONS, template.tone, weekSeed)
  const focusSuggestion = pickFromPool(FOCUS_SUGGESTIONS, template.tone, weekSeed + 1)

  const mdRel = state.flags?.mdRel?.[state.cityId] ?? 0

  const weekNumber = weekSeed + 1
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
    neutral: 'Check-in',
    concern: 'Concern',
    warning: 'Warning',
  }

  const secondaryBtn =
    'flex-1 min-h-[44px] px-4 py-2.5 rounded-xl text-sm transition-colors duration-200 ' +
    'bg-[#0D1220] border border-[#2D3748] text-[#CBD5E0] ' +
    'hover:border-[#C8A84B]/45 hover:text-[#E8C56B] ' +
    'disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-[#2D3748] disabled:hover:text-[#CBD5E0]'

  return (
    <div className={`${cls.page} p-4 md:p-8`}>
      <div className="max-w-5xl mx-auto">

        {/* Header */}
        <div className="mb-8">
          <p className={`${cls.ceremonialLabel} mb-2`}>
            {dayOfWeek} · Week {weekNumber}
          </p>
          <h1
            className="text-2xl md:text-3xl tracking-tight"
            style={{ fontFamily: type_.serif, color: ink.hi }}
          >
            The Weekly 1:1
          </h1>
          <p className="text-sm mt-1" style={{ color: ink.muted }}>
            Hartwell's office, {CITY_LABELS[state.cityId] || 'Houston'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* Left: MD Profile Card */}
          <div className="lg:col-span-1">
            <div className={`${cls.card} p-5`}>
              <div className="flex items-center gap-4 mb-5">
                <MdAvatar />
                <div>
                  <p
                    className="text-lg leading-tight"
                    style={{ fontFamily: type_.serif, color: ink.hi }}
                  >
                    Richard Hartwell
                  </p>
                  <p className="text-xs mt-0.5" style={{ color: ink.muted }}>Managing Director</p>
                  <p className="text-xs font-medium" style={{ color: gold.base }}>London Commodities</p>
                </div>
              </div>

              <div
                className="space-y-3 text-sm pt-4"
                style={{ borderTop: `1px solid ${surface.border}` }}
              >
                <div className="flex justify-between">
                  <span style={{ color: ink.faint }}>Industry experience</span>
                  <span style={{ color: ink.body, fontFamily: type_.mono }}>28 years</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: ink.faint }}>Specialisation</span>
                  <span style={{ color: ink.body }}>Energy & Metals</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: ink.faint }}>Previous roles</span>
                  <span style={{ color: ink.body }}>JPM, Vitol, Trafigura</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: ink.faint }}>Reputation</span>
                  <span style={{ color: ink.body }}>Demanding but fair</span>
                </div>
              </div>

              <div className="mt-5 pt-4" style={{ borderTop: `1px solid ${surface.border}` }}>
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
              <div className={`${cls.card} mt-4 p-4`}>
                <p className={`${cls.sectionLabel} mb-3`}>Previous conversations</p>
                <div className="space-y-2">
                  {recentLog.map((entry, i) => {
                    const entryStyle = TONE_STYLES[entry.tone] || TONE_STYLES.neutral
                    return (
                      <div key={i} className="flex items-center justify-between text-xs">
                        <span style={{ color: ink.muted, fontFamily: type_.mono }}>Day {entry.day}</span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${entryStyle.badge}`}>
                          {TONE_LABEL[entry.tone] || 'Check-in'}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Right: Conversation */}
          <div className="lg:col-span-2 flex flex-col gap-4">

            {/* Scene setter */}
            <div
              className="rounded-xl px-4 py-2.5 text-sm italic"
              style={{
                backgroundColor: gold.faint,
                border: `1px solid ${surface.border}`,
                color: ink.faint,
              }}
            >
              Hartwell gestures to the chair across the desk. He finishes a note, sets down his pen, and looks up.
            </div>

            {/* MD main message */}
            <motion.div
              {...mo.fadeUp}
              className={`${cls.card} p-5 ${toneStyle.border}`}
            >
              <div className="flex items-start gap-3 mb-3">
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5"
                  style={{ backgroundColor: surface.raisedHi, border: `1px solid ${gold.edge}` }}
                >
                  <span className="text-[10px]" style={{ fontFamily: type_.serif, color: gold.warm }}>RH</span>
                </div>
                <div>
                  <span
                    className="text-sm"
                    style={{ fontFamily: type_.serif, color: ink.hi }}
                  >
                    Richard Hartwell
                  </span>
                  <span className="ml-2 text-xs" style={{ color: ink.ghost, fontFamily: type_.mono }}>MD</span>
                </div>
              </div>
              <p className="text-sm leading-relaxed" style={{ color: ink.body }}>
                {mdText}
              </p>
            </motion.div>

            {/* Follow-up */}
            {template.followUp && (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.35, ease: 'easeOut' }}
                className={`${cls.card} p-4 ml-4`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-1 rounded-full" style={{ backgroundColor: ink.ghost }} />
                  <span className="text-xs italic" style={{ color: ink.faint }}>A beat. He leans back.</span>
                </div>
                <p className="text-sm leading-relaxed italic" style={{ color: ink.muted }}>
                  "{template.followUp}"
                </p>
              </motion.div>
            )}

            {/* Elaboration if shown */}
            {showElaboration && (
              <motion.div
                {...mo.fadeUp}
                className={`${cls.card} p-4 ml-4`}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-1 rounded-full" style={{ backgroundColor: gold.base }} />
                  <span className="text-xs italic" style={{ color: ink.faint }}>Hartwell elaborates.</span>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: ink.body }}>
                  {elaboration}
                </p>
              </motion.div>
            )}

            {/* Focus suggestion if shown */}
            {showFocusSuggestion && (
              <motion.div
                {...mo.fadeUp}
                className="rounded-2xl p-4 ml-4"
                style={{
                  backgroundColor: gold.faint,
                  border: `1px solid ${gold.edge}`,
                }}
              >
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-1 h-1 rounded-full" style={{ backgroundColor: gold.base }} />
                  <span className="text-xs italic" style={{ color: gold.base }}>Hartwell on priorities.</span>
                </div>
                <p className="text-sm leading-relaxed" style={{ color: ink.body }}>
                  {focusSuggestion}
                </p>
              </motion.div>
            )}

            {/* Response buttons */}
            {!acknowledged ? (
              <motion.div
                {...mo.fadeIn}
                transition={{ delay: 0.5 }}
                className="flex flex-col sm:flex-row gap-2 mt-1"
              >
                <button
                  onClick={handleAcknowledge}
                  className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl font-semibold text-sm transition-all duration-200 bg-gradient-to-b from-[#E8C56B] to-[#C8A84B] text-[#0A0E1A] hover:from-[#FFE066] hover:to-[#E8C56B]"
                >
                  Understood. I'll review my process.
                </button>
                <button
                  onClick={() => setShowElaboration(true)}
                  disabled={showElaboration}
                  className={secondaryBtn}
                >
                  Can you elaborate?
                </button>
                <button
                  onClick={() => setShowFocusSuggestion(true)}
                  disabled={showFocusSuggestion}
                  className={secondaryBtn}
                >
                  What should I focus on?
                </button>
              </motion.div>
            ) : (
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                className={`${cls.card} p-4 text-center`}
              >
                <p className="text-sm italic" style={{ color: ink.muted }}>
                  You nod. Hartwell picks up his pen. The meeting is over.
                </p>
                <div
                  className="mt-3 flex items-center justify-center gap-2 text-xs"
                  style={{ color: ink.ghost, fontFamily: type_.mono }}
                >
                  <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: ink.ghost }} />
                  Conversation logged — Day {state.dayIndex}
                </div>
              </motion.div>
            )}

            {/* Contextual note */}
            <div
              className="rounded-xl p-3 text-xs leading-relaxed"
              style={{
                backgroundColor: surface.raised,
                border: `1px solid ${surface.border}`,
                color: ink.ghost,
              }}
            >
              <span className="font-semibold" style={{ color: ink.faint }}>About these meetings: </span>
              Hartwell reads the book, not the mood. His feedback tracks your actual numbers — win rate, compliance record, sizing, research activity.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
