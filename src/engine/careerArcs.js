// careerArcs.js — Career 50 Tier 6: multi-year narrative arcs.
//
// Four arcs ported from the retired firm-management prototype:
//   #34 First Scandal Arc — year 3+, junior cohort member implicated
//   #35 Whistleblower Arc — Senior+, must decide investigate/dismiss/escalate
//   #36 Recession Arc — every 5-7 years, market crash + layoff vote
//   #37 M&A Arc — your firm gets acquired; stay/transfer/founder
//
// Each arc has a single-stage payload (lightweight). The reducer
// queues + resolves them; the UI panel renders the active one.

// ─── Triggers ───────────────────────────────────────────────────────────

import { mulberry32 } from './prng.js'

const YEAR = 252  // game-days per year

// Seeded per (career, game day, arc). These rolls used to call Math.random
// directly, so whether a multi-year arc fired was not reproducible from a
// seed — and the arcs are the biggest narrative beats the career has. Each
// arc gets its own stream so adding one never shifts another's draws.
function arcRng(state, salt) {
  return mulberry32((((state?.seed || 0) + (state?.dayIndex || 0) * 131 + salt * 7717) >>> 0))
}

export function shouldFireScandal(state, rng = arcRng(state, 1)) {
  if (state.careerArcs?.scandal?.fired) return false
  const ageYears = (state.dayIndex || 0) / YEAR
  if (ageYears < 3) return false
  return rng() < 0.005  // ~once every 200 days on average after year 3
}

export function shouldFireWhistleblower(state, rng = arcRng(state, 2)) {
  if (state.careerArcs?.whistleblower?.fired) return false
  const rankIdx = ['intern','graduate','analyst','junior','trader','senior','vp','partner'].indexOf(state.rank || 'intern')
  if (rankIdx < 5) return false  // senior+
  return rng() < 0.003
}

export function shouldFireRecession(state, rng = arcRng(state, 3)) {
  const last = state.careerArcs?.recession?.lastFiredDay || 0
  if ((state.dayIndex || 0) - last < 5 * YEAR) return false
  return rng() < 0.001
}

export function shouldFireMnA(state, rng = arcRng(state, 4)) {
  if (state.careerArcs?.mna?.fired) return false
  const ageYears = (state.dayIndex || 0) / YEAR
  if (ageYears < 5) return false
  return rng() < 0.001
}

// ─── Payload generators ──────────────────────────────────────────────────

export function buildScandalPayload(state, rng = arcRng(state, 5)) {
  const cohort = state.careerCohort
  const others = cohort?.members?.filter(m => !m.isPlayer) || []
  const implicated = others.length > 0 ? others[Math.floor(rng() * others.length)] : null
  return {
    id: 'scandal',
    title: 'A scandal is breaking',
    eyebrow: '⚠️ The Scandal Arc',
    body: implicated
      ? `Compliance has pulled ${implicated.name} into a closed-door meeting. The rumour: front-running the firm's published positions. The MD wants to know what you saw. Three of you sit on that desk every day.`
      : 'A junior trader at the firm is being investigated for front-running. The MD wants to know what you saw.',
    accent: '#FC8181',
    options: [
      { id: 'defend',    label: 'Defend them. You didn\'t see anything.', impact: { reputation: +1, compliance: -2 } },
      { id: 'cooperate', label: 'Cooperate fully with compliance.',       impact: { reputation: -1, compliance: +3 } },
      { id: 'silent',    label: 'Stay silent. Let it play out.',          impact: { reputation:  0, compliance:  0 } },
    ],
  }
}

export function buildWhistleblowerPayload(state) {
  return {
    id: 'whistleblower',
    title: 'A junior comes to you',
    eyebrow: '🕯️ The Whistleblower Arc',
    body: 'A junior trader knocks on your door at 9pm. "I think Marcus is misreporting position sizes to the LP letters. The numbers don\'t add up. What do I do?"',
    accent: '#9F7AEA',
    options: [
      { id: 'investigate', label: 'Investigate quietly together.',        impact: { reputation: +2, compliance: +1 } },
      { id: 'escalate',    label: 'Escalate to the MD immediately.',      impact: { reputation:  0, compliance: +3 } },
      { id: 'dismiss',     label: 'Tell them to drop it — not their job.', impact: { reputation: -1, compliance: -2 } },
    ],
  }
}

export function buildRecessionPayload(state) {
  const cohort = state.careerCohort
  const others = cohort?.members?.filter(m => !m.isPlayer) || []
  const candidate = others.length > 0 ? others[Math.floor(rng() * others.length)] : null
  return {
    id: 'recession',
    title: 'The desk is cutting heads',
    eyebrow: '📉 The Recession Arc',
    body: candidate
      ? `Market crash. AUM down 18% across the firm. The MD wants names — who do you cut from the cohort?\n\nThe candidates: ${candidate.name} (your closest peer), or you take a 20% pay cut to keep the cohort intact.`
      : 'Market crash. The desk is cutting heads. You can name a cohort member or take a 20% pay cut yourself.',
    accent: '#F6AD55',
    options: [
      { id: 'name',     label: candidate ? `Name ${candidate.name}.` : 'Name a junior.', impact: { reputation: -2, salary: 0 } },
      { id: 'paycut',   label: 'Take the 20% pay cut yourself.',                          impact: { reputation: +3, salary: -0.2 } },
      { id: 'protest',  label: 'Push back — refuse to participate.',                     impact: { reputation: +1, salary: 0 } },
    ],
  }
}

export function buildMnAPayload(state) {
  return {
    id: 'mna',
    title: 'Your firm is being acquired',
    eyebrow: '🤝 The M&A Arc',
    body: 'A larger firm is making the offer. The deal closes in 90 days. Your seat is safe — but the culture won\'t be. The cohort will be re-shuffled, half the partners will leave.',
    accent: '#63B3ED',
    options: [
      { id: 'stay',     label: 'Stay through the merger.',                  impact: { reputation: +1, mna: 'stay' } },
      { id: 'transfer', label: 'Take a transfer offer at a rival firm.',    impact: { reputation:  0, mna: 'transfer' } },
      { id: 'founder',  label: 'Spin off with your LPs as Founder.',        impact: { reputation: +2, mna: 'founder' } },
    ],
  }
}

// Convenience: returns whichever arc should fire (or null).
export function nextArcToFire(state) {
  if (shouldFireScandal(state))       return buildScandalPayload(state)
  if (shouldFireWhistleblower(state)) return buildWhistleblowerPayload(state)
  if (shouldFireRecession(state))     return buildRecessionPayload(state)
  if (shouldFireMnA(state))           return buildMnAPayload(state)
  return null
}
