// City-specific story arcs — unique 3-chapter narratives unlocked by living in each city.
// Each arc has a trigger rank, 3 chapters, branching choices, and stat/relationship outcomes.

export const CITY_ARC_TEMPLATES = [
  {
    id: 'london_regulatory',
    cityId: 'LONDON',
    title: 'The Regulatory Storm',
    triggerRank: 'analyst',
    chapters: [
      {
        title: 'The Notice',
        body: "A letter arrives from the FCA. Your desk has been flagged in a routine review of energy derivatives positioning. The compliance team is nervous. The MD calls you in: 'This is a fishing exercise — they do it every two years. But I want you to understand what\'s in your book before they do.' You have 48 hours.",
        choices: [
          { id: 'full_review', label: 'Do a thorough self-audit — document every position and thesis', outcome: 'positive', statDelta: { decision: 2, knowledge: 2 }, mdRelDelta: 2 },
          { id: 'compliance', label: 'Let the compliance team handle it — stay focused on the book', outcome: 'neutral', statDelta: { risk: 1 }, mdRelDelta: 0 },
          { id: 'minimal',    label: 'Provide the minimum required — no need to hand them ammunition', outcome: 'negative', statDelta: { decision: -1 }, mdRelDelta: -1 },
        ],
      },
      {
        title: 'The Interview',
        body: "The FCA analyst is calm, professional, and asks very specific questions about a crude position you held through a geopolitical event last month. The position was legitimate — but the timing looks uncomfortable from the outside. How you handle this defines how the regulator sees the desk.",
        choices: [
          { id: 'transparent', label: 'Walk through the full thesis, timing, and exit rationale — nothing to hide', outcome: 'positive', statDelta: { decision: 3, knowledge: 1 }, mdRelDelta: 1 },
          { id: 'concise',     label: 'Answer only what is asked, clearly and professionally', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 0 },
          { id: 'deflect',     label: 'Point to the firm\'s compliance framework as cover', outcome: 'negative', statDelta: { risk: -2 }, mdRelDelta: -2 },
        ],
      },
      {
        title: 'The Outcome',
        body: "The FCA closes the review with no further action. The MD sends a brief message: 'Well handled.' Three months later, you find out the desk at Harrow & Fox that got a similar letter is now under formal investigation. Your approach mattered.",
        choices: [
          { id: 'lesson',  label: 'File this as a lesson — document the process for the next time', outcome: 'positive', statDelta: { decision: 2, knowledge: 3 }, mdRelDelta: 1 },
          { id: 'move_on', label: 'Move on — clean outcome, don\'t overthink it', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 0 },
        ],
      },
    ],
  },
  {
    id: 'singapore_asia_macro',
    cityId: 'SINGAPORE',
    title: 'The Asia Pivot',
    triggerRank: 'junior',
    chapters: [
      {
        title: 'The Rotation',
        body: "The Singapore desk is repositioning its entire commodities book ahead of what the head of Asia macro is calling 'the biggest demand regime shift in a decade.' Chinese policy signals are pointing to a major infrastructure push. Every commodity from copper to iron ore is in play. The question is whether to position ahead of the announcement or wait for confirmation.",
        choices: [
          { id: 'early',   label: 'Position ahead — the signal is clear enough to act on', outcome: 'positive', statDelta: { decision: 2, knowledge: 2 }, mdRelDelta: 1 },
          { id: 'wait',    label: 'Wait for official confirmation — avoid chasing rumours', outcome: 'neutral', statDelta: { risk: 2 }, mdRelDelta: 0 },
          { id: 'partial', label: 'Take a half-size position — split the conviction', outcome: 'neutral', statDelta: { decision: 1, risk: 1 }, mdRelDelta: 0 },
        ],
      },
      {
        title: 'The Correction',
        body: "The announcement comes — but it\'s smaller than expected. Markets that priced in the full stimulus move sharply against you. Half the desk is stopped out. You\'re sitting on a loss. The head of Asia macro calls a team meeting: 'The thesis is intact. The timing was wrong. What do you do with the position?'",
        choices: [
          { id: 'hold',    label: 'Hold — the thesis is still valid, this is noise', outcome: 'positive', statDelta: { decision: 3 }, mdRelDelta: 2 },
          { id: 'cut',     label: 'Cut the position — protect capital and reload later', outcome: 'neutral', statDelta: { risk: 2 }, mdRelDelta: 0 },
          { id: 'add',     label: 'Add to the position — buy the dip if you believe the thesis', outcome: 'negative', statDelta: { decision: -1, risk: -2 }, mdRelDelta: -1 },
        ],
      },
      {
        title: 'The Vindication',
        body: "Six weeks later, the follow-through stimulus package is announced — twice the size of the first. The trade moves sharply in your favour. The Singapore head writes you up in the quarterly review as 'showing conviction in a choppy environment.' It\'s the kind of note that gets read at partner meetings.",
        choices: [
          { id: 'document', label: 'Write up the trade as a full case study — the lesson is worth more than the P&L', outcome: 'positive', statDelta: { knowledge: 5, decision: 2 }, mdRelDelta: 2 },
          { id: 'close',    label: 'Take the profit and move on to the next setup', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 1 },
        ],
      },
    ],
  },
  {
    id: 'houston_energy_crisis',
    cityId: 'HOUSTON',
    title: 'The Supply Squeeze',
    triggerRank: 'junior',
    chapters: [
      {
        title: 'The Rumour',
        body: "A contact in the Houston upstream community mentions that two major Gulf of Mexico platforms are offline for 'maintenance' — but the timeline doesn't line up with any scheduled downtime you can find. If true, the impact on US crude production could be material. No one in the market seems to know yet.",
        choices: [
          { id: 'verify',  label: 'Spend time verifying through public data and shipping records before acting', outcome: 'positive', statDelta: { knowledge: 3, decision: 2 }, mdRelDelta: 1 },
          { id: 'act',     label: 'Position immediately — first mover advantage is everything here', outcome: 'negative', statDelta: { risk: -2, decision: -1 }, mdRelDelta: -1 },
          { id: 'share',   label: 'Share it with the desk and let them decide', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 1 },
        ],
      },
      {
        title: 'The Confirmation',
        body: "Three days later, EIA data confirms an unexpected production shortfall. Crude moves 4% in the first hour of trading. You\'re already positioned. The desk is watching your book. The MD asks you to present the trade in the morning meeting — in front of the full team.",
        choices: [
          { id: 'present',  label: 'Present the full research process — show how you found it', outcome: 'positive', statDelta: { decision: 2, knowledge: 2 }, mdRelDelta: 3 },
          { id: 'brief',    label: 'Keep it brief — the result speaks for itself', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 1 },
        ],
      },
      {
        title: 'The Follow-On',
        body: "The MD offers you a formal role covering energy supply chain analysis in addition to your trading book. It means more work, less direct P&L focus, and access to better intel. It\'s the kind of role that builds a franchise.",
        choices: [
          { id: 'accept',  label: 'Accept — the intel access and franchise value are worth it', outcome: 'positive', statDelta: { knowledge: 5, decision: 2 }, mdRelDelta: 3 },
          { id: 'decline', label: 'Decline politely — you want to stay focused on the book', outcome: 'neutral', statDelta: { decision: 2 }, mdRelDelta: 0 },
        ],
      },
    ],
  },
  {
    id: 'geneva_macro_fund',
    cityId: 'GENEVA',
    title: 'The Swiss Mandate',
    triggerRank: 'trader',
    chapters: [
      {
        title: 'The Approach',
        body: "A Geneva-based macro fund approaches your firm about a co-investment mandate on agricultural commodities. They bring capital, you bring execution and research. The deal has significant upside — but the mandate terms include a performance fee that creates a conflict with your existing book. The MD wants your read.",
        choices: [
          { id: 'structure',  label: 'Propose a ring-fenced structure to eliminate the conflict', outcome: 'positive', statDelta: { decision: 3, knowledge: 2 }, mdRelDelta: 2 },
          { id: 'accept',     label: 'Accept the terms as offered — the relationship is more important', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 1 },
          { id: 'decline_it', label: 'Advise declining — the conflict risk outweighs the upside', outcome: 'neutral', statDelta: { risk: 2 }, mdRelDelta: 0 },
        ],
      },
      {
        title: 'The Test',
        body: "The fund\'s CIO sits in on your morning meeting. He asks one question: 'Walk me through your current wheat thesis.' It\'s a test — not of your position, but of your process. The room is quiet.",
        choices: [
          { id: 'thesis_full', label: 'Present the full thesis — supply, demand, seasonality, entry logic, exit conditions', outcome: 'positive', statDelta: { decision: 3, knowledge: 3 }, mdRelDelta: 2 },
          { id: 'thesis_brief', label: 'Give a clear, concise summary — one minute, three points', outcome: 'neutral', statDelta: { decision: 2 }, mdRelDelta: 1 },
          { id: 'deflect_q',   label: 'Explain that the setup is still developing and you prefer to wait before presenting', outcome: 'negative', statDelta: { decision: -1 }, mdRelDelta: -1 },
        ],
      },
      {
        title: 'The Partnership',
        body: "The fund commits to a 12-month co-investment arrangement. Your name is attached to the mandate. The Geneva desk head says, quietly, that this is how partnerships at partner-level are built. 'Not in a day. One mandate at a time.'",
        choices: [
          { id: 'commit',  label: 'Fully commit — document the mandate and build it properly', outcome: 'positive', statDelta: { decision: 2, knowledge: 2 }, mdRelDelta: 2 },
          { id: 'noted',   label: 'Acknowledge it and get back to work', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 1 },
        ],
      },
    ],
  },
  {
    id: 'dubai_geopolitical',
    cityId: 'DUBAI',
    title: 'The Gulf Window',
    triggerRank: 'junior',
    chapters: [
      {
        title: 'The Meeting',
        body: "A sovereign wealth fund contact in Abu Dhabi wants to discuss commodity allocation strategy. The meeting is informal — a dinner, not a pitch. But the scale of capital they\'re referencing would move markets. How you present yourself here will define whether future conversations happen.",
        choices: [
          { id: 'listen',   label: 'Spend most of the dinner listening — understand their framework before sharing yours', outcome: 'positive', statDelta: { decision: 2, knowledge: 3 }, mdRelDelta: 2 },
          { id: 'present',  label: 'Lay out your commodity views clearly — be the expert in the room', outcome: 'neutral', statDelta: { knowledge: 2 }, mdRelDelta: 1 },
          { id: 'network',  label: 'Focus on the relationship — trade talk can come later', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 2 },
        ],
      },
      {
        title: 'The Information',
        body: "The contact mentions, almost in passing, that the fund is moving significantly into agricultural commodities ahead of a regional food security initiative. It\'s said casually — but the implication is clear. Whether this counts as material non-public information is genuinely ambiguous.",
        choices: [
          { id: 'step_back', label: 'Step back — flag the conversation to compliance before touching anything agricultural', outcome: 'positive', statDelta: { decision: 3, risk: 2 }, mdRelDelta: 1 },
          { id: 'ignore_it', label: 'Note it but don\'t act — wait for the public signal', outcome: 'neutral', statDelta: { risk: 1 }, mdRelDelta: 0 },
          { id: 'trade',     label: 'Position in agricultural commodities — the thesis is your own anyway', outcome: 'negative', statDelta: { risk: -3, decision: -2 }, mdRelDelta: -3 },
        ],
      },
      {
        title: 'The Relationship',
        body: "Six months later, the fund publicly announces the initiative. Prices move exactly as the contact suggested. You stayed flat — and you kept the relationship. The contact calls to thank you for your discretion. 'There will be more conversations,' he says. That\'s the Dubai desk in one sentence.",
        choices: [
          { id: 'build',   label: 'Invest in the relationship — schedule a follow-up', outcome: 'positive', statDelta: { decision: 2, knowledge: 2 }, mdRelDelta: 3 },
          { id: 'wait',    label: 'Let it develop naturally — don\'t push it', outcome: 'neutral', statDelta: { decision: 1 }, mdRelDelta: 1 },
        ],
      },
    ],
  },
]

