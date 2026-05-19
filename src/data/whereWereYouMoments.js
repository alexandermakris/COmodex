// whereWereYouMoments.js
// Career bible Feature 8 — "Where Were You When" moments.
//
// Scripted memorable events that fire once per career — the days a
// player will remember years later. Each moment has a trigger condition
// (period of career, market state, era, or rank milestone) and a
// dramatic full-screen card that interrupts the normal day.
//
// Surfaced via state.whereWereYouEvent (set by store / engine when a
// trigger condition matches and the event hasn't fired yet for this
// save).

// ─── The 12 scripted moments ──────────────────────────────────────────────

export const WHERE_WERE_YOU_MOMENTS = [
  {
    id: 'first_million_screen',
    triggerFn: (state) => (state.peakEquity || state.cash) >= 1_000_000 && !state.flags?.firstMillionSeen,
    eyebrow: 'A career moment',
    headline: 'The first million.',
    body: 'The screen ticked over and the number had seven figures. Most of the desks at COmodex never see that line. You will remember the room you were in when it happened. So will the people who sat near you.',
    closeLabel: 'I\'ll remember.',
    accent: '#C8A84B',
    glyph: '★',
  },
  {
    id: 'first_real_loss',
    triggerFn: (state) =>
      (state.personalBests?.biggestLoss || 0) <= -10000 &&
      !state.flags?.firstRealLossSeen &&
      (state.daysPlayed || 0) >= 10,
    eyebrow: 'A career moment',
    headline: 'Your first real loss.',
    body: 'A loss large enough to remember. The number that, ten years from now, you will still cite in interviews when someone asks what taught you the most. You walked home that night carrying it. Tomorrow you sat back down.',
    closeLabel: 'File it.',
    accent: '#FC8181',
    glyph: '◇',
  },
  {
    id: 'first_promotion',
    triggerFn: (state) =>
      state.rank && state.rank !== 'analyst' && state.rank !== 'intern' &&
      !state.flags?.firstPromotionSeen,
    eyebrow: 'A career moment',
    headline: 'They moved you up.',
    body: 'The promotion came in an email a Wednesday afternoon. You read it three times before you believed it. The desk noticed. The MD noticed. Most of all — you noticed.',
    closeLabel: 'On.',
    accent: '#48BB78',
    glyph: '↑',
  },
  {
    id: 'first_partner_meeting',
    triggerFn: (state) =>
      state.rank === 'partner' && !state.flags?.firstPartnerSeen,
    eyebrow: 'A career moment',
    headline: 'You walked into the partner meeting.',
    body: 'The room is small. The conversations are slower. People listen when you speak. The version of you who first sat down at the desk would not have believed the version of you walking into this room.',
    closeLabel: 'Sit down.',
    accent: '#C8A84B',
    glyph: '◆',
  },
  {
    id: 'major_crisis_day',
    triggerFn: (state) => {
      const peak = state.peakEquity || state.initialCash || 50_000
      const cur = state.cash || 0
      return (peak - cur) / peak >= 0.40 && !state.flags?.majorCrisisSeen
    },
    eyebrow: 'A market day',
    headline: 'A day people will talk about for years.',
    body: 'A 40% drawdown. The kind of session that ends up in textbooks. You were on the desk. You traded through it. The story of your career now has this day in it — how you reacted will be the part that matters.',
    closeLabel: 'Keep trading.',
    accent: '#FC8181',
    glyph: '⚠',
  },
  {
    id: 'first_million_won_single_trade',
    triggerFn: (state) =>
      (state.personalBests?.biggestWin || 0) >= 250000 &&
      !state.flags?.bigSingleWinSeen,
    eyebrow: 'A trade to remember',
    headline: 'A quarter-million on one trade.',
    body: 'The biggest single trade of your career so far. The desk will reference it for months. You will reference it for years.',
    closeLabel: 'Logged.',
    accent: '#C8A84B',
    glyph: '★',
  },
  {
    id: 'one_year_anniversary',
    triggerFn: (state) =>
      (state.daysPlayed || 0) >= 250 && !state.flags?.oneYearSeen,
    eyebrow: 'A career moment',
    headline: 'One year on the desk.',
    body: 'A year. The MD nodded as you walked in. The intern who started after you is no longer the new person on the floor — that is you no longer. The desk feels different. You feel different.',
    closeLabel: 'Onwards.',
    accent: '#C8A84B',
    glyph: '◉',
  },
  {
    id: 'first_published_thesis',
    triggerFn: (state) => {
      const acc = state.thesisAccuracy || { correct: 0, total: 0 }
      return acc.total >= 20 && acc.correct / acc.total >= 0.65 && !state.flags?.publishedThesisSeen
    },
    eyebrow: 'A career moment',
    headline: 'They asked you to publish.',
    body: 'The MD pulled you aside. "Your thesis hit rate is the highest on the floor over twenty trades. Put your views on the wire. The clients should see your name."',
    closeLabel: 'I\'ll write it.',
    accent: '#C8A84B',
    glyph: '✎',
  },
  {
    id: 'first_press_mention',
    triggerFn: (state) =>
      state.lastBloombergMomentDay && !state.flags?.firstPressSeen,
    eyebrow: 'A career moment',
    headline: 'Your name in print.',
    body: 'CommodTimes ran a profile on you this morning. You read the first line and reread it. Your mother is going to call. So is a former classmate you have not heard from in years.',
    closeLabel: 'Save the clipping.',
    accent: '#C8A84B',
    glyph: '◰',
  },
  {
    id: 'first_city_move',
    triggerFn: (state) => {
      const cities = new Set((state.careerTimeline || [])
        .filter(e => e.kind === 'city_move' || e.cityId)
        .map(e => e.cityId))
      return cities.size >= 2 && !state.flags?.firstMoveSeen
    },
    eyebrow: 'A life moment',
    headline: 'A new city.',
    body: 'The firm wanted you somewhere else. The decision was easier than you thought. The apartment in the old city is being sublet. The desk in the new city is bigger. Different language for "coffee" in the morning.',
    closeLabel: 'Settle in.',
    accent: '#C8A84B',
    glyph: '⌖',
  },
  {
    id: 'first_decade_milestone',
    triggerFn: (state) =>
      (state.daysPlayed || 0) >= 2500 && !state.flags?.decadeSeen,
    eyebrow: 'A career moment',
    headline: 'Ten years on the desk.',
    body: 'A decade. You can name every junior who has come through. The wall behind you has plaques. The MDs who hired you have retired or moved on. You are now the institutional memory of the floor.',
    closeLabel: 'Carry it.',
    accent: '#C8A84B',
    glyph: 'X',
  },
  {
    id: 'pre_retirement_glance',
    triggerFn: (state) =>
      (state.daysPlayed || 0) >= 3500 && !state.flags?.preRetSeen,
    eyebrow: 'A life moment',
    headline: 'You thought about stopping.',
    body: 'You sat at the desk this morning and the thought arrived without warning — that one day you will have done this for the last time. Not today, not soon, but eventually. It changes the morning.',
    closeLabel: 'Today still.',
    accent: '#A0AEC0',
    glyph: '◐',
  },
]

