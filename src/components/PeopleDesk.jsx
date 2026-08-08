// PeopleDesk.jsx — the desk-relationships screen, per design/references/
// 13_People_Desk_Relationships.png. People are the game's real cast: the
// city MD (with their actual style line and your live mdRel score), your
// leaderboard rivals, the firm cohort, and any junior analysts you have
// hired. The radial map colors edges by the live relationship reads, and
// interactions are drawn from the rumour mill, desk reactions and the
// cohort ladder. Portraits are monogram rings — the game has no photo
// assets, so none are fabricated.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { RefIcon, ref, RefLabel, RefCard, RefLinkRow, RefFooter } from './shared/RefKit.jsx'
import { CITIES } from '../data/cities.js'
import { rankById } from '../engine/ranks.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const RED = '#E0564C'

function Monogram({ left, top, size = 46, name, tone = ref.gold }) {
  const initials = (name || '?').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()
  return (
    <span className="absolute rounded-full flex items-center justify-center"
      style={{ left, top, width: size, height: size, border: `1.5px solid ${tone}`, background: 'rgba(7,16,23,0.8)' }}>
      <span style={{ fontFamily: ref.serif, fontWeight: 600, fontSize: size * 0.36, color: tone, lineHeight: 1 }}>{initials}</span>
    </span>
  )
}

function Dots({ left, top, score, tone }) {
  return (
    <span className="absolute flex" style={{ left, top, gap: 4 }}>
      {[0, 1, 2, 3, 4].map(i => (
        <span key={i} className="rounded-full" style={{ width: 7, height: 7, background: i < score ? tone : 'rgba(255,255,255,0.15)' }} />
      ))}
    </span>
  )
}

