// deskNews.js — the MARKET NEWS carousel, from what actually happened.
//
// Items come from the simulation, newest first: today's fired events, the
// journal's recent narrative lines, the next scheduled catalyst, and the
// era's standing story as the ambient default. Each carries a tag so the
// tile can pick a matching photo from the news image pool.

import { getEra } from '../data/eras.js'
import { tagForCommodity } from '../data/newsImages.js'
import { COMMODITIES } from './commodities.js'

const cap = (s) => (s || '').charAt(0).toUpperCase() + (s || '').slice(1)

/** Up to four {headline, sub, tag, day} items for the tile. */
export function deskNews(state) {
  const items = []

  // Today's (or the latest) applied events. Entries are {day, source, label}
  // where label is the prose line and source a machine id — never show ids.
  const log = state.eventLog || []
  for (const ev of [...log].slice(-3).reverse()) {
    const text = ev.label || ev.headline || ev.title || ev.text || ''
    if (!text || /^[A-Z0-9_]+$/.test(String(text).trim())) continue
    items.push({
      headline: cap(String(text).split('—')[0].trim()),
      sub: String(text).includes('—') ? cap(String(text).split('—').slice(1).join('—').trim()) : 'Desks are repositioning.',
      tag: tagForCommodity(ev.commodityId || ev.affects?.[0]),
      day: ev.day ?? state.dayIndex,
    })
  }

  // Recent journal narrative (situations, big closes).
  for (const j of [...(state.journal || [])].slice(-4).reverse()) {
    if (j.kind === 'situation' && j.text) {
      items.push({
        headline: cap(j.text.split('.')[0]).slice(0, 64),
        sub: cap(j.text.split('.').slice(1).join('.').trim()).slice(0, 96) || 'Desk note.',
        tag: 'geneva',
        day: j.day,
      })
    }
  }

  // The next scheduled catalyst.
  const next = (state.calendar?.upcoming || [])[0]
  if (next?.title) {
    items.push({
      headline: next.title,
      sub: next.daysAway <= 0 ? 'Prints today. The desk is positioned early.'
        : next.daysAway === 1 ? 'Prints tomorrow. Positioning has begun.'
        : `${next.daysAway} days out. Early positioning under way.`,
      tag: tagForCommodity(next.affects?.[0]),
      day: state.dayIndex,
    })
  }

  // The era's standing story — the ambient default so day one isn't empty.
  const era = getEra(state.era)
  if (era?.headline) {
    items.push({
      headline: era.headline.split('—')[0].trim(),
      sub: era.headline.includes('—') ? era.headline.split('—').slice(1).join('—').trim() : era.vibe || '',
      tag: tagForCommodity(era.starring?.[0]),
      day: state.dayIndex,
    })
  }

  // The tape itself: today's biggest movers, so the wire never runs dry.
  const moverIds = Object.keys(COMMODITIES)
    .filter(id => state.prices?.[id] != null)
    .map(id => {
      const h = (state.history?.priceHistory?.[id] || []).map(p => p.price)
      const prev = h[h.length - 2] ?? state.prices[id]
      const d = prev ? ((state.prices[id] - prev) / prev) * 100 : 0
      return { id, d }
    })
    .sort((a, b) => Math.abs(b.d) - Math.abs(a.d))
  for (const m of moverIds.slice(0, 4)) {
    const cm = COMMODITIES[m.id]
    if (!cm || Math.abs(m.d) < 0.2) continue
    items.push({
      headline: `${cm.name} ${m.d >= 0 ? 'rallies' : 'slides'} ${Math.abs(m.d).toFixed(1)}%`,
      sub: `${cm.group === 'energy' ? 'Energy bid' : cm.group === 'metals' ? 'Metals tape'
        : 'The complex'} moves on the session. Desks are repositioning.`,
      tag: tagForCommodity(m.id),
      day: state.dayIndex,
    })
  }

  // Dedupe by headline, cap at six.
  const seen = new Set()
  return items.filter(i => {
    const k = i.headline.toLowerCase()
    if (seen.has(k) || !i.headline) return false
    seen.add(k)
    return true
  }).slice(0, 6)
}
