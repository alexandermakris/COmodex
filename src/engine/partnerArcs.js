// partnerArcs.js — Career v2 Phase 8: Partner slot scarcity arcs.
//
// What the player DOES while waiting 3-7 years for a Partner slot.
// Multi-year LP relationship arcs + named-partner retirement events
// + firm-strategy consultancy + "take Partner now at smaller firm"
// dilemma fed via firmTransfer.

import { FIRMS } from '../data/firms.js'

// Named partners per firm — they retire, die, or scandal-out over time.
// When one of these triggers a retirement, a Partner slot opens at the firm.
const NAMED_PARTNERS = {
  hartwell:    [{ id: 'r_hartwell', name: 'R. Hartwell', age: 62 }, { id: 'p_caine', name: 'Penelope Caine', age: 58 }],
  sterling:    [{ id: 'd_okafor', name: 'D. Okafor', age: 55 }, { id: 'a_reid', name: 'Alistair Reid', age: 67 }],
  mercurix:    [{ id: 'a_mercier', name: 'A. Mercier', age: 60 }, { id: 'k_volkov', name: 'K. Volkov', age: 64 }],
  alphaGrain:  [{ id: 'f_dubois', name: 'F. Dubois', age: 64 }, { id: 'm_chen', name: 'M. Chen', age: 56 }],
  voss:        [{ id: 'm_voss', name: 'M. Voss', age: 68 }, { id: 'j_steiner', name: 'J. Steiner', age: 59 }],
  trafiyoura:  [{ id: 'jp_laurent', name: 'J-P. Laurent', age: 67 }, { id: 'e_yong', name: 'E. Yong', age: 62 }],
  tan:         [{ id: 'l_tan', name: 'L. Tan', age: 61 }, { id: 'p_lee', name: 'P. Lee', age: 58 }],
  eastStrait:  [{ id: 'p_lim', name: 'P. Lim', age: 56 }, { id: 's_chua', name: 'S. Chua', age: 64 }],
  emiratesRaw: [{ id: 's_almansoori', name: 'S. Al-Mansoori', age: 59 }, { id: 'm_jaber', name: 'M. Jaber', age: 65 }],
  rashid:      [{ id: 'k_rashid', name: 'K. Rashid', age: 63 }, { id: 'a_thani', name: 'A. Al-Thani', age: 61 }],
  gulfMeridian:[{ id: 'h_alfayed', name: 'H. Al-Fayed', age: 68 }, { id: 'n_qasimi', name: 'N. Al-Qasimi', age: 60 }],
  ranchland:   [{ id: 'b_mccready', name: 'B. McCready', age: 60 }, { id: 't_walker', name: 'T. Walker', age: 64 }],
  reyes:       [{ id: 'j_reyes', name: 'J. Reyes', age: 62 }, { id: 'm_garza', name: 'M. Garza', age: 57 }],
  vitora:      [{ id: 's_chen', name: 'S. Chen', age: 63 }, { id: 'd_hawthorne', name: 'D. Hawthorne', age: 66 }],
  prairie:     [{ id: 'd_schroeder', name: 'D. Schroeder', age: 64 }, { id: 'a_marek', name: 'A. Marek', age: 58 }],
  halloran:    [{ id: 'mb_halloran', name: 'M-B. Halloran', age: 67 }, { id: 'r_keane', name: 'R. Keane', age: 61 }],
  bedrock:     [{ id: 'c_becker', name: 'C. Becker', age: 56 }, { id: 's_wei', name: 'S. Wei', age: 62 }],
  schreiber:   [{ id: 'b_schreiber', name: 'B. Schreiber', age: 65 }, { id: 'a_fisher', name: 'A. Fisher', age: 60 }],
  jadeRiver:   [{ id: 'q_chen', name: 'Q. Chen', age: 57 }, { id: 'l_wang', name: 'L. Wang', age: 62 }],
  wei:         [{ id: 'z_wei', name: 'Z. Wei', age: 64 }, { id: 'y_zhou', name: 'Y. Zhou', age: 59 }],
  pampas:      [{ id: 'i_lima', name: 'I. Lima', age: 58 }, { id: 'r_silva', name: 'R. Silva', age: 65 }],
  costa:       [{ id: 'b_costa', name: 'B. Costa', age: 61 }, { id: 'a_pereira', name: 'A. Pereira', age: 57 }],
  delta:       [{ id: 'i_okafor', name: 'I. Okafor', age: 54 }, { id: 'a_eze', name: 'A. Eze', age: 63 }],
  adebayo:     [{ id: 'c_adebayo', name: 'C. Adebayo', age: 60 }, { id: 'e_obi', name: 'E. Obi', age: 56 }],
}

export function partnersAtFirm(firmId) {
  return NAMED_PARTNERS[firmId] || []
}

// Probability a partner retires in any given check (called per quarterly review).
// Roughly: a 65-year-old has ~5% chance per quarter of retiring; a 55-year-old has 1%.
function retirementProbForAge(age) {
  if (age < 55) return 0.005
  if (age < 60) return 0.01
  if (age < 65) return 0.03
  if (age < 70) return 0.06
  return 0.10
}

// Returns { event: 'retirement' | null, partnerId, partnerName, firmId, openSlot: true|false }
// when called per quarterly review at the player's firm.
export function rollPartnerEvent(firmId, rng = Math.random) {
  const partners = partnersAtFirm(firmId)
  for (const p of partners) {
    if (rng() < retirementProbForAge(p.age)) {
      return {
        event: 'retirement',
        partnerId: p.id,
        partnerName: p.name,
        firmId,
        openSlot: true,
      }
    }
  }
  return { event: null, firmId, openSlot: false }
}

// LP arcs — multi-year relationships with named LPs the player builds at VP+.
export const NAMED_LPS = [
  { id: 'maple_capital',    name: 'Maple Capital',         flavour: 'Toronto-based family office. Talks once a quarter. Pays attention to drawdown.' },
  { id: 'vance_office',     name: 'The Vance Office',      flavour: 'Old Boston money. Patient capital. Will pull if you embarrass them.' },
  { id: 'brookline',        name: 'Brookline Endowment',   flavour: 'University endowment. Wants returns + ESG. Long board meetings.' },
  { id: 'hokkaido_pension', name: 'Hokkaido Pension Fund', flavour: 'Japanese pension. Quiet, slow to allocate, slow to pull. Best LP if you can land them.' },
  { id: 'singh_holdings',   name: 'Singh Holdings',        flavour: 'Mumbai family office. Fast decisions, demanding standards. Networks aggressively.' },
]

// Get the LP arc stage for a given player + LP. Returns { stage, sentiment, last_contact_day }.
// Returns null if the LP relationship hasn't started.
export function getLpArcState(state, lpId) {
  return (state.lpArcs && state.lpArcs[lpId]) || null
}

// Update an LP arc. Stages: 'intro' → 'allocated' → 'increased' → 'redemption_pressure' | 'committed'.
export function advanceLpArc(state, lpId, nextStage, sentimentDelta = 0) {
  const cur = getLpArcState(state, lpId) || { stage: null, sentiment: 50 }
  const nextSentiment = Math.max(0, Math.min(100, cur.sentiment + sentimentDelta))
  return {
    ...state,
    lpArcs: {
      ...(state.lpArcs || {}),
      [lpId]: {
        stage: nextStage,
        sentiment: nextSentiment,
        last_contact_day: state.dayIndex || 0,
      },
    },
  }
}
