// Stats page. Hardened for blank-screen resilience:
//  - Every derived read has a safe default (?.  and `?? fallback`).
//  - If state is mid-migration or partial, placeholders render instead of crashes.
//  - All chart commodities with missing history show a tiny "no data" panel.
//  - Wraps in an inline error boundary so a single bad field can't blank the page.

import React from 'react'
import { useStore, currentPnL, totalEquity } from '../state/store.jsx'
import { VARIABLES } from '../engine/variables.js'
import StatBars from './StatBars.jsx'
// Career bible Feature 13 — Long-term Arc trajectory panel.
import LongArcPanel from './LongArcPanel.jsx'
// Career bible Feature 6 — Career Timeline Scrubber (horizontal, hover-preview).
import CareerTimelineScrubber from './CareerTimelineScrubber.jsx'
import { evaluateRank, nextRank } from '../engine/ranks.js'
import PriceChart from './PriceChart.jsx'
import { COMMODITY_LIST } from '../engine/commodities.js'
import { CITIES } from '../data/cities.js'
import { FIRMS } from '../data/firms.js'
import { tenureStatus, playerPrestige } from '../engine/ranks.js'
import { fmtUSD, fmtPct } from '../utils/format.js'
import { playerSpecialisation, specialisationIntelPerks } from '../engine/specialisation.js'
import PnLCalendar from './PnLCalendar.jsx'
import AchievementsPanel from './AchievementsPanel.jsx'
import BehavioralAnalytics from './BehavioralAnalytics.jsx'
import BenchmarkChart from './BenchmarkChart.jsx'
import LuckVsSkillPanel from './LuckVsSkillPanel.jsx'
import CareerStoryPanel from './CareerStoryPanel.jsx'
import CommodityInterconnectionMap from './CommodityInterconnectionMap.jsx'
import ThesisScorecard from './ThesisScorecard.jsx'
import CommodityDossier from './CommodityDossier.jsx'
import FirmMissionsPanel from './FirmMissionsPanel.jsx'
import TradeGradePanel from './TradeGradePanel.jsx'
import EconomicCycleMeter from './EconomicCycleMeter.jsx'
import RivalWatch from './RivalWatch.jsx'