/**
 * Get the city arc to trigger for the current state.
 * Returns a template or null.
 */
export function rollCityArc(state) {
  if (state.activeCityArc && !state.activeCityArc.resolved) return null

  const RANK_ORDER = ['intern', 'graduate', 'analyst', 'junior', 'trader', 'senior', 'vp', 'partner']
  const playerTier = RANK_ORDER.indexOf(state.rank)
  const completed = state.completedCityArcs || []

  const eligible = CITY_ARC_TEMPLATES.filter(arc =>
    arc.cityId === state.cityId &&
    playerTier >= RANK_ORDER.indexOf(arc.triggerRank) &&
    !completed.includes(arc.id)
  )
  if (eligible.length === 0) return null
  return eligible[0]
}

/**
 * Apply a choice to the active city arc. Returns updated arc state.
 */
export function applyCityArcChoice(arc, choiceId) {
  const chapter = arc.chapter
  const choice = chapter.choices.find(c => c.id === choiceId)
  if (!choice) return arc

  const nextChapterIndex = arc.currentChapter + 1
  const isLast = nextChapterIndex >= arc.totalChapters

  return {
    ...arc,
    currentChapter: isLast ? arc.currentChapter : nextChapterIndex,
    chapter: isLast ? chapter : arc.chapters[nextChapterIndex],
    resolved: isLast,
    lastChoice: choice,
    statDelta: choice.statDelta || {},
    mdRelDelta: choice.mdRelDelta || 0,
  }
}
