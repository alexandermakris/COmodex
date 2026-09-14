// Society Page — Bloomberg-style auto-generated player profiles that appear
// in CommodTimes. Six templates trigger on specific milestones:
//
//   comeback        — climbed from bottom-half to top-half of a league
//   hot_streak      — 5+ consecutive winning trades
//   blowup          — 30%+ single-day drawdown
//   contrarian_win  — profitable trade against cohort consensus
//   rookie_standout — first promotion / big trade under 30 days
//   retiring_legend — career retirement event
//
// The Society Page surfaces the player as a *character* in the in-game press.
// One profile per trigger per career (no repeat spam).

import { calendarFor } from '../state/calendar.js'

const TEMPLATES = {
  comeback: {
    section: 'Careers',
    importance: 3,
    headline: (s) => `${s.name}'s comeback: from bottom of the league to the podium`,
    body: (s, data) => [
      `${s.name} entered ${data.leagueName || 'the league'} as a long shot.`,
      `Four weeks ago, ${s.name} sat in the bottom half of standings, ${data.startEquity ? `down ${formatPct(data.startEquity, 50000)} from start` : 'losing on most positions'}. Today, ${s.name} is in the podium.`,
      `Insiders point to ${data.signature || 'a single contrarian call'} as the turning point. "I just stopped trading like everyone else," ${s.name} is reported to have said in the league chat.`,
      `Whether the streak holds is another question. But for now: ${s.name} is the story.`,
    ],
  },
  hot_streak: {
    section: 'Careers',
    importance: 2,
    headline: (s, data) => `${s.name} on the longest streak of the season — ${data.streak || 5} consecutive wins`,
    body: (s, data) => [
      `${s.name}'s desk has not lost a closed trade in over a week.`,
      `${data.streak || 5} consecutive winners is rare. The market does not usually allow it. ${s.name}'s desk attributes the run to "patient sizing and not chasing the obvious moves."`,
      `Compliance has flagged nothing unusual. Colleagues are split on whether to fade ${s.name} or join the bandwagon.`,
      `${s.name} declined to comment on whether the streak feels sustainable.`,
    ],
  },
  blowup: {
    section: 'Careers',
    importance: 4,
    headline: (s, data) => `Tough day for ${s.name}: ${formatUSD(data.loss || 0)} drawdown rattles the desk`,
    body: (s, data) => [
      `${s.name}'s book is ${formatPct(data.equity, data.peakEquity)} off recent highs after Friday's session.`,
      `The day began routinely — until ${data.commodity || 'a key commodity'} reversed sharply against ${s.name}'s positioning. By the close, ${formatUSD(data.loss || 0)} had been wiped from the book.`,
      `MD ${s.mdName || 'on the desk'} is reported to have called ${s.name} into the office at the end of the day. The conversation was brief.`,
      `${s.name} is expected to be at the desk on Monday. The market does not wait.`,
    ],
  },
  contrarian_win: {
    section: 'Markets',
    importance: 3,
    headline: (s, data) => `${s.name} called the ${data.commodity || 'move'} the desk missed`,
    body: (s, data) => [
      `When the cohort was net long ${data.commodity || 'the commodity'} into ${data.catalyst || 'the catalyst'}, ${s.name} was short.`,
      `The move came as ${s.name} expected. ${formatUSD(data.pnl || 0)} closed on the trade. The desk is now revisiting its consensus.`,
      `${s.name}'s thesis cited ${data.thesis || 'cross-asset signals the desk had underweighted'}. The grade on the trade was high — but more importantly, the conviction was earned.`,
      `Contrarian trades that work pay twice: once in P&L, once in standing.`,
    ],
  },
  rookie_standout: {
    section: 'Careers',
    importance: 2,
    headline: (s, data) => `${s.name}, the rookie who isn't trading like one`,
    body: (s, data) => [
      `${s.name} has been on the desk for ${data.daysPlayed || 30} days. The book reads like a senior trader's.`,
      `Recent closed trades show patient sizing, disciplined exits, and — unusually for a rookie — a willingness to sit in cash when nothing looks right. ${data.signature || 'A small short on copper'} earlier this week was ${s.name}'s best trade so far.`,
      `${s.mdName ? `MD ${s.mdName}` : 'The MD'} is said to be paying attention. The rookies who get noticed early are the ones who get the books at promotion time.`,
      `Ask ${s.name} about it and the response is invariably modest. The numbers are not.`,
    ],
  },
  retiring_legend: {
    section: 'Careers',
    importance: 5,
    headline: (s, data) => `${s.name} retires: ${data.years || 12} years on the desk, one of the cycle's defining careers`,
    body: (s, data) => [
      `${s.name}'s desk went dark on Friday. After ${data.years || 12} years across ${data.cities || 3} cities, ${s.name} has retired.`,
      `The signature trades will be remembered: ${data.bigTrade || 'the long-copper conviction call in the second cycle'}, ${data.crisis || 'the trade through the 2008 collapse'}, ${data.decision || 'the refusal to take the easy headhunter offer'}.`,
      `Colleagues describe ${s.name} as someone who "made the right decision more often than the obvious one." That is the highest compliment the desk can give.`,
      `${s.name}'s next chapter is unannounced. Society members will be watching.`,
    ],
  },
}

