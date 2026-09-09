// recruitment.js — the graduate recruitment assessment and offer engine.
//
// A brand-new trader has no invented background (no university, no CV, no
// prior experience) — the only thing recruiters have to go on is how the
// player handles five short commodity-desk judgement scenarios. Each choice
// nudges five hidden traits; a firm's `recruitmentWeights` (src/data/firms.js)
// decide how much each trait matters to THEM, so the same assessment result
// produces different outcomes at different firms.

import { mulberry32, clamp } from './prng.js'
import { graduateFirms } from '../data/firms.js'

export const TRAITS = ['commercialInstinct', 'riskDiscipline', 'analytical', 'decisiveness', 'judgement']

export const TRAIT_LABELS = {
  commercialInstinct: 'Commercial Instinct',
  riskDiscipline: 'Risk Discipline',
  analytical: 'Analytical Reasoning',
  decisiveness: 'Decisiveness',
  judgement: 'Professional Judgement',
}

// Five short scenarios, commodity/commercial judgement rather than trivia.
// Each option's `effects` nudges one or more of the five hidden traits.
export const SCENARIOS = [
  {
    id: 'supply_shock',
    kicker: 'MONDAY, 07:42',
    prompt: 'A pipeline outage in the Gulf halts crude loadings without warning. Brent is already up 2% and climbing. Your desk head is in a meeting and can\'t be reached for twenty minutes.',
    options: [
      { id: 'a', label: 'Flag it to the desk immediately and propose a small opportunistic long, sized within your own limit.', effects: { commercialInstinct: 3, decisiveness: 2, riskDiscipline: 1 } },
      { id: 'b', label: 'Wait for the desk head — better to have sign-off before moving on anything.', effects: { riskDiscipline: 2, judgement: 1, decisiveness: -1 } },
      { id: 'c', label: 'Go in hard — a move like this doesn\'t come round twice a year.', effects: { commercialInstinct: 2, decisiveness: 2, riskDiscipline: -3 } },
      { id: 'd', label: 'Pull the physical freight data first, then decide.', effects: { analytical: 3, judgement: 1, decisiveness: -1 } },
    ],
  },
  {
    id: 'risk_limit',
    kicker: 'THE TRADE YOU BELIEVE IN',
    prompt: 'You\'ve built a genuinely strong thesis on wheat. To size it the way the thesis deserves would breach your desk\'s position limit by fifteen percent.',
    options: [
      { id: 'a', label: 'Size it right up to the limit and no further — the rule exists for a reason.', effects: { riskDiscipline: 3, judgement: 2 } },
      { id: 'b', label: 'Ask your risk manager for a documented exception, with a clear exit plan attached.', effects: { judgement: 3, commercialInstinct: 1, analytical: 1 } },
      { id: 'c', label: 'Take the full size anyway — you can always cut it fast if it turns.', effects: { commercialInstinct: 2, decisiveness: 2, riskDiscipline: -3 } },
      { id: 'd', label: 'Split it — half now within the limit, revisit the rest tomorrow.', effects: { analytical: 2, riskDiscipline: 1, decisiveness: 1 } },
    ],
  },
  {
    id: 'physical_futures_gap',
    kicker: 'THE PHYSICAL DESK CALLS',
    prompt: 'Your physical desk is quoting a cargo forty cents under where the futures curve says fair value should be. Either the cargo is genuinely cheap, or the curve is about to move.',
    options: [
      { id: 'a', label: 'Trust the physical print — it\'s a real cargo from a real buyer.', effects: { commercialInstinct: 3, analytical: 1 } },
      { id: 'b', label: 'Check freight, quality specs and delivery timing before concluding anything.', effects: { analytical: 3, judgement: 1, decisiveness: -1 } },
      { id: 'c', label: 'Assume the futures market knows something you don\'t, and stand aside.', effects: { riskDiscipline: 1, judgement: 1, decisiveness: -1, commercialInstinct: -1 } },
      { id: 'd', label: 'Trade the spread — long the cargo, short the futures — and let the gap close itself.', effects: { commercialInstinct: 2, analytical: 2, decisiveness: 1 } },
    ],
  },
  {
    id: 'logistics_delay',
    kicker: 'A VESSEL, A STRIKE, A DEADLINE',
    prompt: 'A vessel carrying your cargo is delayed three days by a strike-hit port. Your counterparty\'s contract has a tight delivery window written into it.',
    options: [
      { id: 'a', label: 'Call the counterparty today, be upfront about the delay, and renegotiate the window.', effects: { commercialInstinct: 2, judgement: 2, decisiveness: 1 } },
      { id: 'b', label: 'Say nothing yet — the strike might resolve before it actually matters.', effects: { riskDiscipline: -2, judgement: -2 } },
      { id: 'c', label: 'Quietly line up a backup vessel in parallel while you wait for news.', effects: { analytical: 2, decisiveness: 2, judgement: 1 } },
      { id: 'd', label: 'Escalate to your desk head immediately and let them make the call.', effects: { judgement: 1, riskDiscipline: 1, decisiveness: -2 } },
    ],
  },
  {
    id: 'senior_pressure',
    kicker: 'A SENIOR TRADER LEANS ON YOU',
    prompt: 'A senior trader tells you to "stop overthinking it" and put on double the size you\'re comfortable with, on a trade you don\'t fully believe in.',
    options: [
      { id: 'a', label: 'Push back — lay out your read plainly, and hold your size.', effects: { judgement: 3, riskDiscipline: 2, decisiveness: 1 } },
      { id: 'b', label: 'Compromise — increase the size modestly, and note your reservations in writing.', effects: { judgement: 1, riskDiscipline: 1, analytical: 1 } },
      { id: 'c', label: 'Do as he says — he\'s senior, he\'s probably right.', effects: { riskDiscipline: -3, decisiveness: -1 } },
      { id: 'd', label: 'Ask him to walk you through his reasoning first, then decide for yourself.', effects: { analytical: 2, judgement: 2, decisiveness: -1 } },
    ],
  },
]

