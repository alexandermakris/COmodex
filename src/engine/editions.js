// editions.js — the newspaper's edition system.
//
// The CommodTimes publishes one edition per game day. Everything an edition
// knows is derived from state that already exists (the article log, the
// equity curve, the event log, the book), with one exception: the day's
// INDEX reading, which is a snapshot of the variables at print time and so
// is persisted in state.editionsLog as the day advances.
//
//   leadId       the single source of truth for an edition's front page —
//                the front page and the archive row both resolve from it
//   kind         'sunday' on dayOfWeek 0, else 'daily'
//   baro         THE COMMODTIMES INDEX, 0–100 (risk-off → risk-on)
//   pnl          the book's realised/marked move that day, from equityHistory
//
// Articles gain deck / caption / pull quote / impact here rather than in the
// generators, so the 400 articles already sitting in old saves get the new
// broadsheet furniture too.

import { calendarFor } from '../state/calendar.js'
import { COMMODITIES } from './commodities.js'
import { tagForCommodity, imageForTag } from '../data/newsImages.js'
import { MONTHS } from '../data/contracts.js'

export const SECTION_COL = {
  Markets: '#C9A063', Macro: '#8FA3B8', Energy: '#E0A458', Metals: '#C87F4A',
  Shipping: '#7FA8A0', Agri: '#8FAE7C', Careers: '#A88FB8', Opinion: '#D9B87C',
}
export const SECTION_PAGE = {
  All: 'A1', Markets: 'A2', Macro: 'A4', Energy: 'B1', Metals: 'B3',
  Shipping: 'C1', Agri: 'C2', Careers: 'D1', Opinion: 'D4',
}

// ── THE COMMODTIMES INDEX ──────────────────────────────────────────────────
// 0 = risk-off, 100 = risk-on. Built from the variables the market actually
// trades on, so the paper's mood matches the tape.
export function commodTimesIndex(v = {}) {
  const n = (x, lo, hi) => Math.max(0, Math.min(1, ((x ?? (lo + hi) / 2) - lo) / (hi - lo)))
  const risk = n(v.risk, -100, 100)          // global risk sentiment
  const geo = 1 - n(v.geo, 0, 15)            // geopolitical premium inverts
  const rate = 1 - n(v.realRate, -2, 4)      // high real rates = risk-off
  const usd = 1 - n(v.usd, 90, 115)          // strong dollar = risk-off
  const pmi = n(v.pmi, 45, 55)               // growth
  return Math.round((risk * 0.32 + geo * 0.24 + rate * 0.16 + usd * 0.12 + pmi * 0.16) * 100)
}

export function indexWord(baro) {
  return baro >= 66 ? 'risk-on' : baro >= 56 ? 'constructive'
    : baro >= 45 ? 'neutral' : baro >= 33 ? 'cautious' : 'risk-off'
}

function indexNote(baro, v = {}) {
  if (baro >= 66) return 'Length rebuilding. Conviction, cautiously.'
  if (baro >= 56) return 'Buyers are showing up early. The tape has permission.'
  if (baro >= 45) return 'Positioning flat. The tape is waiting for the next print.'
  if (baro >= 33) return (v.geo ?? 0) > 5
    ? 'Risk premium is doing the pricing. Hedges are cheap until they are not.'
    : 'Books are lighter than the headlines suggest.'
  return 'Havens bid; carry unwinds. Nobody wants to be the last one long.'
}

// ── article furniture: deck, pull quote, caption, impact ───────────────────
const sentences = (s = '') => String(s).split(/(?<=[.!?])\s+/).filter(Boolean)

/** The standfirst: the article's own "so what" line, not a reprint of the lead. */
function deckFor(a) {
  if (a.deck) return a.deck
  const paras = String(a.body || '').split('\n').map(p => p.trim()).filter(Boolean)
  const second = paras[1] ? sentences(paras[1])[0] : null
  if (second && second.length > 24 && second.length < 190) return second
  const rest = sentences(paras[0] || '').slice(1)
  const pick = rest.find(s => s.length > 24 && s.length < 190)
  return pick || (a.excerpt || '').slice(0, 150)
}

