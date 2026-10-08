// promotionView.js — wording for the promotion status, and nothing else.
//
// Every screen that talks about promotion (Career, Office, Desk) gets its
// facts from engine/cohortPromotion.js getPromotionStatus() and its WORDS from
// here, so the three can differ in layout but never in what they claim. This
// file decides nothing: it has no thresholds, no comparisons that pick a
// verdict and no arithmetic about eligibility. If a screen needs to know
// whether the player is promotable, it asks the evaluator, not this.

const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

// The requirements as a checklist, in the order the gate names them.
export function promotionChecklist(status) {
  if (!status || status.terminal || !status.requirements) {
    return [{ key: 'terminal', met: true, text: 'Top of the ladder. Keep the seat.' }]
  }
  const r = status.requirements
  const rows = [
    {
      key: 'cohortBand', met: r.cohortBand.complete,
      text: `Finish top ${r.cohortBand.requiredPosition} of the cohort`
        + (r.cohortBand.position != null && !r.cohortBand.complete ? ` — #${r.cohortBand.position} now` : ''),
    },
    {
      key: 'tenure', met: r.tenure.complete,
      text: `Serve ${plural(r.tenure.daysRequired, 'day')} in the seat — `
        + `${Math.min(r.tenure.daysServed, r.tenure.daysRequired)}/${r.tenure.daysRequired}`,
    },
    {
      // Being in the band is live as well as counted: a full count does not
      // read as met while the player is outside the band (the next desk review
      // would reset it), so the row says what to do instead of ticking.
      key: 'reviewsInBand', met: r.reviewsInBand.complete,
      text: `${plural(r.reviewsInBand.required, 'desk review')} in a row in the band — `
        + `${Math.min(r.reviewsInBand.current, r.reviewsInBand.required)}/${r.reviewsInBand.required}`
        + (!r.reviewsInBand.inBandNow && r.reviewsInBand.current > 0 ? ' — back into the band to keep them' : ''),
    },
  ]
  if (r.seat.required) {
    rows.push({
      key: 'seat', met: r.seat.complete,
      // Short on purpose: this row sits in a narrow column. When the player is
      // ready for everything else it says when a seat is certain; seatNote() has
      // the full explanation.
      text: r.seat.complete ? `A seat is open at ${status.nextRankLabel}`
        : status.readyExceptSeat && r.seat.reviewsUntilGuaranteed > 0
          ? `No seat yet — certain in ${plural(r.seat.reviewsUntilGuaranteed, 'review')}`
          : status.readyExceptSeat ? 'No seat yet — certain next review'
            : `A seat has to open at ${status.nextRankLabel}`,

    })
  }
  return rows
}

// The rank objectives are an accelerator, not a gate - shown apart from the
// checklist so nobody reads them as a fifth requirement.
export function objectivesLine(status) {
  const o = status?.objectives
  if (!o || !o.total) return null
  const r = status.requirements
  // The note is kept to one short line: it sits in a narrow column.
  let note
  if (o.complete) {
    note = `Done — ${plural(r.tenure.acceleratedDays, 'day')} · ${plural(r.reviewsInBand.acceleratedRequired, 'desk review')}`
  } else {
    // Only promise a saving that is still on the table: tenure already served,
    // or reviews already sat, have nothing left for the objectives to cut.
    const parts = []
    if (r.tenure.daysServed < r.tenure.standardDays) parts.push(plural(o.shortensTenureBy, 'day'))
    if (r.reviewsInBand.current < r.reviewsInBand.standardRequired && o.shortensReviewsBy > 0) {
      parts.push(plural(o.shortensReviewsBy, 'desk review'))
    }
    note = parts.length ? `Cuts ${parts.join(' · ')}` : 'Nothing left for them to cut'
  }
  return { met: o.complete, text: `Rank objectives — ${o.done}/${o.total}`, note }
}

// Feedback on the seat, in plain words. Scarcity is real but never open-ended:
// once the player is ready for everything else, every desk review that passes
// without a seat makes the next one likelier, and one is certain within a
// known number of them.
export function seatNote(status) {
  const s = status?.requirements?.seat
  if (!s || !s.required || s.complete) return null
  if (!status.readyExceptSeat) {
    return `Seats at ${status.nextRankLabel} open from time to time. The better you stand when one does, the likelier it is yours.`
  }
  const n = s.reviewsUntilGuaranteed
  if (n <= 0) return `A seat at ${status.nextRankLabel} is certain at the next desk review.`
  return `No seat at ${status.nextRankLabel} yet. Every desk review you stay ready raises the odds, and one is certain within ${plural(n, 'more review')}.`
}

// One short verdict for tiles that only have room for a phrase. `tone` is a
// semantic hint ('ready' | 'waiting' | 'working' | 'info') the screen maps to
// its own colours.
export function promotionHeadline(status) {
  if (!status || status.terminal) return { text: 'TOP OF THE LADDER', tone: 'info' }
  if (status.eligible) return { text: 'PROMOTION READY', tone: 'ready' }
  const r = status.requirements
  switch (status.blocker) {
    case 'no_cohort': return { text: 'COHORT FORMING', tone: 'info' }
    case 'cohort_band': return { text: `NEED TOP ${r.cohortBand.requiredPosition}`, tone: 'working' }
    case 'tenure': return { text: `${plural(r.tenure.daysRemaining, 'DAY').toUpperCase()} TO SERVE`, tone: 'working' }
    case 'reviews_in_band':
      return { text: `${r.reviewsInBand.current}/${r.reviewsInBand.required} DESK REVIEWS IN BAND`, tone: 'working' }
    case 'waiting_for_slot': return { text: 'WAITING FOR DESK OPENING', tone: 'waiting' }
    default: return { text: 'IN PROGRESS', tone: 'working' }
  }
}

// Three clocks run on the career screens and each has its own name:
//   DESK REVIEW        every 60 days - the cohort ranking that moves the
//                      promotion counters (this)
//   QUARTERLY CHECK-IN about every 90 days - the Head of Desk's assessment
//   ANNUAL REVIEW      every 365 days - the year-end bonus and appraisal
// "REVIEW IN 41 DAYS" used to count to the annual review on the Career and
// Desk screens while promotions are decided at the desk review.
export function cohortReviewLine(status) {
  const n = status?.nextReview
  if (!n) return null
  return n.daysAway === 0 ? 'DESK REVIEW TODAY' : `NEXT DESK REVIEW IN ${plural(n.daysAway, 'DAY').toUpperCase()}`
}