export default function PeopleDesk({ onOpenPath, onNav }) {
  const { state } = useStore()
  const city = CITIES[state.cityId]
  const rank = rankById(state.rank)
  const you = (state.name || 'T').split(/\s+/).map(w => w[0]).join('').slice(0, 2).toUpperCase()

  const mdRel = state.flags?.mdRel?.[state.cityId] ?? 0
  const mdScore = Math.max(1, Math.min(5, Math.round((mdRel + 20) / 10) + 1))
  const rival = (state.rivals || [])[0]
  const cohort = (state.careerCohort?.members || []).filter(m => !m.isPlayer)
  const analysts = state.juniorAnalysts || []

  const people = useMemo(() => {
    const out = []
    if (city?.md) out.push({
      name: city.md.name, role: 'Managing Director', desk: city.md.firm,
      line: city.md.style, score: mdScore, label: mdScore >= 4 ? 'Trust: High' : mdScore >= 3 ? 'Trust: Medium' : 'Trust: Building',
      tone: mdScore >= 3 ? GREEN : ref.gold, kind: 'md',
    })
    if (rival) out.push({
      name: rival.name, role: 'Rival', desk: 'Leaderboard',
      line: 'Ambitious and competitive. Protects their turf.', score: 2, label: 'Tension: High', tone: RED, kind: 'rival',
    })
    for (const m of cohort.slice(0, 2)) out.push({
      name: m.name, role: 'Cohort trader', desk: 'Your intake class',
      line: 'Same intake, same ladder. Friendly — until review week.', score: 3, label: 'Trust: Medium', tone: ref.gold, kind: 'cohort',
    })
    for (const a of analysts.slice(0, 1)) out.push({
      name: a.name, role: 'Junior Analyst', desk: 'Your hire',
      line: 'Eager to learn. Looks up to you.', score: 4, label: 'Trust: High', tone: GREEN, kind: 'junior',
    })
    return out.slice(0, 6)
  }, [city, mdScore, rival, cohort, analysts])

  // Interactions from live systems.
  const interactions = useMemo(() => {
    const out = []
    for (const r of (state.activeRumours || []).slice(-2)) {
      out.push({ icon: 'chat', title: 'Word on the desk', sub: r.text || `${r.commodity} chatter doing the rounds.`, tag: 'Intel', tone: ref.gold })
    }
    if (state.deskReaction) {
      const up = state.deskReaction.type === 'celebrate'
      out.push({ icon: up ? 'trend' : 'shield', title: up ? 'Desk took notice' : 'Desk watched that one', sub: state.deskReaction.text, tag: up ? 'Trust +' : 'Tension +', tone: up ? GREEN : RED })
    }
    const me = (state.careerCohort?.members || []).find(m => m.isPlayer)
    if (me && cohort.length) {
      const ahead = cohort.filter(o => o.equity > me.equity).length
      out.push({ icon: 'people', title: 'Cohort standing', sub: `You sit #${ahead + 1} of ${cohort.length + 1} in the intake this week.`, tag: ahead === 0 ? 'Trust +' : 'Watch', tone: ahead === 0 ? GREEN : ref.gold })
    }
    if ((state.mdBreachCount || 0) > 0) {
      out.push({ icon: 'shield', title: 'Risk check with the MD', sub: `${state.mdBreachCount} limit breach${state.mdBreachCount === 1 ? '' : 'es'} on record this cycle.`, tag: 'Tension +', tone: RED })
    } else {
      out.push({ icon: 'shield', title: 'Clean risk record', sub: 'No MD limit breaches this cycle.', tag: 'Trust +', tone: GREEN })
    }
    if (analysts.length) out.push({ icon: 'people', title: `${analysts[0].name} requested support`, sub: 'Helped with positioning and market colour.', tag: 'Trust +', tone: GREEN })
    return out.slice(0, 6)
  }, [state.activeRumours, state.deskReaction, state.careerCohort, state.mdBreachCount, analysts, cohort])

  // Radial map geometry.
  const mapPeople = people.slice(0, 6)
  const CX = 250, CY = 270, R = 168

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 980, background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <RefLabel top={92} left={58}>Career mode</RefLabel>
        <h1 className="absolute" style={{ top: 112, left: 57, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 42, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          People & Desk Relationships
        </h1>
        <div className="absolute" style={{ top: 168, left: 58, fontSize: 15, color: '#9B9BA0', lineHeight: 1 }}>
          Your network is your edge. Build trust, manage rivalries, and unlock opportunities.
        </div>
        <RefLinkRow right={53} top={118} size={15} onClick={() => { onOpenPath && onOpenPath() }}>Objectives & promotion path</RefLinkRow>

        {/* Key people */}
        <RefLabel top={214} left={58}>Key people on your desk</RefLabel>
        {people.map((p, i) => (
          <React.Fragment key={p.name}>
            <RefCard left={57} top={240 + i * 112} width={452} height={100} />
            <Monogram left={77} top={262 + i * 112} name={p.name} tone={p.tone} />
            <span className="absolute" style={{ left: 140, top: 262 + i * 112, fontFamily: ref.serif, fontSize: 17.5, fontWeight: 500, color: '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
            <span className="absolute" style={{ left: 140, top: 284 + i * 112, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>{p.role}</span>
            <span className="absolute" style={{ left: 140, top: 302 + i * 112, fontSize: 11.5, color: '#5F6165', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 190, overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.desk}</span>
            <span className="absolute text-right" style={{ right: 1448 - 57 - 452 + 20, top: 262 + i * 112, fontSize: 12.5, color: p.tone, lineHeight: 1 }}>{p.label}</span>
            <Dots left={361} top={284 + i * 112} score={p.score} tone={p.tone} />
            <span className="absolute" style={{ left: 140, top: 320 + i * 112, fontSize: 12, color: '#85858A', fontStyle: 'italic', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 340, overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.line}</span>
          </React.Fragment>
        ))}
        {!people.length && <div className="absolute" style={{ left: 77, top: 260, fontSize: 13, color: '#5F6165' }}>Your desk fills in as the career develops.</div>}
        <RefLinkRow left={77} top={people.length ? 240 + people.length * 112 + 8 : 300} size={14} onClick={() => onNav && onNav('guide')}>View all contacts</RefLinkRow>

        {/* Relationship map */}
        <RefLabel top={214} left={545}>Desk relationship map</RefLabel>
        <RefCard left={545} top={240} width={510} height={600} />
        <svg className="absolute" style={{ left: 545, top: 240 }} width="510" height="600" viewBox="0 0 510 600">
          {[70, 125, 180].map(r => <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke="rgba(255,255,255,0.045)" strokeWidth="1" />)}
          {mapPeople.map((p, i) => {
            const a = -Math.PI / 2 + (i / mapPeople.length) * Math.PI * 2
            const x = CX + R * Math.cos(a), y = CY + R * Math.sin(a)
            const col = p.kind === 'rival' ? RED : p.score >= 4 ? GREEN : ref.gold
            const t = 0.62
            return (
              <line key={p.name} x1={CX + (x - CX) * 0.22} y1={CY + (y - CY) * 0.22} x2={CX + (x - CX) * t} y2={CY + (y - CY) * t}
                stroke={col} strokeWidth="1.6" markerEnd="none" strokeOpacity="0.8" />
            )
          })}
          <circle cx={CX} cy={CY} r="36" fill="rgba(238,183,101,0.07)" stroke={ref.gold} strokeWidth="1.6" />
          <text x={CX} y={CY + 8} fill={ref.gold} fontSize="24" fontWeight="600" textAnchor="middle" fontFamily="Playfair Display, serif">{you}</text>
          <text x={CX} y={CY + 62} fill="#B9B8B6" fontSize="12.5" textAnchor="middle">You</text>
        </svg>
        {mapPeople.map((p, i) => {
          const a = -Math.PI / 2 + (i / mapPeople.length) * Math.PI * 2
          const x = 545 + CX + R * Math.cos(a), y = 240 + CY + R * Math.sin(a)
          const col = p.kind === 'rival' ? RED : p.score >= 4 ? GREEN : ref.gold
          return (
            <React.Fragment key={p.name}>
              <Monogram left={x - 23} top={y - 23} name={p.name} tone={col} />
              <span className="absolute text-center" style={{ left: x - 70, top: y + 27, width: 140, fontSize: 12, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.name}</span>
              <span className="absolute text-center" style={{ left: x - 70, top: y + 43, width: 140, fontSize: 10.5, color: '#5F6165', lineHeight: 1 }}>{p.role}</span>
            </React.Fragment>
          )
        })}
        {/* Legend */}
        <RefCard left={565} top={772} width={470} height={48} style={{ borderRadius: 9 }} />
        {[{ c: GREEN, l: 'Strong trust' }, { c: ref.gold, l: 'Neutral / cautious' }, { c: RED, l: 'Tension / conflict' }].map((g, i) => (
          <span key={g.l} className="absolute flex items-center" style={{ left: 585 + i * 150, top: 790, gap: 8 }}>
            <span style={{ width: 18, height: 2, background: g.c, display: 'inline-block' }} />
            <span style={{ fontSize: 12, color: '#9B9BA0', lineHeight: 1 }}>{g.l}</span>
          </span>
        ))}

        {/* Recent interactions */}
        <RefLabel top={214} left={1091}>Recent interactions</RefLabel>
        <RefCard left={1091} top={240} width={300} height={interactions.length * 92 + 70} />
        {interactions.map((x, i) => (
          <React.Fragment key={x.title + i}>
            <span className="absolute rounded-full flex items-center justify-center"
              style={{ left: 1111, top: 264 + i * 92, width: 36, height: 36, border: `1.5px solid ${x.tone}`, color: x.tone }}>
              <RefIcon name={x.icon} size={15} stroke={1.5} />
            </span>
            <span className="absolute" style={{ left: 1161, top: 266 + i * 92, fontSize: 13.5, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis' }}>{x.title}</span>
            <span className="absolute" style={{ left: 1161, top: 285 + i * 92, fontSize: 12, color: '#9B9BA0', lineHeight: '16px', maxWidth: 205, maxHeight: 32, overflow: 'hidden' }}>{x.sub}</span>
            <span className="absolute" style={{ left: 1161, top: 325 + i * 92, fontSize: 11.5, color: x.tone, lineHeight: 1 }}>{x.tag}</span>
            {i < interactions.length - 1 && <span className="absolute" style={{ left: 1111, right: 77, top: 264 + i * 92 + 76, height: 1, background: 'rgba(255,255,255,0.06)' }} />}
          </React.Fragment>
        ))}
        <RefLinkRow left={1111} top={264 + interactions.length * 92 + 10} size={14} onClick={() => onNav && onNav('times')}>View all interactions</RefLinkRow>

        <RefFooter top={920} />
      </motion.div>
    </div>
  )
}