/** The pull quote: real quoted speech from the body wherever the desk said something. */
function quoteFor(a) {
  const body = String(a.body || '')
  const quoted = body.match(/[“"]([^”"]{28,190})[”"]/)
  if (quoted) return quoted[1].replace(/[,.]$/, '')
  const best = sentences(body)
    .filter(s => !s.includes('reacted to') && s.length > 40 && s.length < 165)
    .sort((x, y) => y.length - x.length)[0]
  return best ? best.trim() : null
}

/** A photo caption — only when the article actually has art. Never the deck. */
function captionFor(a, art) {
  if (!art) return null
  if (a.caption) return a.caption
  const cm = COMMODITIES[a.relatedCommodity]
  const where = {
    Shipping: 'At the berth, before the tide turned.',
    Energy: 'Loadings continued through the announcement; the paper market did not wait for the manifest.',
    Metals: 'Warehouse stacks, thinner than the exchange data suggested.',
    Agri: 'The harvest arrived on schedule. The price did not.',
    Macro: 'Screens on the macro desk during the first hour.',
    Careers: 'Photographed on the floor, before the close.',
    Opinion: 'A loading queue at dawn — the curve said one thing, the berths another.',
  }[a.section]
  if (where) return where
  return cm ? `${cm.name} on the day the desk repriced it.` : 'Filed from the floor.'
}

/**
 * Enrich a stored article with everything the broadsheet needs. Works on
 * articles written before this system existed, which is why it derives
 * rather than requiring the generators to have written the fields.
 */
export function enrichArticle(a, state) {
  if (!a) return null
  const openIds = new Set((state.positions || []).map(p => p.commodityId))
  const recentIds = new Set((state.closedTrades || []).slice(-15).map(t => t.commodityId))
  const cid = a.relatedCommodity
  const forBook = !!cid && (openIds.has(cid) || recentIds.has(cid))

  // The real move in that market on the article's day.
  let impact = null
  if (forBook && cid) {
    const h = (state.history?.priceHistory?.[cid] || [])
    const at = h.filter(p => (p.day ?? 0) <= (a.day ?? 0))
    const last = at[at.length - 1]?.price ?? state.prices?.[cid]
    const prev = at[at.length - 2]?.price
    if (last != null && prev) {
      const pct = ((last - prev) / prev) * 100
      impact = `${COMMODITIES[cid]?.symbol || cid} ${pct >= 0 ? '+' : '−'}${Math.abs(pct).toFixed(2)}%`
    } else {
      impact = COMMODITIES[cid]?.symbol || cid
    }
  }

  const art = cid ? imageForTag(tagForCommodity(cid), a.day || 0) : null
  return {
    ...a,
    deck: deckFor(a),
    quote: quoteFor(a),
    art,
    caption: captionFor(a, art),
    forBook,
    impact,
    secCol: SECTION_COL[a.section] || '#C9A063',
    developing: (a.importance || 0) >= 3,
  }
}

// ── editions ───────────────────────────────────────────────────────────────
const DOW = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY']
const BASE_ISSUE = 410

/** The record the day-step persists — only the index needs remembering. */
export function editionRecordFor(state, day) {
  return { day, baro: commodTimesIndex(state.variables) }
}

const fmtMoney = (n) => `${n >= 0 ? '+' : '−'}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`

/**
 * Every edition the paper has printed, newest first. Built from the days that
 * actually carry articles, so the archive can never list a paper that was
 * never published.
 */
export function editionsFor(state, baseYear = 2026) {
  const log = state.commodTimesLog || []
  if (!log.length) return []
  const byDay = new Map()
  log.forEach(a => {
    if (!byDay.has(a.day)) byDay.set(a.day, [])
    byDay.get(a.day).push(a)
  })
  const baroByDay = new Map((state.editionsLog || []).map(e => [e.day, e.baro]))
  const equity = new Map((state.equityHistory || []).map(h => [h.day, h.equity]))

  const days = [...byDay.keys()].sort((x, y) => y - x).slice(0, 60)
  return days.map(day => {
    const arts = byDay.get(day)
    const cal = calendarFor(day)
    const kind = cal.dayOfWeek === 0 ? 'sunday' : 'daily'
    // The lead: the day's most important story, latest wins ties.
    const lead = [...arts].sort((a, b) =>
      (b.importance || 0) - (a.importance || 0) || (b.id > a.id ? 1 : -1))[0]
    const baro = baroByDay.get(day) ?? commodTimesIndex(state.variables)
    const eqToday = equity.get(day)
    const eqPrev = equity.get(day - 1)
    const move = eqToday != null && eqPrev != null ? eqToday - eqPrev : null
    const wireArt = [...arts].sort((a, b) => (b.id > a.id ? 1 : -1))[0]
    return {
      day,
      no: BASE_ISSUE + day,
      dow: DOW[cal.dayOfWeek],
      date: `${MONTHS[cal.month]} ${cal.day}, ${baseYear + cal.year}`,
      dayNum: String(cal.day),
      mon: MONTHS[cal.month],
      kind,
      leadId: lead?.id ?? null,
      baro,
      baroWord: indexWord(baro),
      baroNote: indexNote(baro, state.variables),
      wire: wireArt ? (wireArt.excerpt || wireArt.headline) : 'The wire is quiet tonight.',
      wireTime: kind === 'sunday' ? '18:00' : '21:42',
      pnl: move == null
        ? (kind === 'sunday' ? 'week unmarked' : 'no marks today')
        : `${fmtMoney(move)} / ${kind === 'sunday' ? 'week' : 'mark'}`,
      pnlUp: (move ?? 0) >= 0,
      articleIds: arts.map(a => a.id),
    }
  })
}

/** The desk-slip sentence: what the reader is actually carrying tonight. */
export function deskSlipLine(state) {
  const pos = state.positions || []
  if (!pos.length) {
    return { pre: 'You are', emph: 'flat', post: '· nothing in this edition moves your book. Read it as a market, not a mirror.' }
  }
  const first = pos[0]
  const cm = COMMODITIES[first.commodityId]
  const dir = first.direction === 'short' ? 'short' : 'long'
  const more = pos.length > 1 ? ` and ${pos.length - 1} other position${pos.length > 2 ? 's' : ''}` : ''
  return {
    pre: 'You are',
    emph: `${dir} ${(cm?.name || first.commodityId).toLowerCase()}`,
    post: `${more} · the stories below touch that book directly.`,
  }
}

/** THE WIRE — the last few things that actually happened, newest first. */
export function wireBriefs(state, limit = 5) {
  return [...(state.eventLog || [])].reverse().slice(0, limit).map(e => {
    const cal = calendarFor(e.day)
    return { d: `${MONTHS[cal.month]} ${cal.day}`, txt: e.label }
  })
}