// ─── Picker ───────────────────────────────────────────────────────────────

// Walk the moment list and return the first one whose trigger fires.
// Returns null if nothing fires. Caller is responsible for setting the
// `flags.<id>Seen` field so the same moment doesn't fire twice.
export function pickWhereWereYouMoment(state) {
  if (!state) return null
  for (const m of WHERE_WERE_YOU_MOMENTS) {
    try {
      if (m.triggerFn(state)) return m
    } catch {}
  }
  return null
}

// Map moment id → flag field. Used by the reducer that records the
// firing without each moment having to declare its own flag string.
export function flagFieldFor(momentId) {
  const map = {
    first_million_screen: 'firstMillionSeen',
    first_real_loss: 'firstRealLossSeen',
    first_promotion: 'firstPromotionSeen',
    first_partner_meeting: 'firstPartnerSeen',
    major_crisis_day: 'majorCrisisSeen',
    first_million_won_single_trade: 'bigSingleWinSeen',
    one_year_anniversary: 'oneYearSeen',
    first_published_thesis: 'publishedThesisSeen',
    first_press_mention: 'firstPressSeen',
    first_city_move: 'firstMoveSeen',
    first_decade_milestone: 'decadeSeen',
    pre_retirement_glance: 'preRetSeen',
  }
  return map[momentId] || `${momentId}Seen`
}
