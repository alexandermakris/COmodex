import { mulberry32 } from '../prng.js'

// Twelfth phase of STEP_MARKET (S9 step 3 — see priceStep.js/positionStep.js/
// worldStep.js/riskStep.js/careerFeaturesStep.js/dailyRhythmStep.js/
// dayCloseStep.js/weeklyTrackersStep.js/storyStep.js/socialStep.js/
// progressionStep.js for context). Junior analyst task completion —
// self-contained, no rolls. Pure: takes today's state and dayIndex.
export function stepJuniorAnalystsPhase(state, dayIndex) {
  // ---- Block 13: Junior analyst task completion ----
  let newJuniorAnalysts = (state.juniorAnalysts || []).map(a => {
    if (!a.currentTask || a.currentTask.completed) return a
    if (dayIndex >= a.currentTask.completesDay) {
      return { ...a, currentTask: { ...a.currentTask, completed: true } }
    }
    return a
  })

  return { newJuniorAnalysts }
}

// Thirteenth phase of STEP_MARKET (S9 step 3 — see progressionStep.js and
// neighbors above for context). Desk culture events (~1/25 days) — a
// GREEN single kept separate from stepJuniorAnalystsPhase because the
// geopolitical-crisis and client-portfolio blocks (which mutate
// prices/variables) sit between them in the original case body; a GREEN
// block must not move across a mutator. Pure: takes today's state and
// dayIndex.
export function stepDeskCulturePhase(state, dayIndex) {
  // ---- Block 12: Desk culture events (~1/25 days) ----
  let newDeskCultureEvent = state.deskCultureEvent
  if (!newDeskCultureEvent && state.daysPlayed > 5) {
    const cultRng = mulberry32((state.seed + dayIndex * 263) >>> 0)()
    if (cultRng < 0.04) {
      const CULTURE_EVENTS = [
        { id: 'client_dinner', type: 'client_dinner', title: 'Client Dinner — Meridian Capital',
          description: 'A key institutional client has invited the team. Attendance means a late evening but strengthens the relationship.',
          timeLabel: 'Evening', reward: { mdRel: 2, social: 5 }, cost: { energy: -15 }, declineNote: 'Politely decline — it is optional.' },
        { id: 'charity_day', type: 'charity_day', title: 'Desk Charity Trading Day',
          description: 'The desk is running a charity trading competition. All proceeds go to a nominated cause. Light the P&L on fire, for good.',
          timeLabel: 'Morning', reward: { social: 8, decision: 1 }, cost: { energy: -5 }, declineNote: 'Skip this one.' },
        { id: 'away_day', type: 'away_day', title: 'Firm Away Day — Strategy Session',
          description: 'The MD wants the team offsite for a day. Part brainstorm, part team building. Attendance is technically optional.',
          timeLabel: 'All Day', reward: { mdRel: 3, social: 6, knowledge: 1 }, cost: { energy: -20 }, declineNote: 'Send apologies.' },
        { id: 'desk_drinks', type: 'desk_drinks', title: 'End-of-Quarter Desk Drinks',
          description: 'A solid quarter deserves a quiet drink. The team is gathering at a bar two blocks away.',
          timeLabel: 'Evening', reward: { social: 4, mdRel: 1 }, cost: { energy: -10 }, declineNote: 'Head home early.' },
      ]
      const ev = CULTURE_EVENTS[Math.floor(cultRng * 100) % CULTURE_EVENTS.length]
      newDeskCultureEvent = { ...ev, dayIndex: dayIndex }
    }
  }
  // Expire culture event after 1 day
  if (newDeskCultureEvent && dayIndex > newDeskCultureEvent.dayIndex + 1) {
    newDeskCultureEvent = null
  }

  return { newDeskCultureEvent }
}
