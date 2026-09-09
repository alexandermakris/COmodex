// people.js — the persistent people around the desk (M5). Six of them, no
// more: the mentor who countersigns a graduate's commitments, the desk head
// (the firm's own MD — already in the firm data), the Operations
// coordinator whose crew answers intel requests and shepherds cargoes, the
// broker who talks his book, the analyst behind the passive coverage, and
// the buyer across the table in tenders.
//
// Names are seeded per career — deterministic, stable, and stored nowhere:
// only relationships persist (state.people.rel), moved by what actually
// happens (a tender won, an ops call answered personally, Ops left to make
// your call for you). No fake friendship meters — the numbers move only on
// real events.

import { mulberry32 } from './prng.js'
import { firmById } from '../data/firms.js'

const FIRST = ['Dana', 'Tomas', 'Priya', 'Yusuf', 'Ingrid', 'Marco', 'Amara', 'Henrik',
  'Leila', 'Viktor', 'Chioma', 'Pieter', 'Rosa', 'Emre', 'Astrid', 'Kofi']
const LAST = ['Okafor', 'Lindqvist', 'Sharma', 'van Rijn', 'Costa', 'Demir', 'Haugen',
  'Mensah', 'Petrov', 'Alves', 'Keller', 'Osei', 'Novak', 'Tanaka', 'Berg', 'Diallo']

const ROLES = [
  { id: 'mentor', title: 'Senior Trader — your mentor' },
  { id: 'ops', title: 'Operations Coordinator' },
  { id: 'broker', title: 'Broker — crude desk' },
  { id: 'analyst', title: 'Desk Analyst' },
  { id: 'buyer', title: 'Head of Procurement, Rotterdam refiner' },
]

function nameFor(seed, roleId) {
  let h = seed >>> 0
  for (let i = 0; i < roleId.length; i++) h = (h * 31 + roleId.charCodeAt(i)) >>> 0
  const r = mulberry32(h)
  const f = FIRST[Math.floor(r() * FIRST.length)]
  const l = LAST[Math.floor(r() * LAST.length)]
  return `${f} ${l}`
}

/** The cast around this career: [{id, name, title, rel}] */
export function peopleFor(state) {
  const rel = state.people?.rel || {}
  const cast = ROLES.map(role => ({
    id: role.id, title: role.title,
    name: nameFor(state.seed ?? 1, role.id),
    rel: rel[role.id] || 0,
  }))
  const firm = firmById?.(state.firmId)
  cast.push({ id: 'deskHead', title: 'Head of Desk',
    name: firm?.md || 'The desk head', rel: rel.deskHead || 0 })
  // M6 — contacts earned by being there: walk the Cushing tank farm and a
  // terminal operator takes your calls from then on.
  if (state.world?.intel?.siteExperience?.cushing) {
    cast.push({ id: 'terminalOp', title: 'Terminal Operator — Cushing',
      name: nameFor(state.seed ?? 1, 'terminalOp'), rel: rel.terminalOp || 0 })
  }
  return cast
}

export function personFor(state, id) {
  return peopleFor(state).find(p => p.id === id) || null
}

export function applyRelDeltas(people, deltas) {
  if (!deltas || !Object.keys(deltas).length) return people
  const rel = { ...(people?.rel || {}) }
  for (const [id, d] of Object.entries(deltas)) rel[id] = (rel[id] || 0) + d
  return { ...(people || {}), rel }
}
