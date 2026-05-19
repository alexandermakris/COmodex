// mdReactions.js
// Career bible Feature 3 — the Live MD layer (toast form).
//
// pickReaction(state, closedTrade) returns { text, tone } for an MD line
// to surface immediately after a trade close. Toast-only for now; the
// bible's persistent strip + click-to-expand are deferred to a follow-up.
//
// Selection logic: PnL bucket × MD signature register × current MD
// relationship score. Each MD has 4-6 lines per bucket so the same line
// doesn't recur two days in a row.

import { CITIES } from '../data/cities.js'

// ─── Per-MD reaction banks ─────────────────────────────────────────────────
// Buckets: bigWin (>= +$10k), win (> $0), breakEven (≈0), loss (< 0), bigLoss (<= -$10k)
// Keyed by city.md.name (the MD's signature label).

const MD_LINES = {
  // London — R. Hartwell — old-school City, understatement
  'R. Hartwell': {
    bigWin: [
      'Good trade. Don\'t get used to it.',
      'Well done. Keep your head.',
      'Acceptable. Now the hard part — not giving it back.',
      'Clean entry, clean exit. That\'s the shape.',
    ],
    win: [
      'That\'s the size we like.',
      'Reasonable. Carry on.',
      'Tidy. Walk it forward.',
    ],
    breakEven: [
      'A push. Not every day prints.',
      'Books flat. Tomorrow.',
    ],
    loss: [
      'Costs of doing business. Don\'t sit on it.',
      'Take the lesson. Don\'t take it personally.',
      'Move on. The next trade is what matters.',
    ],
    bigLoss: [
      'My office. End of day.',
      'I\'d like a written reason for that one.',
      'Sleep on it. We\'ll talk in the morning.',
    ],
  },
  // Geneva — M. Voss — clinical, precise
  'M. Voss': {
    bigWin: [
      'Filed under "studied." Well structured.',
      'Conviction paid. Note the setup.',
      'A clean P&L. Memo it for the Friday review.',
    ],
    win: [
      'Acceptable risk-adjusted return.',
      'Per process. Continue.',
    ],
    breakEven: [
      'Neutral outcome. Nothing to discuss.',
      'A wash. Logged.',
    ],
    loss: [
      'Within tolerance. Note the variance.',
      'Process matters more than outcome. Today.',
    ],
    bigLoss: [
      'Friday. My office. Bring the thesis paper.',
      'This goes in the review file. Be ready to discuss.',
    ],
  },
  // Singapore — L. Tan — relentless, phone-glued
  'L. Tan': {
    bigWin: [
      'Big print. Onto the next one.',
      'Good. Now show me you can do it twice.',
      'Nice. Where\'s the follow-up trade?',
    ],
    win: [
      'Solid. Stack \'em.',
      'Keep it coming.',
    ],
    breakEven: [
      'Flat. The desk doesn\'t pay for flat.',
      'A push. We need more.',
    ],
    loss: [
      'Reset. Next position by lunch.',
      'Take it, move on, no sulking.',
    ],
    bigLoss: [
      'Sit down. We\'re re-sizing tomorrow.',
      'You\'re too big. I want a plan by morning.',
    ],
  },
  // Dubai — K. Al-Mansouri
  'K. Al-Mansouri': {
    bigWin: [
      'OPEC spoke. You listened. The desk noticed.',
      'Clean conviction trade. Well done.',
    ],
    win: [
      'Solid. Stay sharp.',
      'Within style. Continue.',
    ],
    breakEven: [
      'A flat day. Not unusual.',
    ],
    loss: [
      'The market doesn\'t owe you. Carry on.',
      'It happens. Don\'t chase.',
    ],
    bigLoss: [
      'We\'ll discuss your sizing tomorrow.',
      'My office, before close.',
    ],
  },
  // Houston — D. Calloway
  'D. Calloway': {
    bigWin: [
      'Hell of a print. Don\'t blow it back.',
      'That\'s how it\'s done. Buy yourself a steak.',
    ],
    win: [
      'Tidy. Stack it.',
      'Good work.',
    ],
    breakEven: [
      'Push. Tomorrow.',
    ],
    loss: [
      'Costs of doing business out here.',
      'Houston has bad days. Move on.',
    ],
    bigLoss: [
      'My office in five. We\'re talking position size.',
      'That\'s a Houston special. Not in a good way.',
    ],
  },
  // Chicago — J. Reilly
  'J. Reilly': {
    bigWin: [
      'You called it right. Take the credit, don\'t take a victory lap.',
      'Solid trade. Pit\'s seen worse.',
    ],
    win: [
      'Right call. Keep it.',
    ],
    breakEven: [
      'Flat. Acceptable.',
    ],
    loss: [
      'Wrong fifty-one percent of the time. Today was today.',
      'Take it. Don\'t replay it twenty times.',
    ],
    bigLoss: [
      'We\'ll talk about that one tomorrow.',
      'Write it up before you leave.',
    ],
  },
  // New York — S. Goldfarb
  'S. Goldfarb': {
    bigWin: [
      'Liquidity treated you well today. Don\'t assume it always will.',
      'Nice exit. The print matters.',
    ],
    win: [
      'Decent. Stack it.',
    ],
    breakEven: [
      'A push. Not bad — not good.',
    ],
    loss: [
      'You took it on the chin. That\'s the game.',
      'Don\'t chase to make it back.',
    ],
    bigLoss: [
      'We\'ll size that down tomorrow.',
      'My office. End of day. Bring the thesis.',
    ],
  },
  // Shanghai — C. Wang
  'C. Wang': {
    bigWin: [
      'You read the state\'s cue right. Quietly impressive.',
      'Filed. Continue.',
    ],
    win: [
      'Per the framework. Continue.',
    ],
    breakEven: [
      'Neutral. The desk will live.',
    ],
    loss: [
      'A loss against the framework. Note it.',
    ],
    bigLoss: [
      'The framework was clear. We will discuss the deviation.',
    ],
  },
  // São Paulo — P. Mendes
  'P. Mendes': {
    bigWin: [
      'Bem feito. The FX overlay paid.',
      'Good trade. Watch the BRL on the way out.',
    ],
    win: [
      'Within range. Continue.',
    ],
    breakEven: [
      'A push. Tomorrow.',
    ],
    loss: [
      'It happens. Don\'t double down.',
    ],
    bigLoss: [
      'We will look at the FX hedge tomorrow morning.',
    ],
  },
  // Lagos — O. Adebayo
  'O. Adebayo': {
    bigWin: [
      'Bonny Light delivered. Well held.',
      'Good print. The desk benefits.',
    ],
    win: [
      'Tidy.',
    ],
    breakEven: [
      'A flat day. The power held — we got the trade in. Good.',
    ],
    loss: [
      'Take the lesson. The market here is rough.',
    ],
    bigLoss: [
      'Tomorrow morning, we discuss the sizing.',
    ],
  },
}