/** Raw trait deltas -> 0-100 scores. Tuned so a run of the strongest option
 * on every scenario lands near 95-100, and the weakest near 5-15. */
export function scoreAssessment(chosenOptionIds) {
  const totals = Object.fromEntries(TRAITS.map(t => [t, 0]))
  SCENARIOS.forEach((scenario, i) => {
    const optId = chosenOptionIds[i]
    const opt = scenario.options.find(o => o.id === optId)
    if (!opt) return
    for (const [trait, delta] of Object.entries(opt.effects)) {
      totals[trait] = (totals[trait] || 0) + delta
    }
  })
  const scores = {}
  for (const trait of TRAITS) {
    scores[trait] = Math.round(clamp(50 + totals[trait] * 6, 0, 100))
  }
  return scores
}

/** Weighted fit of an assessment result against one firm's hiring profile, 0-100. */
export function computeFirmFit(scores, firm) {
  const weights = firm.recruitmentWeights || {}
  const totalWeight = Object.values(weights).reduce((a, b) => a + b, 0) || 1
  const weighted = Object.entries(weights).reduce((sum, [trait, w]) => sum + (scores[trait] || 0) * w, 0)
  return weighted / totalWeight
}

/**
 * Rolls the outcome for every applied firm. ~87% of the result is
 * assessment/fit; ~13% is seeded variability so results aren't perfectly
 * deterministic — small enough that a strong candidate can still land the
 * most prestigious firm on their applied list, large enough that a weak
 * candidate can occasionally get lucky at an easy one.
 *
 * Guarantees at least 2 offers (or every applied firm, if fewer than 2 were
 * applied to) so onboarding can never dead-end.
 */
export function rollOffers(scores, firmIds, seed) {
  const rng = mulberry32(seed >>> 0)
  const firms = firmIds.map(id => graduateFirms().find(f => f.id === id)).filter(Boolean)

  const results = firms.map(firm => {
    const fit = computeFirmFit(scores, firm)
    const variability = rng() * 100
    const finalScore = clamp(fit * 0.87 + variability * 0.13, 0, 100)
    const bar = 35 + (firm.competitionLevel ?? 0.3) * 40
    return { firmId: firm.id, fit: Math.round(fit), finalScore: Math.round(finalScore), bar: Math.round(bar), offered: finalScore >= bar }
  })

  const minOffers = Math.min(2, results.length)
  if (results.filter(r => r.offered).length < minOffers) {
    const byScore = [...results].sort((a, b) => b.finalScore - a.finalScore)
    for (const r of byScore) {
      if (results.filter(x => x.offered).length >= minOffers) break
      results.find(x => x.firmId === r.firmId).offered = true
    }
  }
  return results
}
