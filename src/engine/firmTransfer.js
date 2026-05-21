// firmTransfer.js — Career v2 Phase 7: firm transfer mechanic.
//
// Periodically generates transfer offers for the player at Senior+
// rank. Three flavours:
//   • lateral_within_city   — same rank, different firm in same city
//   • lateral_across_cities — same rank, different city
//   • partner_shortcut      — Partner seat at a less-prestigious firm
//
// Offers depend on the player's current cohort position + a small RNG.
// A poorly-performing player gets fewer / worse offers. A top-cohort
// VP gets multiple Partner-shortcut offers.

import { FIRMS, FIRM_LIST } from '../data/firms.js'
import { rankedCohort } from './careerCohort.js'

const RANK_ORDER = ['intern','graduate','analyst','junior','trader','senior','vp','partner']

// Minimum rank for transfer eligibility.
export const MIN_TRANSFER_RANK = 'senior'

// Returns true if the player is eligible to receive transfer offers.
export function canReceiveTransferOffers(state) {
  const rankIdx = RANK_ORDER.indexOf(state.rank || 'intern')
  if (rankIdx < RANK_ORDER.indexOf(MIN_TRANSFER_RANK)) return false
  if (!state.careerCohort) return false
  const ranked = rankedCohort(state.careerCohort)
  const me = ranked.find(r => r.isPlayer)
  if (!me) return false
  // Top half of cohort gets offers; bottom half doesn't (nobody hires you)
  return me.position <= Math.ceil(ranked.length / 2)
}

function pickRandom(arr, rng = Math.random) {
  return arr[Math.floor(rng() * arr.length)]
}

// Heuristic salary for a (rank, firm) pair.
function offerSalary(rankId, firm) {
  const base = {
    senior: 200_000, vp: 350_000, partner: 750_000,
  }[rankId] || 100_000
  return Math.round(base * (firm.salaryMult || 1) * (0.9 + Math.random() * 0.3))
}

function offerSigningBonus(rankId, firm) {
  // Signing bonus = ~half year base, scaled by firm prestige.
  const annual = offerSalary(rankId, firm)
  const tierMult = firm.prestige === 1 ? 0.2 : firm.prestige === 2 ? 0.4 : 0.7
  return Math.round(annual * tierMult)
}

function offerBookSize(rankId, firm) {
  const baseBook = {
    senior: 2_000_000, vp: 5_000_000, partner: 20_000_000,
  }[rankId] || 500_000
  return Math.round(baseBook * (firm.bookMult || 1))
}

// Generate up to 3 transfer offers. Deterministic-ish based on dayIndex.
export function generateTransferOffers(state) {
  if (!canReceiveTransferOffers(state)) return []
  const currentFirm = FIRMS[state.firmId]
  if (!currentFirm) return []
  const offers = []

  // Offer 1: lateral within the same city
  const sameCityFirms = FIRM_LIST.filter(f => f.city === currentFirm.city && f.id !== state.firmId)
  if (sameCityFirms.length > 0) {
    const target = pickRandom(sameCityFirms)
    offers.push({
      id: `tr_${state.dayIndex}_within`,
      type: 'lateral_within_city',
      targetFirmId: target.id,
      targetRankId: state.rank,
      salary: offerSalary(state.rank, target),
      signingBonus: offerSigningBonus(state.rank, target),
      bookSize: offerBookSize(state.rank, target),
      specialty: target.specialtyLabel || 'Generalist',
      pitch: `${target.shortName} has an open ${state.rank} seat. ${target.description}`,
      createdAt: state.dayIndex || 0,
    })
  }

  // Offer 2: lateral across cities — random city, similar prestige tier
  const otherCityFirms = FIRM_LIST.filter(f => f.city !== currentFirm.city && f.prestige >= currentFirm.prestige - 1)
  if (otherCityFirms.length > 0) {
    const target = pickRandom(otherCityFirms)
    offers.push({
      id: `tr_${state.dayIndex}_cross`,
      type: 'lateral_across_cities',
      targetFirmId: target.id,
      targetCityId: target.city,
      targetRankId: state.rank,
      salary: offerSalary(state.rank, target),
      signingBonus: offerSigningBonus(state.rank, target),
      bookSize: offerBookSize(state.rank, target),
      specialty: target.specialtyLabel || 'Generalist',
      pitch: `${target.shortName} is hiring at ${target.city} — same rank, different desk. ${target.description}`,
      createdAt: state.dayIndex || 0,
    })
  }

  // Offer 3: Partner shortcut — only if player is VP+ and top of cohort
  const meIsVp = (state.rank === 'vp')
  const me = rankedCohort(state.careerCohort).find(r => r.isPlayer)
  if (meIsVp && me?.position === 1) {
    const partnerFirms = FIRM_LIST.filter(f => f.prestige <= 2 && f.id !== state.firmId)
    if (partnerFirms.length > 0) {
      const target = pickRandom(partnerFirms)
      offers.push({
        id: `tr_${state.dayIndex}_shortcut`,
        type: 'partner_shortcut',
        targetFirmId: target.id,
        targetCityId: target.city,
        targetRankId: 'partner',
        salary: offerSalary('partner', target),
        signingBonus: offerSigningBonus('partner', target),
        bookSize: offerBookSize('partner', target),
        specialty: target.specialtyLabel || 'Generalist',
        pitch: `${target.shortName} has a Partner seat opening. Less prestige than ${currentFirm.shortName}, more book size and immediate equity. Take it now or wait for a London Partner slot.`,
        createdAt: state.dayIndex || 0,
      })
    }
  }

  return offers
}

// Apply a transfer — mutates firmId/cityId/rank and resets cohort.
export function applyTransfer(state, offer) {
  if (!offer) return state
  const target = FIRMS[offer.targetFirmId]
  if (!target) return state
  return {
    ...state,
    firmId: offer.targetFirmId,
    cityId: target.city,
    rank: offer.targetRankId,
    bookSize: offer.bookSize,
    cash: (state.cash || 0) + (offer.signingBonus || 0),
    personalWealth: (state.personalWealth || 0) + (offer.signingBonus || 0),
    careerCohort: null,           // forces re-init on next START_DAY
    cohortQuartersInBand: 0,
    cohortQuartersAtBottom: 0,
    cohortSlotOpen: false,
    lastPromotionDay: state.dayIndex || 0,
    pendingTransferOffers: [],
    transferHistory: [
      ...(state.transferHistory || []),
      {
        fromFirmId: state.firmId, fromCityId: state.cityId, fromRankId: state.rank,
        toFirmId: offer.targetFirmId, toCityId: target.city, toRankId: offer.targetRankId,
        signingBonus: offer.signingBonus,
        salary: offer.salary,
        type: offer.type,
        atDay: state.dayIndex || 0,
      },
    ],
  }
}
