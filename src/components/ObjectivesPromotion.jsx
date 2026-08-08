// ObjectivesPromotion.jsx — the Career route landing, per design/
// references/12_Objectives_Promotion_Path.png. Everything is the real
// progression system: rank objectives from state.rankObjectives, the
// cohort promotion gates from engine/cohortPromotion (position, tenure,
// consecutive quarters, objectives accelerant), stat gates vs the next
// rank as the reputation breakdown, and the actual RANKS ladder as the
// promotion journey.

import React, { useMemo } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { RefIcon, ref, RefLabel, RefRing, RefCard, RefLinkRow, RefButton, RefFooter } from './shared/RefKit.jsx'
import { rankById, RANKS } from '../engine/ranks.js'
import { COHORT_PROMOTION, checkCohortPromotion } from '../engine/cohortPromotion.js'
import { deskLabelForFirm, firmById } from '../data/firms.js'
import { motion as mo } from '../styles/tokens.js'

const GREEN = '#52BD82'
const OBJECTIVE_ICONS = { thesis_count: 'doc', win_rate: 'trend', no_breach: 'shield', hold_days: 'pie', spread_count: 'trend', hire_analyst: 'people', city_arc: 'globe' }
const STAT_LABELS = { ret: 'Returns', risk: 'Risk control', decision: 'Decision quality', knowledge: 'Market knowledge' }
const JOURNEY_ICONS = ['doc', 'people', 'wallet', 'target', 'people']

