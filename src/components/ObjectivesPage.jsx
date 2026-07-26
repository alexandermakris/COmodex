// Objectives Page — tells the player exactly what they need to get promoted.
// Every value is optional-chained. Wrapped in error boundary.

import React from 'react'
import { useStore } from '../state/store.jsx'
import { rankById, tenureStatus } from '../engine/ranks.js'
import { checkCohortPromotion, COHORT_PROMOTION, nextRankAfter, objectivesAccelerantThreshold } from '../engine/cohortPromotion.js'
import { FIRMS } from '../data/firms.js'
import { CITIES } from '../data/cities.js'
import { rankedCohort as rankedCareerCohort } from '../engine/careerCohort.js'
import { fmtUSD } from '../utils/format.js'
import { cls } from '../styles/tokens.js'

class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  render() {
    if (this.state.err) return (
      <div className="card p-6 m-4 text-data text-text-secondary">
        <div className="text-h font-semibold text-text-primary">Objectives unavailable</div>
        <div className="mt-2 mono text-micro text-loss">{String(this.state.err?.message || this.state.err)}</div>
      </div>
    )
    return this.props.children
  }
}

export default function ObjectivesPage() {
  return <ErrorBoundary><ObjectivesBody /></ErrorBoundary>
}

function ObjectivesBody() {
  const { state } = useStore()
  const stats = state?.stats || {}
  const rank = safe(() => rankById(state?.rank), { id: 'intern', label: 'Summer Intern', tier: 0 })
  const next = safe(() => nextRankAfter(state?.rank), null)
  const tenure = safe(() => tenureStatus(state), { daysInRank: 0, status: 'early', label: '—' })
  const city = CITIES[state?.cityId] || { name: '—' }
  const firm = FIRMS[state?.firmId] || null
  const firmName = firm?.name || '—'
  const daysInRank = tenure.daysInRank || 0

  const isEarlyCareer = rank.id === 'intern' || rank.id === 'graduate'
  const cohortRows = isEarlyCareer ? safe(() => {
    const ranked = rankedCareerCohort(state?.careerCohort)
    const topScore = ranked[0]?.score || 0.0001
    return ranked.map(r => ({
      id: r.memberId, isYou: !!r.isPlayer, name: r.name,
      score: Math.max(2, Math.min(100, (r.score / topScore) * 100)),
      raw: r.score,
    }))
  }, []) : []
  const yourCohortRank = cohortRows.findIndex(r => r.isYou) + 1

  // The real gate: engine/cohortPromotion.js — either cohort position,
  // tenure, consecutive quarters in band, and a seat opening; OR the
  // objectives accelerant (every rank objective cleared + half the tenure
  // floor logged), which bypasses all four of those. Stats don't determine
  // promotion. See checkCohortPromotion for the source of truth — both
  // paths below read its `eligible`/`reason` fields rather than
  // re-deriving eligibility here.
  const cohortCheck = safe(() => checkCohortPromotion(state), { eligible: false })
  const cohortCfg = next ? COHORT_PROMOTION[rank.id] : null
  // True when the player qualified via completed objectives + accelerated
  // tenure — in that case cohort position/quarters/slot never blocked them,
  // so the checklist below must not present those as still-pending.
  const viaObjectives = cohortCheck.eligible && cohortCheck.reason === 'objectives'
  const accelerantThreshold = cohortCfg ? objectivesAccelerantThreshold(rank.id) : null
  // KPI row + header chip read the same gate as the checklist below
  // (COHORT_PROMOTION / checkCohortPromotion) — never the flavor tenure
  // window in ranks.js, which exists to caption NPC rivals and pace
  // retention. The one exception: the retention window max (`rank.tenure.max`)
  // is what trips tenureStatus's at_risk, so that's the honest "Max window".
  const minTenureGate = cohortCfg?.minTenureDays ?? null
  const retentionWindow = rank.tenure?.max ?? Infinity
  const headerChip = !cohortCfg
    ? { status: 'mid', label: 'Top of the ladder' }
    : cohortCheck.eligible
      ? { status: 'eligible', label: 'Eligible for promotion' }
      : tenure.status === 'at_risk'
        ? { status: 'at_risk', label: 'At risk — tenure exceeded' }
        : daysInRank < cohortCfg.minTenureDays
          ? { status: 'early', label: `${cohortCfg.minTenureDays - daysInRank}d until min tenure` }
          : { status: 'mid', label: 'Min tenure met' }
  const requirements = (next && cohortCfg && !viaObjectives) ? [
    {
      label: `Cohort position (top ${cohortCfg.topN} needed)`, current: cohortCheck.position ?? '—', required: `Top ${cohortCfg.topN}`,
      met: (cohortCheck.position ?? Infinity) <= cohortCfg.topN, unit: ''
    },
    {
      label: 'Minimum tenure', current: daysInRank, required: cohortCfg.minTenureDays,
      met: daysInRank >= cohortCfg.minTenureDays, unit: 'days'
    },
    {
      label: 'Quarters in band', current: state?.cohortQuartersInBand ?? 0, required: cohortCfg.consecutiveQuarters,
      met: (state?.cohortQuartersInBand ?? 0) >= cohortCfg.consecutiveQuarters, unit: ''
    },
    ...(cohortCfg.slotOpenPerYear != null ? [{
      label: 'Seat open', current: state?.cohortSlotOpen ? 'Open' : 'Waiting', required: 'Open',
      met: !!state?.cohortSlotOpen, unit: ''
    }] : []),
  ] : []

  return (
    <div className="p-3 max-w-[1100px] mx-auto pb-24 space-y-3">

      {/* Role header */}
      <div className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className={cls.ceremonialLabel}>Current role</div>
            <div className="font-serif font-semibold text-gold mt-1 leading-tight text-[32px] md:text-cinema">{rank.label}</div>
            <div className="text-data text-text-secondary mt-1">{firmName} · {city.name}</div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <TenureChip status={headerChip.status} label={headerChip.label} />
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-2 text-data">
          <Kpi label="Days in role" value={daysInRank} />
          <Kpi label="Min tenure" value={minTenureGate == null ? '—' : `${minTenureGate}d`} />
          <Kpi label="Max window" value={retentionWindow === Infinity ? 'Open' : `${retentionWindow}d`} />
          <Kpi label="Salary" value={fmtUSD(state?.salary ?? 0, { decimals: 0 })} />
        </div>
      </div>

      {/* Desk expectations — flavor text, not a promotion gate. The real
          checklist is the "Promotion checklist" card below, sourced from
          checkCohortPromotion. */}
      {rank.deskExpectations && (
        <div className="card p-4 border-l-4 border-gold">
          <div className="text-text-secondary text-micro uppercase tracking-wider">Desk Expectations</div>
          <div className="text-body text-text-primary mt-2 leading-relaxed">{rank.deskExpectations}</div>
          {rank.retentionObjective && (
            <div className="text-data text-text-secondary mt-2 italic">{rank.retentionObjective}</div>
          )}
        </div>
      )}

      {/* Promotion checklist */}
      {next ? (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="text-text-secondary text-micro uppercase tracking-wider">
              Promotion to {next.label}
            </div>
            {!viaObjectives && (
              <div className="text-micro text-text-secondary">
                {requirements.filter(r => r.met).length}/{requirements.length} met
              </div>
            )}
          </div>
          {viaObjectives ? (
            <div className="px-3 py-2.5 rounded-lg border border-profit/30 bg-profit/5">
              <div className="flex items-center gap-2 mb-1.5">
                <span className="text-profit text-sm">✓</span>
                <span className="text-data text-profit font-medium">Qualified through objectives</span>
              </div>
              <div className="text-micro text-text-secondary leading-relaxed">
                Every objective for {rank.label} is complete, and you've logged{' '}
                {cohortCheck.daysInRank ?? daysInRank}{accelerantThreshold != null ? ` of ${accelerantThreshold}` : ''} days
                toward the accelerated tenure requirement. Cohort position, consecutive
                quarters, and seat availability do not apply — the next review promotes you.
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {requirements.map((req, i) => (
                <div key={i} className={`flex items-center justify-between px-3 py-2 rounded-lg border ${req.met ? 'border-profit/30 bg-profit/5' : 'border-border bg-bg-secondary'}`}>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm ${req.met ? 'text-profit' : 'text-loss'}`}>
                      {req.met ? '✓' : '✗'}
                    </span>
                    <span className="text-data">{req.label}</span>
                  </div>
                  <div className="flex items-center gap-3 text-data mono">
                    <span className={req.met ? 'text-profit' : 'text-text-primary'}>
                      {typeof req.current === 'number' ? Number(req.current).toFixed(0) : req.current}
                      {req.unit && req.unit !== '' ? ` ${req.unit}` : ''}
                    </span>
                    {typeof req.required === 'number' && (
                      <span className="text-text-secondary">/ {Number(req.required).toFixed(0)}{req.unit ? ` ${req.unit}` : ''}</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="card p-4">
          <div className="text-text-secondary text-micro uppercase tracking-wider">Status</div>
          <div className="font-serif text-h font-semibold text-gold mt-2">Partner. Top of the ladder.</div>
          <div className="text-data text-text-secondary mt-1">Nothing left to prove. Plenty left to lose.</div>
        </div>
      )}

      {/* Retention risk — moot once a guaranteed promotion is queued via
          objectives, so don't threaten the seat in that state even if the
          old tenure window (a separate, flavor-only clock) has lapsed. */}
      {viaObjectives ? (
        <div className="card p-4 border-l-4 border-profit">
          <div className="text-profit text-micro uppercase tracking-wider">Retention</div>
          <div className="text-data text-text-primary mt-1">
            Not a factor — your next review is a guaranteed promotion.
          </div>
        </div>
      ) : tenure.status === 'at_risk' ? (
        <div className="card p-4 border-l-4 border-loss">
          <div className="text-loss text-micro uppercase tracking-wider">Retention risk</div>
          <div className="text-body text-text-primary mt-2">
            Past the expected tenure window for {rank.label}. The firm has started weighing
            other names for the seat. Quietly, for now.
          </div>
        </div>
      ) : (
        <div className="card p-4 border-l-4 border-profit">
          <div className="text-profit text-micro uppercase tracking-wider">Retention</div>
          <div className="text-data text-text-primary mt-1">On track. Inside the window.</div>
        </div>
      )}

      {/* Cohort standing — only for early career */}
      {isEarlyCareer && cohortRows.length > 0 && (
        <div className="card p-4">
          <div className="flex items-center justify-between mb-2">
            <div className="text-text-secondary text-micro uppercase tracking-wider">
              {rank.id === 'intern' ? 'Intern Cohort Ranking' : 'Graduate Programme Ranking'}
            </div>
            <div className="text-micro text-gold mono">#{yourCohortRank} of {cohortRows.length}</div>
          </div>
          <div className="space-y-1">
            {cohortRows.slice(0, 5).map((r, i) => (
              <div key={r.id}
                className={`flex items-center gap-2 px-2 py-1.5 rounded ${r.isYou ? 'bg-bg-primary border border-gold/30' : ''}`}>
                <div className="w-4 text-micro mono text-text-secondary">{i + 1}</div>
                <div className={`flex-1 text-data ${r.isYou ? 'text-gold font-medium' : ''}`}>{r.name}</div>
                <div className="w-20">
                  <div className="stat-bar h-1.5">
                    <div className={`h-full rounded-full ${r.isYou ? 'bg-gold' : 'bg-text-secondary/40'}`}
                      style={{ width: `${Math.max(2, r.score)}%` }} />
                  </div>
                </div>
                <div className="mono text-micro text-text-secondary w-8 text-right">{Math.round(r.score)}</div>
              </div>
            ))}
          </div>
          <div className="mt-2 text-micro text-text-secondary">
            {viaObjectives
              ? "You've qualified through objectives — cohort position no longer decides your next promotion."
              : 'Top three in the cohort get the accelerated offer. Everyone else gets a handshake.'}
          </div>
        </div>
      )}

      {/* Path forward */}
      {next && (
        <div className="card p-4">
          <div className="text-text-secondary text-micro uppercase tracking-wider">Path to {next.label}</div>
          <div className="text-body text-text-primary mt-2 leading-relaxed">
            {next.deskExpectations || `Clear the checklist above and hold your position. That is the route to ${next.label}.`}
          </div>
          <div className="mt-3 grid grid-cols-2 md:grid-cols-3 gap-2 text-micro">
            <InfoChip label="Salary" value={`${fmtUSD(next.salary ?? 0, { decimals: 0 })} base`} />
            <InfoChip label="Book size" value={fmtUSD(next.bookSize ?? 0, { decimals: 0 })} />
            <InfoChip label="Max positions" value={`${next.maxPositions ?? 1} concurrent`} />
            <InfoChip label="Max size" value={`${next.maxSizePct ?? 10}% equity`} />
            <InfoChip label="Leverage" value={`${next.maxLeverage ?? 1}× max`} />
            {next.options && <InfoChip label="Options" value="Unlocked" positive />}
          </div>
        </div>
      )}
    </div>
  )
}

function TenureChip({ status, label }) {
  const cls = {
    eligible: 'border-profit text-profit',
    at_risk: 'border-loss text-loss',
    early: 'border-border text-text-secondary',
    mid: 'border-gold text-gold'
  }[status] || 'border-border text-text-secondary'
  return <span className={`chip ${cls} text-micro`}>{label}</span>
}

function Kpi({ label, value }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-2 border border-border">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className="mono text-data">{value ?? '—'}</div>
    </div>
  )
}

function InfoChip({ label, value, positive }) {
  return (
    <div className="bg-bg-secondary rounded px-2 py-1 border border-border">
      <div className="text-text-secondary">{label}</div>
      <div className={`mono font-medium ${positive ? 'text-profit' : 'text-text-primary'}`}>{value}</div>
    </div>
  )
}

function safe(fn, fallback) {
  try { return fn() ?? fallback } catch { return fallback }
}