// Default lines — used when MD isn't in the bank or city lookup fails.
const DEFAULT_LINES = {
  bigWin:    ['Good trade. Don\'t get used to it.', 'Clean work. Note the setup.'],
  win:       ['Acceptable. Continue.', 'Tidy.'],
  breakEven: ['A push.', 'Flat. Tomorrow.'],
  loss:      ['Costs of doing business.', 'Move on.'],
  bigLoss:   ['My office. End of day.', 'We need to discuss this.'],
}

// Pick a bucket from PnL.
function bucketForPnL(pnl) {
  if (pnl >= 10000) return 'bigWin'
  if (pnl > 200) return 'win'
  if (pnl > -200) return 'breakEven'
  if (pnl > -10000) return 'loss'
  return 'bigLoss'
}

// Picks an MD line. Returns { text, mdName, bucket } or null.
// `seed` lets us avoid same-line two-days-in-a-row by mixing in tradeId/day.
export function pickReaction(state, closedTrade) {
  if (!state || !closedTrade) return null
  const city = CITIES[state.cityId]
  const mdName = city?.md?.name
  const bank = (mdName && MD_LINES[mdName]) || DEFAULT_LINES
  const bucket = bucketForPnL(closedTrade.pnl || 0)
  const pool = bank[bucket] || DEFAULT_LINES[bucket] || []
  if (pool.length === 0) return null
  // Seed: combine trade id hash + day so the pick is deterministic per-trade
  // but varies across trades in the same day.
  const idHash = String(closedTrade.id || closedTrade.exitDay || 0)
    .split('')
    .reduce((s, c) => s + c.charCodeAt(0), 0)
  const idx = (idHash + (state.dayIndex || 0)) % pool.length
  return {
    text: pool[idx],
    mdName: mdName || 'The MD',
    bucket,
  }
}