function formatUSD(n) {
  const abs = Math.abs(n)
  if (abs >= 1_000_000) return `$${(abs / 1_000_000).toFixed(1)}m`
  if (abs >= 1_000) return `$${(abs / 1_000).toFixed(0)}k`
  return `$${abs.toFixed(0)}`
}

function formatPct(a, b) {
  if (!b) return '—%'
  const pct = ((a - b) / b) * 100
  const sign = pct >= 0 ? '+' : ''
  return `${sign}${pct.toFixed(1)}%`
}

// Decide whether the latest state change merits a Society Page profile.
// Returns null or { template, data }. Called from the Game effect chain.
export function detectSocietyMoment(state, prevState) {
  if (!state || !prevState) return null
  const alreadyFired = new Set(state.societyPageLog || [])

  // Retiring legend — fires on retirement
  if (state.retired && !prevState.retired && !alreadyFired.has('retiring_legend')) {
    const years = Math.floor((state.daysPlayed || 0) / 250)
    const cities = new Set((state.careerTimeline || []).filter(e => e.cityId).map(e => e.cityId))
    cities.add(state.cityId)
    const bigTrade = (state.closedTrades || []).reduce((best, t) => (t.pnl > (best?.pnl || 0) ? t : best), null)
    return {
      template: 'retiring_legend',
      data: { years: Math.max(1, years), cities: cities.size, bigTrade: bigTrade ? `the ${bigTrade.commodityId} trade that printed ${formatUSD(bigTrade.pnl)}` : null },
    }
  }

  // Blowup — 30%+ single-day drawdown vs peak
  const peak = state.peakEquity || state.initialCash || 50000
  const today = (state.dailyPnLHistory || []).slice(-1)[0]?.equity || 0
  if (today && peak && (peak - today) / peak >= 0.30 && !alreadyFired.has(`blowup_${state.dayIndex}`)) {
    const lastDay = (state.dailyPnLHistory || []).slice(-1)[0]
    const prevDay = (state.dailyPnLHistory || []).slice(-2, -1)[0]
    const loss = (prevDay?.equity || 0) - (lastDay?.equity || 0)
    return {
      template: 'blowup',
      data: { loss, equity: today, peakEquity: peak, commodity: state.lastBigLossCommodity || 'a key commodity' },
    }
  }

  // Hot streak — 5+ consecutive winners
  const streak = state.personalBests?.currentWinStreak || 0
  if (streak >= 5 && !alreadyFired.has(`hot_streak_${streak}`)) {
    return { template: 'hot_streak', data: { streak } }
  }

  // Contrarian win — most recent closed trade was a profitable, multi-day
  // thesis-driven position. The original gate (`recentTrade.contrarian`)
  // referenced a field never populated anywhere in the engine, so the
  // template never fired (architect found this — see META_DEEP_DESIGN §1.18).
  // Replaced with a heuristic that fires on the same vibe: profitable trades
  // held ≥3 days with a written thesis — i.e. a conviction trade that paid.
  const recentTrade = (state.closedTrades || []).slice(-1)[0]
  const prevRecent = (prevState.closedTrades || []).slice(-1)[0]
  const isContrarianWin =
    recentTrade &&
    recentTrade.id !== prevRecent?.id &&
    recentTrade.pnl >= 2000 &&
    (recentTrade.exitDay - (recentTrade.openedDay || 0) >= 3) &&
    !!(recentTrade.thesis && recentTrade.thesis.length >= 20)
  if (isContrarianWin && !alreadyFired.has(`contrarian_${recentTrade.id}`)) {
    return {
      template: 'contrarian_win',
      data: {
        commodity: recentTrade.commodityId,
        pnl: recentTrade.pnl,
        catalyst: recentTrade.catalystType || 'this week\'s catalyst',
        thesis: recentTrade.thesis ? recentTrade.thesis.slice(0, 80) : null,
      },
    }
  }

  // Rookie standout — first promotion if under 30 days played
  if (state.rank !== prevState.rank && (state.daysPlayed || 0) < 30 && !alreadyFired.has('rookie_standout')) {
    return {
      template: 'rookie_standout',
      data: { daysPlayed: state.daysPlayed, signature: recentTrade ? `a ${recentTrade.commodityId} trade that printed ${formatUSD(recentTrade.pnl)}` : 'a disciplined first month' },
    }
  }

  return null
}

