// boutiqueFounder.js — Career v2 Phase 9: Boutique Founder spinoff.
//
// At VP rank, stuck for 4+ game-years without a Partner slot, the
// player gets a Founder Offer — leave the firm, take 2-3 LPs with
// you, found your own boutique. This is the Career → Tycoon bridge:
// accepting it seeds a Tycoon firm with the player's accumulated
// LP relationships + personal wealth + reputation, then transitions
// to Tycoon mode.

import { NAMED_LPS } from './partnerArcs.js'

const YEARS_STUCK_THRESHOLD = 4 * 252  // 4 game-years

export function isFounderEligible(state) {
  if (state.rank !== 'vp') return false
  const daysAtVp = (state.dayIndex || 0) - (state.lastPromotionDay || 0)
  if (daysAtVp < YEARS_STUCK_THRESHOLD) return false
  if (state.founderOfferDeclinedAt && (state.dayIndex - state.founderOfferDeclinedAt) < 252) return false
  return true
}

export function describeFounderOffer(state) {
  // Pick 2-3 LPs from the player's NAMED_LPS that have positive sentiment
  // and would follow them out of the firm.
  const arcs = state.lpArcs || {}
  const willingLps = NAMED_LPS.filter(lp => {
    const arc = arcs[lp.id]
    return arc && arc.sentiment >= 60
  }).slice(0, 3)
  // Fallback: if no LP arcs are warm, give them 1 generic LP so the offer
  // still makes narrative sense.
  const lps = willingLps.length > 0 ? willingLps : [NAMED_LPS[0]]
  const personalCash = state.personalWealth || 0
  const lpCommitment = lps.length * 3_000_000  // each warm LP commits ~£3M
  const initialAum = personalCash + lpCommitment
  return {
    lps: lps.map(lp => ({ id: lp.id, name: lp.name })),
    personalCash,
    lpCommitment,
    initialAum,
    salaryGiveUp: state.salary || 350_000,
    pitch: `You've been VP for ${Math.round(((state.dayIndex || 0) - (state.lastPromotionDay || 0)) / 252)} years. The Partner slot isn't opening. ${lps[0]?.name || 'A patient LP'} has offered to anchor a new firm — with you as founder + Partner. ${lps.length} LP${lps.length === 1 ? '' : 's'} committed (£${(lpCommitment / 1_000_000).toFixed(1)}M), £${(personalCash / 1_000_000).toFixed(2)}M of your personal wealth as seed. Start small, stay independent.`,
  }
}

// Accepting the offer transitions to Tycoon mode. The reducer handles
// the actual mode swap; this just builds the seed payload Tycoon will
// consume.
export function buildFounderSeed(state) {
  const offer = describeFounderOffer(state)
  return {
    founderName: state.name || 'The Founder',
    firmName: `${(state.name || 'Founder').split(' ').pop() || 'New'} Capital`,
    startingAum: offer.initialAum,
    seedLps: offer.lps,
    fromCareer: {
      cityId: state.cityId,
      previousFirmId: state.firmId,
      yearsAtVp: Math.round(((state.dayIndex || 0) - (state.lastPromotionDay || 0)) / 252),
    },
  }
}