class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { err: null } }
  static getDerivedStateFromError(err) { return { err } }
  componentDidCatch(err, info) { console.warn('[StatsPage] recovered from render error:', err, info) }
  render() {
    if (this.state.err) {
      return (
        <div className="card p-6 m-4 text-data text-text-secondary">
          <div className="text-text-secondary text-micro uppercase tracking-wider">Stats unavailable</div>
          <div className="text-h font-semibold text-text-primary mt-1">We couldn't render this panel.</div>
          <div className="mt-2">A render error occurred in this panel. Your progress is safe. Try navigating away and back — migration will fill any missing fields automatically.</div>
          <div className="mt-2 mono text-micro text-loss">{String(this.state.err?.message || this.state.err)}</div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function StatsPage() {
  return <ErrorBoundary><StatsPageBody /></ErrorBoundary>
}

function StatsPageBody() {
  const { state } = useStore()
  const stats    = state?.stats || {}
  const variables = state?.variables || {}
  const rank = safe(() => evaluateRank(stats), { id: 'analyst', label: 'Analyst', maxPositions: 1, maxSizePct: 10, maxLeverage: 1, options: false })
  const next = safe(() => nextRank(stats), null)

  const city = CITIES[state?.cityId] || { name: '—', md: { firm: '—' } }
  const firm = FIRMS[state?.firmId] || null
  const firmName = firm?.name || city?.md?.firm || '—'
  const tenure = safe(() => tenureStatus(state), { daysInRank: 0, status: 'early', label: '—' })

  const equity   = safe(() => totalEquity(state), state?.cash ?? 0)
  const open     = safe(() => currentPnL(state), 0)
  const initial  = state?.initialCash || 1
  const ret      = (equity - initial) / initial

  const personalBests = state?.personalBests || {}
  const timeline      = state?.careerTimeline || []
  const prestige      = safe(() => playerPrestige(state), 0)
  const identity      = state?.identity || state?.trait || null
  const IDENTITY_LABELS = {
    disciplined: 'Disciplined Risk Manager',
    instinctive: 'Instinctive Market Reader',
    relationship: 'Relationship Builder',
    ambitious: 'Ambitious Rainmaker'
  }
  const activeCons    = (state?.consequenceLog || [])
    .slice()
    .sort((a,b) => (b?.weight || 0) - (a?.weight || 0))
    .slice(0, 3)

  const groups = {}
  for (const k of Object.keys(VARIABLES)) {
    const v = VARIABLES[k]
    const value = Number.isFinite(variables[k]) ? variables[k] : v.mean
    groups[v.group] = groups[v.group] || []
    groups[v.group].push({ key: k, ...v, value })
  }

  return (
    <div className="p-3 grid grid-cols-1 lg:grid-cols-2 gap-3 max-w-[1400px] mx-auto pb-24">
      {/* Header — rank + identity */}
      <div className="card p-4 lg:col-span-2">
        <div className="flex items-baseline justify-between flex-wrap gap-2">
          <div>
            <div className="text-text-secondary text-micro uppercase tracking-wider">Role & Career</div>
            <div className="text-h font-semibold mt-1">{rank.label}</div>
            <div className="text-data text-text-secondary mt-1">
              {firmName} · {city.name} · Day {state?.dayIndex ?? 0}
            </div>
          </div>
          <div className="text-right">
            <div className="text-micro text-text-secondary uppercase tracking-wider">Equity</div>
            <div className="mono text-cinema text-gold">{fmtUSD(equity, { decimals: 0 })}</div>
            <div className={`mono text-data ${ret >= 0 ? 'text-profit' : 'text-loss'}`}>
              {fmtPct(ret)} · open {fmtUSD(open, { sign: true, decimals: 0 })}
            </div>
          </div>
        </div>

        {/* Firm + salary + book + tenure row */}
        <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2 text-data">
          <Kpi label="Firm" value={firm?.shortName || firmName} />
          <Kpi label="Salary" value={fmtUSD(state?.salary ?? 0, { decimals: 0 })} />
          <Kpi label="Book size" value={fmtUSD(state?.bookSize ?? 0, { decimals: 0 })} />
          <Kpi label="Tenure" value={tenure.label}
            colour={tenure.status === 'at_risk' ? 'text-loss' : tenure.status === 'eligible' ? 'text-profit' : ''} />
        </div>

        <div className="mt-4"><StatBars stats={stats} /></div>
        <div className="mt-4"><LongArcPanel /></div>
        <div className="mt-4"><CareerTimelineScrubber /></div>
        <div className="mt-4"><ActionableInsights state={state} /></div>

        {/* Promotion objective */}
        {rank.promotionObjective && (
          <div className="mt-3 p-2 rounded bg-bg-secondary border border-border">
            <div className="text-micro text-text-secondary uppercase tracking-wider">Promotion objective</div>
            <div className="text-data text-text-primary mt-1">{rank.promotionObjective}</div>
          </div>
        )}

        {next && (
          <div className="mt-3 text-data text-text-secondary">
            Next: <span className="text-gold">{next.label}</span>
            {next?.min && (
              <> · need ret≥{next.min.ret ?? '—'} · risk≥{next.min.risk ?? '—'} · decision≥{next.min.decision ?? '—'} · knowledge≥{next.min.knowledge ?? '—'}</>
            )}
          </div>
        )}
        <div className="mt-2 text-data text-text-secondary">
          Unlocks: {rank.maxPositions ?? 1} positions · {rank.maxSizePct ?? 10}% size · {rank.maxLeverage ?? 1}× leverage
          {rank.options ? ' · options' : ''}
          {firm && <> · prestige {firm.prestige}/3 · difficulty {firm.difficulty}</>}
        </div>
        {/* F5: Commodity specialisation badge */}
        {safe(() => {
          const spec = playerSpecialisation(state)
          if (!spec) return null
          return (
            <div className="mt-3 p-2 rounded-lg border flex items-center gap-3"
              style={{ borderColor: spec.colour + '60', background: spec.colour + '10' }}>
              <span className="text-micro uppercase tracking-wider" style={{ color: spec.colour }}>Edge — {spec.label}</span>
              <span className="text-data" style={{ color: spec.colour }}>{spec.commodityId}</span>
              <span className="text-micro text-text-secondary">{spec.count} trades · +{spec.decisionBonus.toFixed(1)} decision/close</span>
            </div>
          )
        }, null)}

        {/* MD Relationship Mode badge */}
        {safe(() => {
          const mdRel = state?.flags?.mdRel?.[state?.cityId] ?? 0
          const mode = mdRel >= 6 ? { label: 'Mentor', colour: '#C8A84B', desc: 'Your MD is invested in your success.' }
                     : mdRel <= -5 ? { label: 'Adversarial', colour: '#FC8181', desc: 'Your MD is scrutinising your book.' }
                     : { label: 'Indifferent', colour: '#A0AEC0', desc: 'Standard professional distance.' }
          return (
            <div className="mt-3 p-2 rounded-lg border flex items-center gap-3"
              style={{ borderColor: mode.colour + '50', background: mode.colour + '10' }}>
              <span className="text-micro uppercase tracking-wider font-semibold" style={{ color: mode.colour }}>MD: {mode.label}</span>
              <span className="text-micro text-text-secondary">{mode.desc}</span>
              <span className="mono text-micro text-text-secondary ml-auto">rel {mdRel >= 0 ? '+' : ''}{mdRel}</span>
            </div>
          )
        }, null)}

        {/* Edge progression perks */}
        {safe(() => {
          const perks = specialisationIntelPerks(state)
          if (!perks || !perks.length) return null
          return (
            <div className="mt-2 flex flex-wrap gap-2">
              {perks.map(p => (
                <span key={p.kind} className="chip border-gold/40 text-gold text-micro inline-flex items-center gap-1">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m21 21-4.3-4.3" />
                  </svg>
                  {p.label}
                </span>
              ))}
            </div>
          )
        }, null)}

        {/* Identity + prestige row */}
        <div className="mt-3 flex flex-wrap items-center gap-3 text-data">
          {identity && (
            <div className="px-3 py-1 rounded-full border border-gold/40 bg-bg-secondary text-gold text-micro">
              {IDENTITY_LABELS[identity] || identity}
            </div>
          )}
          <div className="flex items-center gap-1.5">
            <span className="text-text-secondary text-micro uppercase tracking-wider">Prestige</span>
            <span className="mono text-gold font-semibold">{prestige}</span>
            <div className="flex gap-0.5 ml-1">
              {Array.from({ length: Math.min(prestige, 12) }).map((_, i) => (
                <div key={i} className="w-1.5 h-3 rounded-sm bg-gold opacity-70" />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Rival Watch — Marcus Webb tracker */}
      <RivalWatch />

      {/* Named KPIs block */}
      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Key Scores</div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-data">
          <Kpi label="Return Score"    value={fmtNum(stats.ret)} />
          <Kpi label="Risk Score"      value={fmtNum(stats.risk)} />
          <Kpi label="Decision Quality" value={fmtNum(stats.decision)} />
          <Kpi label="Knowledge"       value={fmtNum(stats.knowledge)} />
          <Kpi label="Energy"          value={`${state?.energy ?? 100}%`} />
          <Kpi label="Career Day"      value={`${state?.dayIndex ?? 0}`} />
        </div>
      </div>

      {/* Thesis accuracy card */}
      {safe(() => {
        const ta = state.thesisAccuracy || { correct: 0, total: 0 }
        const taPct = ta.total > 0 ? Math.round((ta.correct / ta.total) * 100) : null
        return (
          <div className="card p-4">
            <div className="text-[10px] text-text-secondary uppercase tracking-wider mono mb-2">Thesis Accuracy</div>
            {taPct === null ? (
              <div className="text-sm text-text-secondary">No graded theses yet</div>
            ) : (
              <>
                <div className={`text-2xl font-bold mono ${taPct >= 60 ? 'text-green-400' : taPct >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {taPct}%
                </div>
                <div className="text-[10px] text-text-secondary mono mt-1">{ta.correct}/{ta.total} theses supported by price</div>
                <div className={`mt-2 text-[10px] ${taPct >= 60 ? 'text-green-400' : taPct >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                  {taPct >= 70 ? 'Strong macro instinct' : taPct >= 50 ? 'Developing edge' : taPct >= 35 ? 'Mixed reads' : 'Review your frameworks'}
                </div>
              </>
            )}
          </div>
        )
      }, null)}

      {/* Personal wellbeing metrics */}
      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider mb-3">Wellbeing & Focus</div>
        <div className="space-y-3">
          {[
            { key: 'careerSatisfaction', label: 'Career Satisfaction', colour: '#C8A84B' },
            { key: 'workFocus',          label: 'Work Focus',          colour: '#63B3ED' },
            { key: 'socialCapital',      label: 'Social Capital',      colour: '#9AE6B4' },
            { key: 'wellbeing',          label: 'Wellbeing',           colour: '#FC8181' },
          ].map(({ key, label, colour }) => {
            const val = clampPct(state?.[key] ?? 50)
            const level = val >= 70 ? 'High' : val >= 40 ? 'Moderate' : 'Low'
            return (
              <div key={key}>
                <div className="flex justify-between text-data mb-1">
                  <span className="text-text-secondary">{label}</span>
                  <span className="mono text-text-primary">{val} <span className="text-text-secondary text-micro">({level})</span></span>
                </div>
                <div className="stat-bar">
                  <div className="h-full rounded-full transition-all" style={{ width: `${val}%`, background: colour, opacity: 0.75 }} />
                </div>
              </div>
            )
          })}
        </div>
      </div>

      {/* Personal bests */}
      <div className="card p-4">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Personal Bests</div>
        <div className="mt-2 grid grid-cols-2 gap-2 text-data">
          <Kpi label="Best Trade"   value={personalBests.biggestWin  != null && personalBests.biggestWin  !== 0 ? fmtUSD(personalBests.biggestWin,  { sign: true, decimals: 0 }) : '—'} colour="text-profit" />
          <Kpi label="Worst Trade"  value={personalBests.biggestLoss != null && personalBests.biggestLoss !== 0 ? fmtUSD(personalBests.biggestLoss, { sign: true, decimals: 0 }) : '—'} colour="text-loss" />
          <Kpi label="Best Day"     value={personalBests.bestDay     != null && personalBests.bestDay !== 0 ? fmtUSD(personalBests.bestDay, { sign: true, decimals: 0 }) : '—'} />
          <Kpi label="Win Streak"   value={personalBests.longestWinStreak ?? personalBests.winStreak ?? '—'} />
        </div>
      </div>

      {/* Active consequences — top 3 */}
      <div className="card p-4 lg:col-span-2">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Top Active Consequences</div>
        {activeCons.length === 0 ? (
          <div className="text-data text-text-secondary mt-2">No active reputational weight — you're a clean slate today.</div>
        ) : (
          <div className="mt-2 space-y-2">
            {activeCons.map((c, i) => (
              <div key={c.id || i} className="p-2 rounded border border-border bg-bg-secondary">
                <div className="flex justify-between text-data">
                  <span className="text-text-primary">{c.label || c.kind || 'Consequence'}</span>
                  <span className="mono text-gold">w {Number(c.weight || 0).toFixed(1)}</span>
                </div>
                {c.note && <div className="text-micro text-text-secondary mt-1">{c.note}</div>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Variable dashboard */}
      {Object.entries(groups).map(([g, vars]) => (
        <div key={g} className="card p-4">
          <div className="text-text-secondary text-micro uppercase tracking-wider">{g} variables</div>
          <div className="mt-2 space-y-2">
            {vars.map(v => {
              const range = (v.max - v.min) || 1
              const pct   = clampPct(((v.value - v.min) / range) * 100)
              const meanPct = clampPct(((v.mean - v.min) / range) * 100)
              return (
                <div key={v.key}>
                  <div className="flex justify-between text-data">
                    <span className="text-text-secondary">{v.label}</span>
                    <span className="mono text-text-primary">{fmtNum(v.value, v.max < 10 ? 2 : 1)}</span>
                  </div>
                  <div className="relative stat-bar">
                    <div className="absolute h-full w-px bg-gold" style={{ left: `${meanPct}%` }} />
                    <div className="h-full bg-text-secondary" style={{ width: `${pct}%`, opacity: 0.7 }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      ))}

      {/* Career timeline snapshot */}
      <div className="card p-4 lg:col-span-2">
        <div className="text-text-secondary text-micro uppercase tracking-wider">Career Timeline Snapshot</div>
        {timeline.length === 0 ? (
          <div className="text-data text-text-secondary mt-2">No notable career moments yet. Trade, and the story writes itself.</div>
        ) : (
          <div className="mt-2 space-y-1">
            {timeline.slice(-8).reverse().map((t, i) => (
              <div key={i} className="text-data flex gap-3">
                <span className="mono text-gold w-16">D{t.day ?? '—'}</span>
                <span className="text-text-primary">{t.text || t.kind || 'event'}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Crisis mode status */}
      {state?.crisisMode && (
        <div className="card p-4 lg:col-span-2 border-loss/50">
          <div className="text-loss text-micro uppercase tracking-wider inline-flex items-center gap-1.5">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M10.3 3.7 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.7a2 2 0 0 0-3.4 0Z" />
              <path d="M12 9v4M12 17h.01" />
            </svg>
            Crisis Mode Active
          </div>
          <div className="mt-2 grid grid-cols-3 gap-3 text-data">
            <Kpi label="Recovery deadline" value={`Day ${state.crisisMode.recoveryDeadline}`} colour="text-loss" />
            <Kpi label="Days remaining" value={`${Math.max(0, state.crisisMode.recoveryDeadline - state.dayIndex)}`} colour="text-gold" />
            <Kpi label="Peak equity" value={fmtUSD(state.crisisMode.peakEquity, { decimals: 0 })} />
          </div>
        </div>
      )}

      {/* Legacy mode — junior trader */}
      {state?.juniorTrader && (
        <div className="card p-4 lg:col-span-2">
          <div className="text-text-secondary text-micro uppercase tracking-wider">Legacy — Junior Trader</div>
          <div className="mt-2 grid grid-cols-4 gap-2 text-data">
            <Kpi label="Name" value={state.juniorTrader.name} />
            <Kpi label="Rating" value={`${state.juniorTrader.rating}/100`} />
            <Kpi label="Book P&L" value={fmtUSD(state.juniorTrader.pnl, { sign: true, decimals: 0 })} colour={state.juniorTrader.pnl >= 0 ? 'text-profit' : 'text-loss'} />
            <Kpi label="Trades" value={state.juniorTrader.trades?.length ?? 0} />
          </div>
        </div>
      )}

      {/* Historical seed note */}
      {state?.seedId && state.seedId !== 'baseline' && (
        <div className="card p-4 lg:col-span-2">
          <div className="text-text-secondary text-micro uppercase tracking-wider">Market Scenario — {state.seedLabel || state.seedId}</div>
          {state.seedNote && <div className="text-data text-text-secondary mt-1 italic">{state.seedNote}</div>}
        </div>
      )}

      {/* P&L Calendar Heatmap */}
      <div className="lg:col-span-2">
        {safe(() => <PnLCalendar />, null)}
      </div>

      {/* Block 4: Performance benchmark chart */}
      <div className="lg:col-span-2">
        {safe(() => <BenchmarkChart />, null)}
      </div>

      {/* Block 4: Behavioral analytics */}
      <div className="lg:col-span-2">
        {safe(() => <BehavioralAnalytics />, null)}
      </div>

      {/* Block 8: Luck vs. Skill decomposition */}
      <div className="lg:col-span-2">
        {safe(() => <LuckVsSkillPanel />, null)}
      </div>

      {/* Missing 9: Thesis scorecard */}
      <div className="lg:col-span-2">
        {safe(() => <ThesisScorecard />, null)}
      </div>

      {/* Missing 9: Commodity interconnection map */}
      <div className="lg:col-span-2">
        {safe(() => <CommodityInterconnectionMap />, null)}
      </div>

      {/* Block 10: Research dossiers */}
      <div className="lg:col-span-2">
        {safe(() => <CommodityDossier />, null)}
      </div>

      {/* Block 10: Firm culture missions */}
      <div className="lg:col-span-2">
        {safe(() => <FirmMissionsPanel />, null)}
      </div>

      {/* Block 11: Trade grade distribution (A-D) */}
      <div className="lg:col-span-2">
        {safe(() => <TradeGradePanel />, null)}
      </div>

      {/* Block 12: Macro economic cycle context */}
      <div className="lg:col-span-2">
        {safe(() => <EconomicCycleMeter />, null)}
      </div>

      {/* Block 8: Career story generator */}
      <div className="lg:col-span-2">
        {safe(() => <CareerStoryPanel />, null)}
      </div>

      {/* Achievements */}
      <div className="lg:col-span-2">
        {safe(() => <AchievementsPanel />, null)}
      </div>

      {/* Price charts */}
      <div className="lg:col-span-2">
        <div className="text-text-secondary text-micro uppercase tracking-wider mb-2">Charts</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {COMMODITY_LIST.map(c => <PriceChart key={c.id} commodityId={c.id} height={200} />)}
        </div>
      </div>
    </div>
  )
}

function Kpi({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-2 border border-border">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className={`mono text-data ${colour || ''}`}>{value ?? '—'}</div>
    </div>
  )
}

function ActionableInsights({ state }) {
  const stats = state?.stats || {}
  const closedTrades = state?.closedTrades || []
  const researchHints = state?.researchHints || []
  const complianceWarnings = state?.flags?.complianceWarning || 0
  const daysPlayed = state?.daysPlayed || 0

  const withStops = closedTrades.filter(t => t.stopLoss)
  const withReasoning = closedTrades.filter(t => t.reasoning && t.reasoning.length > 40)
  const winners = closedTrades.filter(t => t.pnl > 0)
  const winRate = closedTrades.length > 0 ? winners.length / closedTrades.length : null

  const insights = []

  // Risk score insight
  if ((stats.risk || 0) < 15) {
    insights.push({
      stat: 'Risk',
      level: 'low',
      text: 'Your risk score is low. Build it by: setting stop-losses on every position, keeping position sizes under 15% of book, and avoiding leverage until your risk score reaches 20+.',
      action: 'Set a stop-loss on your next trade'
    })
  } else if ((stats.risk || 0) >= 25) {
    insights.push({
      stat: 'Risk',
      level: 'strong',
      text: 'Strong risk management score. This reflects disciplined stop-loss usage and controlled position sizing — the foundation every long career is built on.',
      action: null
    })
  }

  // Decision score insight
  if ((stats.decision || 0) < 12) {
    insights.push({
      stat: 'Decision',
      level: 'low',
      text: 'Decision score reflects the quality of your process. Improve it by: writing a thesis for every trade (60+ characters), using the trading plan bar each morning, and completing situation cards thoughtfully.',
      action: 'Write a full reasoning note on your next trade'
    })
  } else if ((stats.decision || 0) >= 20) {
    insights.push({
      stat: 'Decision',
      level: 'strong',
      text: 'High decision score — your process quality is showing. The desk notices traders who think before they trade, not after.',
      action: null
    })
  }

  // Knowledge score insight
  if ((stats.knowledge || 0) < 10) {
    insights.push({
      stat: 'Knowledge',
      level: 'low',
      text: 'Build your knowledge score by: using the Research panel (costs 15 energy) before trading, engaging with the Commodity Dossier, and answering the daily morning question correctly.',
      action: 'Use Research panel before your next trade'
    })
  } else if (researchHints.length < 5 && daysPlayed > 10) {
    insights.push({
      stat: 'Knowledge',
      level: 'medium',
      text: `You've done ${researchHints.length} research actions in ${daysPlayed} days. Aim for research before every significant trade — it's the difference between having a view and having an edge.`,
      action: 'Research a variable in the Intel tab'
    })
  }

  // Win rate insight
  if (winRate !== null && closedTrades.length >= 5) {
    if (winRate < 0.35) {
      insights.push({
        stat: 'Win Rate',
        level: 'low',
        text: `${Math.round(winRate * 100)}% win rate over ${closedTrades.length} trades. Below 35% suggests timing issues — you may be entering too early, before the thesis is confirmed. Consider waiting for an event or data point to validate your view before entering.`,
        action: 'Wait for a catalyst before your next entry'
      })
    } else if (winRate > 0.60) {
      insights.push({
        stat: 'Win Rate',
        level: 'strong',
        text: `${Math.round(winRate * 100)}% win rate over ${closedTrades.length} trades is strong. Check whether your average winner is larger than your average loser — a high win rate with small winners and large losers can still result in net losses.`,
        action: null
      })
    }
  }

  // Stop-loss discipline
  if (closedTrades.length >= 5) {
    const stopRate = withStops.length / closedTrades.length
    if (stopRate < 0.4) {
      insights.push({
        stat: 'Stop-Loss',
        level: 'low',
        text: `Only ${Math.round(stopRate * 100)}% of your trades had a stop-loss. Professional traders define maximum loss before entry on every trade — no exceptions. A stop-loss protects your capital when you're wrong.`,
        action: 'Set SL on all open positions now'
      })
    }
  }

  // Compliance
  if (complianceWarnings >= 2) {
    insights.push({
      stat: 'Compliance',
      level: 'warning',
      text: `${complianceWarnings} compliance warning${complianceWarnings > 1 ? 's' : ''} on record. In real markets, compliance breaches can end careers permanently. Review what triggered each warning and ensure it doesn't recur.`,
      action: 'Review compliance history in your journal'
    })
  }

  if (insights.length === 0) {
    insights.push({
      stat: 'Overall',
      level: 'strong',
      text: 'Your stats look healthy. Focus on consistency — the traders who last are those who maintain process discipline in both good markets and bad.',
      action: null
    })
  }

  const levelColour = { low: '#FC8181', medium: '#F6AD55', warning: '#FC8181', strong: '#48BB78' }
  const levelLabel = { low: '↑ Improve', medium: '→ Develop', warning: '! Warning', strong: '✓ Strong' }

  return (
    <div className="card p-4 space-y-3">
      <div className="text-text-secondary text-micro uppercase tracking-wider">What to work on</div>
      {insights.map((ins, i) => (
        <div key={i} className="border-l-2 pl-3 py-1" style={{ borderColor: levelColour[ins.level] }}>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-micro font-semibold" style={{ color: levelColour[ins.level] }}>{levelLabel[ins.level]}</span>
            <span className="text-data font-medium text-text-primary">{ins.stat}</span>
          </div>
          <div className="text-data text-text-secondary leading-relaxed">{ins.text}</div>
          {ins.action && (
            <div className="text-micro text-[#C8A84B] mt-1">→ {ins.action}</div>
          )}
        </div>
      ))}
    </div>
  )
}

function safe(fn, fallback) { try { return fn() ?? fallback } catch { return fallback } }
function fmtNum(v, d = 1) { return Number.isFinite(v) ? v.toFixed(d) : '—' }
function clampPct(x) { return Math.max(0, Math.min(100, Number.isFinite(x) ? x : 0)) }