export default function ObjectivesPromotion({ onOpenProfile, onOpenPeople, onNav }) {
  const { state } = useStore()
  const rank = rankById(state.rank)
  const firm = firmById(state.firmId)
  const statSum = Object.values(state.stats || {}).reduce((a, b) => a + (b || 0), 0)
  const level = Math.max(1, Math.floor(statSum / 10))
  const nextRank = RANKS.find(r => r.tier === (rank?.tier ?? 0) + 1) || null
  const nextGate = nextRank ? Object.values(nextRank.min || {}).reduce((a, b) => a + (b || 0), 0) : statSum
  const xp = statSum * 10
  const xpMax = Math.max(xp, nextGate * 10) || 10

  const daysInRank = (state.dayIndex || 0) - (state.lastPromotionDay || 0)
  const tenureLabel = (d) => {
    const y = Math.floor(d / 252), m = Math.floor((d % 252) / 21)
    return y > 0 ? `${y}y ${m}m` : `${m}m`
  }

  const objectives = (state.rankObjectives?.objectives || []).map(o => ({
    icon: OBJECTIVE_ICONS[o.type] || 'doc',
    title: o.text,
    sub: o.done ? 'Complete' : 'In progress — updates daily',
    cur: o.type === 'no_breach' ? (o.current === 0 ? 1 : 0) : Math.min(o.current || 0, o.target || 1),
    max: o.type === 'no_breach' ? 1 : (o.target || 1),
    done: o.done,
  }))

  // Promotion gates from the real engine config + live check.
  const gate = useMemo(() => { try { return checkCohortPromotion(state) } catch { return { eligible: false } } }, [state.dayIndex])
  const cfg = COHORT_PROMOTION[state.rank] || null
  const reqs = useMemo(() => {
    if (!cfg) return [{ icon: 'target', title: 'Terminal rank', sub: 'You sit at the top of the ladder.', status: 'Met', c: GREEN }]
    const pos = gate.position
    const objsDone = objectives.filter(o => o.done).length
    return [
      {
        icon: 'people', title: 'Cohort position',
        sub: `Finish top ${cfg.topN} of ${cfg.ofN} in the cohort`,
        value: pos ? `#${pos} of ${cfg.ofN}` : '—',
        status: pos && pos <= cfg.topN ? 'Met' : 'In progress',
        c: pos && pos <= cfg.topN ? GREEN : ref.gold,
      },
      {
        icon: 'doc', title: 'Minimum tenure',
        sub: `${tenureLabel(cfg.minTenureDays)} minimum in current role`,
        value: `${tenureLabel(daysInRank)} / ${tenureLabel(cfg.minTenureDays)}`,
        status: daysInRank >= cfg.minTenureDays ? 'Met' : 'In progress',
        c: daysInRank >= cfg.minTenureDays ? GREEN : ref.gold,
      },
      {
        icon: 'trend', title: 'Consecutive quarters',
        sub: `${cfg.consecutiveQuarters} quarters inside the band`,
        value: `${gate.quartersInBand ?? 0} / ${cfg.consecutiveQuarters}`,
        status: (gate.quartersInBand ?? 0) >= cfg.consecutiveQuarters ? 'Met' : 'In progress',
        c: (gate.quartersInBand ?? 0) >= cfg.consecutiveQuarters ? GREEN : ref.gold,
      },
      {
        icon: 'shield', title: 'Rank objectives',
        sub: 'Clearing all objectives guarantees review',
        value: `${objsDone} / ${objectives.length || 3}`,
        status: state.rankObjectives?.promotionUnlocked ? 'Met' : gate.eligible ? 'Review ready' : 'Pending',
        c: state.rankObjectives?.promotionUnlocked || gate.eligible ? GREEN : '#9B9BA0',
      },
    ]
  }, [cfg, gate, objectives, daysInRank, state.rankObjectives])

  // Reputation breakdown = stats vs next-rank gates.
  const statRows = Object.entries(state.stats || {}).filter(([k]) => STAT_LABELS[k]).map(([k, v]) => ({
    label: STAT_LABELS[k], v: Math.round(v || 0), max: Math.max(Math.round(v || 0), nextRank?.min?.[k] ?? 0) || 1,
  }))
  const reputation = state.reputation ?? 0

  const fmtXP = (n) => n.toLocaleString('en-US')

  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: 1448, minHeight: 1000, background: ref.bg }}>
      <motion.div {...mo.fadeUp} className="absolute inset-0">
        <RefLabel top={92} left={58}>Career mode</RefLabel>
        <h1 className="absolute" style={{ top: 112, left: 57, fontFamily: ref.serif, color: '#FCFBFA', fontSize: 42, fontWeight: 600, lineHeight: 1, whiteSpace: 'nowrap' }}>
          Objectives & Promotion Path
        </h1>
        <div className="absolute" style={{ top: 168, left: 58, fontSize: 15, color: '#9B9BA0', lineHeight: 1 }}>
          Complete objectives. Meet the requirements. Earn your next promotion.
        </div>
        <RefLinkRow right={53} top={118} size={15} onClick={() => { onOpenPeople && onOpenPeople() }}>People & desk relationships</RefLinkRow>

        {/* Role band */}
        <RefCard left={57} top={200} width={1334} height={110} />
        <RefRing left={87} top={228} size={54} icon="wallet" iconSize={22} />
        <RefLabel top={228} left={163} size={12}>Current role</RefLabel>
        <div className="absolute" style={{ left: 163, top: 248, fontFamily: ref.serif, fontSize: 24, fontWeight: 500, color: '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>{rank?.label || 'Trader'}</div>
        <div className="absolute" style={{ left: 163, top: 282, fontSize: 13, color: '#9B9BA0', lineHeight: 1, whiteSpace: 'nowrap' }}>
          {deskLabelForFirm(state.firmId)} <span style={{ color: ref.gold }}>•</span> Level {level}
        </div>
        <span className="absolute" style={{ left: 480, top: 224, width: 1, height: 62, background: 'rgba(255,255,255,0.08)' }} />
        <RefLabel top={228} left={520} size={12}>Tenure</RefLabel>
        <div className="absolute" style={{ left: 520, top: 248, fontFamily: ref.serif, fontSize: 24, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>{tenureLabel(daysInRank)}</div>
        <div className="absolute" style={{ left: 520, top: 282, fontSize: 13, color: '#9B9BA0', lineHeight: 1 }}>In current role</div>
        <span className="absolute" style={{ left: 750, top: 224, width: 1, height: 62, background: 'rgba(255,255,255,0.08)' }} />
        <RefLabel top={228} left={790} size={12}>Total XP</RefLabel>
        <div className="absolute" style={{ left: 790, top: 248, fontFamily: ref.serif, fontSize: 24, fontWeight: 500, color: '#FCFBFA', lineHeight: 1 }}>
          {fmtXP(xp)} <span style={{ color: '#9B9BA0', fontSize: 17 }}>/ {fmtXP(xpMax)}</span>
        </div>
        <div className="absolute" style={{ left: 790, top: 284, width: 180, height: 3, borderRadius: 2, background: '#454140' }}>
          <div style={{ width: `${Math.round(Math.min(1, xp / xpMax) * 100)}%`, height: 3, borderRadius: 2, background: ref.gold }} />
        </div>
        <span className="absolute" style={{ left: 1020, top: 224, width: 1, height: 62, background: 'rgba(255,255,255,0.08)' }} />
        <RefLabel top={228} left={1060} size={12}>Next role target</RefLabel>
        <div className="absolute" style={{ left: 1060, top: 248, fontFamily: ref.serif, fontSize: 24, fontWeight: 500, color: '#FCFBFA', lineHeight: 1, whiteSpace: 'nowrap' }}>{nextRank?.label || 'Top of ladder'}</div>
        <div className="absolute" style={{ left: 1060, top: 282, fontSize: 13, color: '#9B9BA0', lineHeight: 1 }}>{nextRank ? `Tier ${nextRank.tier}` : 'Terminal rank'}</div>

        {/* Objectives */}
        <RefCard left={57} top={334} width={438} height={objectives.length ? objectives.length * 62 + 106 : 200} />
        <RefLabel top={356} left={77} color="#D3D2D2">Objectives</RefLabel>
        <span className="absolute text-right" style={{ right: 1448 - 57 - 438 + 20, top: 356, fontSize: 12.5, color: '#9B9BA0' }}>{objectives.length} active</span>
        {objectives.map((o, i) => (
          <React.Fragment key={o.title}>
            <RefRing left={77} top={386 + i * 62} size={34} icon={o.icon} iconSize={14} />
            <span className="absolute" style={{ left: 125, top: 388 + i * 62, fontSize: 14, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 250, overflow: 'hidden', textOverflow: 'ellipsis' }}>{o.title}</span>
            <span className="absolute" style={{ left: 125, top: 407 + i * 62, fontSize: 12, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>{o.sub}</span>
            <span className="absolute text-right" style={{ right: 1448 - 57 - 438 + 20, top: 388 + i * 62, fontSize: 13, color: o.done ? GREEN : '#C4C4C0', fontVariantNumeric: 'tabular-nums' }}>{o.cur}/{o.max}</span>
            <div className="absolute" style={{ left: 125, top: 424 + i * 62, width: 290, height: 2.5, borderRadius: 2, background: 'rgba(255,255,255,0.10)' }}>
              <div style={{ width: `${Math.round((o.cur / (o.max || 1)) * 100)}%`, height: 2.5, borderRadius: 2, background: o.done ? GREEN : ref.gold }} />
            </div>
          </React.Fragment>
        ))}
        {!objectives.length && <div className="absolute" style={{ left: 77, top: 396, fontSize: 13, color: '#5F6165', lineHeight: '19px', maxWidth: 380 }}>Objectives are set when the desk assigns your next review cycle — play a day to receive them.</div>}
        <RefLinkRow left={77} top={objectives.length ? 386 + objectives.length * 62 + 14 : 480} size={14} onClick={() => { onOpenProfile && onOpenProfile() }}>View all objectives</RefLinkRow>

        {/* Promotion requirements */}
        <RefCard left={519} top={334} width={438} height={382} />
        <RefLabel top={356} left={539} color="#D3D2D2">Promotion path requirements</RefLabel>
        <span className="absolute text-right" style={{ right: 1448 - 519 - 438 + 20, top: 356, fontSize: 12.5, color: '#9B9BA0' }}>
          {reqs.filter(r => r.status === 'Met').length} of {reqs.length}
        </span>
        {reqs.map((r, i) => (
          <React.Fragment key={r.title}>
            <RefRing left={539} top={388 + i * 72} size={36} icon={r.icon} iconSize={15} />
            <span className="absolute" style={{ left: 590, top: 390 + i * 72, fontSize: 14.5, fontWeight: 500, color: '#EFEFEB', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.title}</span>
            <span className="absolute" style={{ left: 590, top: 410 + i * 72, fontSize: 12.5, color: '#85858A', lineHeight: 1, whiteSpace: 'nowrap', maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.sub}</span>
            {r.value && <span className="absolute text-right" style={{ right: 1448 - 519 - 438 + 20, top: 390 + i * 72, fontSize: 13, color: '#C4C4C0', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}>{r.value}</span>}
            <span className="absolute text-right" style={{ right: 1448 - 519 - 438 + 20, top: 410 + i * 72, fontSize: 12.5, color: r.c, lineHeight: 1 }}>{r.status}</span>
            {i < reqs.length - 1 && <span className="absolute" style={{ left: 539, right: 1448 - 519 - 438 + 20, top: 388 + i * 72 + 54, height: 1, background: 'rgba(255,255,255,0.06)' }} />}
          </React.Fragment>
        ))}
        <RefLinkRow left={539} top={676} size={14} onClick={() => onNav && onNav('weekly')}>View annual review criteria</RefLinkRow>

        {/* Reputation breakdown */}
        <RefCard left={981} top={334} width={410} height={382} />
        <RefLabel top={356} left={1001} color="#D3D2D2">Reputation breakdown</RefLabel>
        <svg className="absolute" style={{ left: 1001, top: 396 }} width="150" height="150" viewBox="0 0 150 150">
          <circle cx="75" cy="75" r="62" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="9" />
          <circle cx="75" cy="75" r="62" fill="none" stroke={ref.gold} strokeWidth="9" strokeLinecap="round"
            strokeDasharray={`${Math.max(0, Math.min(1, (reputation + 20) / 40)) * 390} 390`} transform="rotate(-90 75 75)" />
          <text x="75" y="76" fill="#FCFBFA" fontSize="34" fontWeight="600" textAnchor="middle" fontFamily="Playfair Display, serif">{reputation}</text>
          <text x="75" y="98" fill="#9B9BA0" fontSize="12" textAnchor="middle">/ 20</text>
        </svg>
        <div className="absolute text-center" style={{ left: 1001, top: 552, width: 150, fontSize: 12.5, color: '#9B9BA0', lineHeight: 1 }}>
          {(firm?.specialtyLabel || 'Desk').split(' ')[0]} reputation
        </div>
        {statRows.map((s, i) => (
          <React.Fragment key={s.label}>
            <span className="absolute" style={{ left: 1180, top: 398 + i * 44, fontSize: 13, color: '#D3D2D2', lineHeight: 1, whiteSpace: 'nowrap' }}>{s.label}</span>
            <span className="absolute text-right" style={{ right: 1448 - 981 - 410 + 20, top: 398 + i * 44, fontSize: 12.5, color: '#9B9BA0', fontVariantNumeric: 'tabular-nums' }}>{s.v} / {s.max}</span>
            <div className="absolute" style={{ left: 1180, top: 416 + i * 44, width: 190, height: 2.5, borderRadius: 2, background: 'rgba(255,255,255,0.10)' }}>
              <div style={{ width: `${Math.round(Math.min(1, s.v / (s.max || 1)) * 100)}%`, height: 2.5, borderRadius: 2, background: ref.gold }} />
            </div>
          </React.Fragment>
        ))}
        <div className="absolute" style={{ left: 1001, top: 596, fontSize: 13, color: '#9B9BA0', lineHeight: '20px', maxWidth: 360 }}>
          Build your reputation by delivering results, trading with stated reasoning, and supporting the desk.
        </div>

        {/* Promotion journey ladder */}
        <RefCard left={57} top={740} width={1334} height={168} />
        <RefLabel top={762} left={77} color="#D3D2D2">Your promotion journey</RefLabel>
        {(() => {
          const shown = RANKS.filter(r => [0, 2, 4, 5, 7].includes(r.tier))
          return shown.map((r, i) => {
            const here = rank?.tier === r.tier || (rank?.tier != null && !shown.some(s => s.tier === rank.tier) && (r.tier <= rank.tier && (shown[i + 1]?.tier ?? 99) > rank.tier))
            const past = (rank?.tier ?? 0) > r.tier
            const x = 97 + i * 262
            return (
              <React.Fragment key={r.id}>
                {i < shown.length - 1 && (
                  <span className="absolute" style={{ left: x + 64, top: 806, width: 198, height: 0, borderTop: past ? `2px solid ${ref.gold}` : '2px dotted rgba(255,255,255,0.18)' }} />
                )}
                <span className="absolute rounded-full flex items-center justify-center"
                  style={{ left: x, top: 782, width: 48, height: 48, border: `1.5px solid ${here ? ref.gold : past ? 'rgba(238,183,101,0.6)' : 'rgba(255,255,255,0.18)'}`, color: here || past ? ref.gold : '#5F6165', background: here ? 'rgba(238,183,101,0.07)' : 'transparent' }}>
                  <RefIcon name={JOURNEY_ICONS[i]} size={19} stroke={1.5} />
                </span>
                <span className="absolute" style={{ left: x + 62, top: 782, fontFamily: ref.serif, fontSize: 17, fontWeight: 500, color: here ? '#FCFBFA' : past ? '#D3D2D2' : '#85858A', lineHeight: 1, whiteSpace: 'nowrap' }}>{r.label}</span>
                <span className="absolute" style={{ left: x + 62, top: 804, fontSize: 11.5, color: here ? ref.gold : '#5F6165', lineHeight: 1 }}>Tier {r.tier}{here ? ' · you are here' : ''}</span>
                <span className="absolute" style={{ left: x, top: 844, fontSize: 11.5, color: '#85858A', lineHeight: '16px', maxWidth: 220, maxHeight: 32, overflow: 'hidden' }}>{r.deskExpectations?.split('.')[0]}.</span>
              </React.Fragment>
            )
          })
        })()}

        <RefFooter top={940} />
      </motion.div>
    </div>
  )
}