// Build the article object that CommodTimes consumes.
export function buildSocietyArticle(moment, state) {
  const tmpl = TEMPLATES[moment.template]
  if (!tmpl) return null
  const day = state.dayIndex
  const cal = calendarFor(day)
  const s = {
    name: state.name || 'A trader',
    mdName: state.mdName || null,
  }
  const headline = tmpl.headline(s, moment.data)
  const body = tmpl.body(s, moment.data).join('\n\n')
  return {
    // Template plus day is already unique — one society piece per moment per
    // day — and the random suffix only made the id differ between replays.
    id: `society-${moment.template}-${day}`,
    day,
    dateLabel: cal.label,
    headline,
    section: tmpl.section,
    body,
    excerpt: body.split('\n')[0].slice(0, 240),
    importance: tmpl.importance,
    tags: ['society', moment.template, state.name?.toLowerCase().replace(/\s+/g, '-') || 'trader'],
    relatedCommodity: moment.data?.commodity || null,
    isSocietyPage: true,
  }
}

// Convenience — accept a state diff and return either null or a ready article
// plus the new societyPageLog entry to mark it fired.
export function maybeProduceSocietyArticle(state, prevState) {
  const moment = detectSocietyMoment(state, prevState)
  if (!moment) return null
  const article = buildSocietyArticle(moment, state)
  if (!article) return null
  // The log entry uses a key that prevents repeat firing of the same template
  // within reasonable windows.
  let logKey
  switch (moment.template) {
    case 'blowup':         logKey = `blowup_${state.dayIndex}`; break
    case 'hot_streak':     logKey = `hot_streak_${moment.data.streak}`; break
    case 'contrarian_win': logKey = `contrarian_${(state.closedTrades || []).slice(-1)[0]?.id}`; break
    case 'rookie_standout':logKey = 'rookie_standout'; break
    case 'retiring_legend':logKey = 'retiring_legend'; break
    case 'comeback':       logKey = 'comeback'; break
    default:               logKey = moment.template
  }
  return { article, logKey }
}
