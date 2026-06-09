// Weekly report — the Monday Brief. Full-screen scrolling document rendered
// from the data produced by engine/weeklyReport.js. Eight sections, sticky
// nav at the top, fixed "Begin Monday" button bottom-right. Player can open
// past reports from the sidebar (ReportArchive).

import React, { useRef, useState } from 'react'
import { useStore } from '../state/store.jsx'
import { fmtUSD, fmtPct, pnlColour } from '../utils/format.js'
import { COMMODITIES } from '../engine/commodities.js'
import WeeklyPeerComparison from './WeeklyPeerComparison.jsx'

const SECTIONS = [
  { id: 'glance',     label: 'Glance'     },
  { id: 'markets',    label: 'Markets'    },
  { id: 'events',     label: 'Events'     },
  { id: 'trades',     label: 'Trades'     },
  { id: 'rivals',     label: 'Rivals'     },
  { id: 'coming',     label: 'Coming'     },
  { id: 'digest',     label: 'Digest'     },
  { id: 'md',         label: 'MD Note'    },
  { id: 'reflection', label: 'Reflection' }
]

export default function WeeklyReport({ report, onDismiss }) {
  const scrollRef = useRef(null)
  const { state, dispatch } = useStore()
  const [active, setActive] = useState('glance')
  const [gotRight, setGotRight]   = useState('')
  const [gotWrong, setGotWrong]   = useState('')
  const [watching, setWatching]   = useState('')
  const [saved, setSaved]         = useState(false)

  const handleDismiss = () => {
    // Auto-save reflection on dismiss if any field has text
    if ((gotRight || gotWrong || watching) && !saved) {
      dispatch({
        type: 'SAVE_REFLECTION',
        weekLabel: report.label,
        gotRight: gotRight.trim(),
        gotWrong: gotWrong.trim(),
        watching: watching.trim()
      })
    }
    onDismiss()
  }

  const jump = (id) => {
    setActive(id)
    const el = document.getElementById(`wr-${id}`)
    if (el && scrollRef.current) {
      scrollRef.current.scrollTo({ top: el.offsetTop - 70, behavior: 'smooth' })
    }
  }

  return (
    <div className="fixed inset-0 z-40 bg-bg-primary flex flex-col">
      {/* Sticky mini-nav */}
      <div className="bg-bg-secondary border-b border-border px-6 py-3 flex items-center gap-4">
        <div>
          <div className="text-text-secondary text-micro uppercase tracking-[0.3em]">Weekly Report</div>
          <div className="text-h font-semibold text-gold">Monday Brief · {report.label}</div>
        </div>
        <div className="flex-1 overflow-x-auto">
          <div className="flex gap-1">
            {SECTIONS.map(s => (
              <button key={s.id} onClick={() => jump(s.id)}
                className={`px-3 py-1 text-micro rounded-md whitespace-nowrap ${active === s.id ? 'bg-gold text-bg-primary' : 'text-text-secondary hover:text-text-primary'}`}>
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6 space-y-8 max-w-5xl w-full mx-auto">
        {/* SECTION 1 — GLANCE */}
        <Section id="glance" label="Your Week at a Glance">
          <div className="card p-6 space-y-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Metric label="Weekly P&L" value={fmtUSD(report.glance.realised, { sign:true, decimals: 0 })}
                colour={report.glance.realised >= 0 ? 'text-profit' : 'text-loss'}
                glow={report.glance.realised >= 0 ? 'shadow-profit' : 'shadow-loss'} big />
              <Metric label="Trades" value={report.glance.tradeCount} />
              <Metric label="Win Rate" value={report.glance.tradeCount ? fmtPct(report.glance.winRate) : '—'} />
              <Metric label="Portfolio" value={fmtUSD(report.glance.equityNow, { decimals: 0 })}
                colour={report.glance.change >= 0 ? 'text-profit' : 'text-loss'} />
            </div>
            <div className="grid grid-cols-2 gap-4 text-data">
              <div className="bg-bg-secondary border border-border rounded-lg p-3">
                <div className="text-micro text-text-secondary uppercase">Best Day</div>
                <div className={`mono ${report.glance.bestDay && report.glance.bestDay.pnl >= 0 ? 'text-profit' : 'text-text-primary'}`}>
                  {report.glance.bestDay ? fmtUSD(report.glance.bestDay.pnl, { sign:true, decimals: 0 }) : '—'}
                </div>
              </div>
              <div className="bg-bg-secondary border border-border rounded-lg p-3">
                <div className="text-micro text-text-secondary uppercase">Worst Day</div>
                <div className={`mono ${report.glance.worstDay && report.glance.worstDay.pnl < 0 ? 'text-loss' : 'text-text-primary'}`}>
                  {report.glance.worstDay ? fmtUSD(report.glance.worstDay.pnl, { sign:true, decimals: 0 }) : '—'}
                </div>
              </div>
            </div>
            {report.glance.equityCurve.length > 0 && (
              <EquityCurve points={report.glance.equityCurve} />
            )}
          </div>
        </Section>

        {/* SECTION 2 — MARKETS */}
        <Section id="markets" label="Market Review">
          <div className="space-y-3">
            {report.marketReview.map(c => (
              <div key={c.id} className="card p-4">
                <div className="flex justify-between items-start">
                  <div>
                    <div className="text-h font-semibold" style={{ color: c.colour }}>{c.symbol} — {c.name}</div>
                    <div className="mono text-data text-text-secondary">
                      {c.open.toFixed(2)} → {c.close.toFixed(2)} · hi {c.hi.toFixed(2)} · lo {c.lo.toFixed(2)}
                    </div>
                  </div>
                  <div className={`mono text-h ${pnlColour(c.change)}`}>{fmtPct(c.change)}</div>
                </div>
                <div className="mt-3 text-data leading-relaxed text-text-primary">{c.commentary}</div>
              </div>
            ))}
          </div>

          <div className="card p-4 mt-4">
            <div className="text-text-secondary text-micro uppercase tracking-wider mb-3">Variable Dashboard</div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {report.variableDashboard.map(v => {
                const up = v.delta > 0.01
                const down = v.delta < -0.01
                return (
                  <div key={v.key} className="flex justify-between items-center bg-bg-secondary border border-border rounded px-2 py-1">
                    <div className="text-micro text-text-secondary mono uppercase">{v.key}</div>
                    <div className="flex items-center gap-1">
                      <span className="mono text-data">{typeof v.now === 'number' ? v.now.toFixed(1) : v.now}</span>
                      <span className={`text-micro mono ${up ? 'text-profit' : down ? 'text-loss' : 'text-text-secondary'}`}>
                        {up ? '▲' : down ? '▼' : '·'} {Math.abs(v.delta).toFixed(1)}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </Section>

        {/* SECTION 3 — EVENTS */}
        <Section id="events" label="Events This Week">
          {report.events.length === 0 ? (
            <div className="card p-4 text-data text-text-secondary">No printed events this week. The tape moved on variables alone.</div>
          ) : (
            <ol className="space-y-2">
              {report.events.map((e, i) => (
                <li key={i} className="card p-4">
                  <div className="flex justify-between">
                    <div>
                      <div className="text-data font-medium">{e.label}</div>
                      <div className="text-micro text-text-secondary mono">Day {e.day} · {e.source}</div>
                    </div>
                    {e.playerImpact !== 0 && (
                      <div className={`mono text-data ${pnlColour(e.playerImpact)}`}>
                        position impact {fmtUSD(e.playerImpact, { sign:true, decimals: 0 })}
                      </div>
                    )}
                  </div>
                  <div className="mt-2 text-micro text-text-secondary italic">{e.postmortem}</div>
                </li>
              ))}
            </ol>
          )}
        </Section>

        {/* SECTION 4 — TRADES */}
        <Section id="trades" label="Your Trades">
          {(report.trades.length === 0 && report.openContext.length === 0) ? (
            <div className="card p-4 text-data text-text-secondary">No trades opened or closed this week.</div>
          ) : (
            <div className="card p-4 overflow-x-auto">
              <table className="w-full text-data">
                <thead>
                  <tr className="text-micro uppercase text-text-secondary">
                    <th className="text-left py-1">Day</th>
                    <th className="text-left">Commodity</th>
                    <th className="text-left">Dir</th>
                    <th className="text-right">Size</th>
                    <th className="text-right">Entry</th>
                    <th className="text-right">Exit</th>
                    <th className="text-right">P&L</th>
                    <th className="text-center">✓</th>
                    <th className="text-left pl-3">Reasoning</th>
                  </tr>
                </thead>
                <tbody>
                  {report.trades.map((t, i) => (
                    <tr key={'c'+i} className="border-t border-border align-top">
                      <td className="mono text-micro py-1">{t.day}</td>
                      <td className="mono">{t.commodityId}</td>
                      <td className={t.direction === 'long' ? 'text-profit' : 'text-loss'}>{t.direction.toUpperCase()}</td>
                      <td className="mono text-right">{t.sizePct}%</td>
                      <td className="mono text-right">{t.entryPrice.toFixed(2)}</td>
                      <td className="mono text-right">{t.exitPrice?.toFixed(2) || '—'}</td>
                      <td className={`mono text-right ${pnlColour(t.pnl)}`}>{fmtUSD(t.pnl, { sign:true, decimals: 0 })}</td>
                      <td className="text-center">{t.retrospectiveCorrect ? <span className="text-profit">✓</span> : <span className="text-loss">✗</span>}</td>
                      <td className="pl-3 text-micro italic text-text-secondary max-w-sm truncate" title={t.reasoning}>“{t.reasoning}”</td>
                    </tr>
                  ))}
                  {report.openContext.map((t, i) => (
                    <tr key={'o'+i} className="border-t border-border align-top opacity-80">
                      <td className="mono text-micro py-1">open</td>
                      <td className="mono">{t.commodityId}</td>
                      <td className={t.direction === 'long' ? 'text-profit' : 'text-loss'}>{t.direction.toUpperCase()}</td>
                      <td className="mono text-right">{t.sizePct}%</td>
                      <td className="mono text-right">{t.entryPrice.toFixed(2)}</td>
                      <td className="mono text-right">{t.currentPrice?.toFixed(2)}</td>
                      <td className={`mono text-right ${pnlColour(t.unrealised)}`}>{fmtUSD(t.unrealised, { sign:true, decimals: 0 })}</td>
                      <td className="text-center text-micro text-text-secondary">·</td>
                      <td className="pl-3 text-micro italic text-text-secondary max-w-sm truncate" title={t.reasoning}>“{t.reasoning}”</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {report.decisionQuality != null && (
            <div className="card p-4 mt-3 space-y-2">
              <div className="flex justify-between items-baseline">
                <div className="text-text-secondary text-micro uppercase tracking-wider">Decision Quality</div>
                <div className={`mono text-h ${report.decisionQuality >= 0.7 ? 'text-profit' : report.decisionQuality < 0.5 ? 'text-loss' : 'text-gold'}`}>
                  {fmtPct(report.decisionQuality)}
                </div>
              </div>
              <div className="text-data text-text-primary leading-relaxed">{report.coachingNote}</div>
            </div>
          )}
        </Section>

        {/* SECTION 5 — RIVALS */}
        <Section id="rivals" label="Rival Traders">
          <div className="card p-4">
            <div className="text-micro text-text-secondary mb-2">Your position: <span className="text-gold mono">#{report.yourRank}</span></div>
            <div className="space-y-2">
              {report.leaderboard.map((r, i) => (
                <div key={r.id} className={`flex justify-between items-center border-b border-border pb-1 ${r.isYou ? 'text-gold' : ''}`}>
                  <div className="flex items-center gap-2">
                    <span className="mono text-micro text-text-secondary">#{i+1}</span>
                    <span className="text-data">{r.name}</span>
                    {!r.isYou && <span className="text-micro text-text-secondary">{r.firm}</span>}
                  </div>
                  <div className={`mono text-data ${pnlColour(r.total)}`}>{fmtPct(r.pct)}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 space-y-2">
              {report.rivalNotes.map(n => (
                <div key={n.id} className="text-micro text-text-secondary">
                  <span className="text-text-primary">{n.firm}</span> — {n.note} <span className={`mono ${pnlColour(n.weeklyPnL)}`}>{fmtUSD(n.weeklyPnL, { sign:true, decimals: 0 })}</span>
                </div>
              ))}
            </div>
          </div>
        </Section>

        {/* SECTION 6 — COMING */}
        <Section id="coming" label="Coming This Week">
          {report.upcoming.length === 0 ? (
            <div className="card p-4 text-data text-text-secondary">A quiet calendar. Variable-driven tape expected.</div>
          ) : (
            <div className="space-y-2">
              {report.upcoming.map((u, i) => (
                <div key={i} className="card p-3">
                  <div className="flex justify-between">
                    <div className="text-data font-medium">{u.title}</div>
                    <div className="mono text-micro text-gold">Day {u.day}</div>
                  </div>
                  <div className="text-micro text-text-secondary mt-1 italic">{u.hint}</div>
                </div>
              ))}
            </div>
          )}
        </Section>

        {/* SECTION 7 — DIGEST */}
        <Section id="digest" label="CommodTimes Digest">
          {report.digest.headlines.length === 0 ? (
            <div className="card p-4 text-data text-text-secondary">The press was quiet. No major bylines this week.</div>
          ) : (
            <div className="card p-4 space-y-3">
              <ul className="space-y-1">
                {report.digest.headlines.map((a, i) => (
                  <li key={i} className="text-data">
                    <span className="text-gold">▸</span> <span className="hover:underline cursor-pointer">{a.headline}</span>
                    <span className="text-micro text-text-secondary ml-2">· {a.section}</span>
                  </li>
                ))}
              </ul>
              {report.digest.featured && (
                <div className="border-l-2 border-gold pl-4 mt-3">
                  <div className="text-ui font-semibold">{report.digest.featured.headline}</div>
                  <div className="text-data leading-relaxed text-text-primary whitespace-pre-line mt-2">
                    {report.digest.featured.body?.slice(0, 600) || report.digest.featured.excerpt || ''}
                  </div>
                </div>
              )}
            </div>
          )}
        </Section>

        {/* SECTION 8 — MD NOTE */}
        <Section id="md" label="MD Note">
          <div className="card p-6 border-l-4 border-gold">
            <div className="text-data italic leading-relaxed text-text-primary">{report.mdNote}</div>
          </div>
        </Section>

        {/* SECTION 9 — REFLECTION */}
        <Section id="reflection" label="Weekly Reflection">
          <div className="card p-6 space-y-5">
            <div className="text-data text-text-secondary leading-relaxed">
              Before you begin Monday, take two minutes. Good traders review their process, not just their P&L.
            </div>
            <ReflectionField
              label="What did you get right this week?"
              placeholder="A trade that worked, a read you trusted, a discipline you held…"
              value={gotRight} onChange={setGotRight} />
            <ReflectionField
              label="What did you get wrong this week?"
              placeholder="A loss you should have cut, a signal you ignored, a bias you carried…"
              value={gotWrong} onChange={setGotWrong} />
            <ReflectionField
              label="What are you watching next week?"
              placeholder="A setup forming, a variable to track, a catalyst on the calendar…"
              value={watching} onChange={setWatching} />
            {saved ? (
              <div className="text-micro text-profit">✓ Reflection saved to your journal.</div>
            ) : (
              <button
                onClick={() => {
                  dispatch({
                    type: 'SAVE_REFLECTION',
                    weekLabel: report.label,
                    gotRight: gotRight.trim(),
                    gotWrong: gotWrong.trim(),
                    watching: watching.trim()
                  })
                  setSaved(true)
                }}
                disabled={!gotRight && !gotWrong && !watching}
                className="btn text-data disabled:opacity-40">
                Save reflection →
              </button>
            )}
            {(state?.reflections?.length > 0) && (
              <details className="text-micro text-text-secondary">
                <summary className="cursor-pointer hover:text-text-primary">
                  Past reflections ({state.reflections.length})
                </summary>
                <div className="mt-2 space-y-3 max-h-60 overflow-y-auto pr-1">
                  {[...(state.reflections || [])].reverse().slice(0, 8).map((r, i) => (
                    <div key={i} className="border-l-2 border-border pl-3 space-y-1">
                      <div className="text-gold mono">{r.weekLabel}</div>
                      {r.gotRight  && <div><span className="text-profit">✓ </span>{r.gotRight}</div>}
                      {r.gotWrong  && <div><span className="text-loss">✗ </span>{r.gotWrong}</div>}
                      {r.watching  && <div><span className="text-gold">◎ </span>{r.watching}</div>}
                    </div>
                  ))}
                </div>
              </details>
            )}
          </div>
        </Section>

        <WeeklyPeerComparison />

        <div className="h-24" />
      </div>

      <div className="fixed bottom-6 right-6">
        <button onClick={handleDismiss} className="btn-primary text-ui px-6 py-3 animate-pulseGold">
          Begin Monday →
        </button>
      </div>
    </div>
  )
}

function Section({ id, label, children }) {
  return (
    <section id={`wr-${id}`}>
      <div className="text-text-secondary text-micro uppercase tracking-[0.3em] mb-2">{label}</div>
      {children}
    </section>
  )
}

function ReflectionField({ label, placeholder, value, onChange }) {
  return (
    <div className="space-y-1.5">
      <div className="text-data text-text-secondary">{label}</div>
      <textarea
        rows={3}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-bg-secondary border border-border rounded-lg px-3 py-2 text-data text-text-primary
                   placeholder:text-text-secondary/50 focus:outline-none focus:border-gold resize-none"
      />
    </div>
  )
}

function Metric({ label, value, colour = '', glow = '', big = false }) {
  return (
    <div className="bg-bg-secondary border border-border rounded-lg p-3">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className={`mono ${big ? 'text-h' : 'text-data'} ${colour} ${glow}`}>{value}</div>
    </div>
  )
}

// Simple inline SVG equity curve
function EquityCurve({ points }) {
  if (points.length < 2) return null
  const W = 480, H = 100, pad = 16
  const vals = points.map(p => p.pnl)
  const lo = Math.min(0, ...vals)
  const hi = Math.max(0, ...vals)
  const range = Math.max(1, hi - lo)
  const x = (i) => pad + (i * (W - 2 * pad)) / (points.length - 1)
  const y = (v) => pad + (H - 2 * pad) * (1 - (v - lo) / range)
  const zeroY = y(0)
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${x(i)} ${y(p.pnl)}`).join(' ')
  const final = points[points.length - 1].pnl
  const colour = final >= 0 ? '#1F7A43' : '#BE3A2B'
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-24">
      <line x1={pad} x2={W - pad} y1={zeroY} y2={zeroY} stroke="#D9CDAC" strokeDasharray="3 3" />
      <path d={path} stroke={colour} strokeWidth={2} fill="none" />
      {points.map((p, i) => (
        <g key={i}>
          <circle cx={x(i)} cy={y(p.pnl)} r={3} fill={colour} />
          <text x={x(i)} y={H - 2} textAnchor="middle" fontSize="10" fill="#7A8699" fontFamily="monospace">{p.label}</text>
        </g>
      ))}
    </svg>
  )
}
