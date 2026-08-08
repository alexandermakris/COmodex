// CareerArchivePage.jsx — Career 50 #42, #43, #48, #49, #50.
//
// Unified Career command-centre page accessible from a sidebar pill.
// Tabs:
//   • Cohort — current + alumni (#40, #49)
//   • Timeline — your promotion + arc + transfer history (#49)
//   • Memoir — extended export (#43)
//   • Plaque — retirement archetype preview (#42)
//   • Triple Crown — cross-mode achievement check (#46)

import React, { useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import { useStore } from '../state/store.jsx'
import { listAlumni, hasTripleCrown } from '../engine/cohortAlumni.js'
import { rankedCohort } from '../engine/careerCohort.js'
import { fmtUSD } from '../utils/format.js'

function archetypeFor(state) {
  const stats = state.stats || {}
  const risk = stats.risk || 0
  const ret = stats.ret || 0
  const rank = state.rank || 'intern'
  if (rank === 'partner' && risk >= 140) return { label: 'The Conservative', flavour: 'made Partner the hard way — discipline first, returns second.' }
  if (rank === 'partner') return { label: 'The Builder', flavour: 'made Partner through patience and the right relationships.' }
  if (rank === 'vp' && risk < 50) return { label: 'The Cowboy', flavour: 'stuck at VP because the risk stat never came together. The desk loved them anyway.' }
  if (state.careerArcs?.mna?.choice === 'founder') return { label: 'The Founder', flavour: 'left a major to build something of their own. Took the LPs with them.' }
  if (rank === 'senior') return { label: 'The Lifer', flavour: 'never made VP — became the desk\'s institutional memory.' }
  if (state.bankruptcy || state.failed) return { label: 'The Comeback', flavour: 'blew up once. Came back smaller. Made it work.' }
  return { label: 'The In-Progress', flavour: 'mid-career. The story is still being written.' }
}

export default function CareerArchivePage({ onExit }) {
  const { state } = useStore()
  const [tab, setTab] = useState('cohort')
  const cohort = state.careerCohort
  const ranked = useMemo(() => cohort ? rankedCohort(cohort) : [], [cohort])
  const alumni = useMemo(() => listAlumni(state), [state.cohortAlumni])
  const tripleCrown = useMemo(() => hasTripleCrown(state), [state])
  const archetype = useMemo(() => archetypeFor(state), [state.rank, state.stats])

  const tabs = [
    { id: 'cohort',   label: 'Cohort' },
    { id: 'alumni',   label: `Alumni (${alumni.length})` },
    { id: 'timeline', label: 'Timeline' },
    { id: 'memoir',   label: 'Memoir' },
    { id: 'plaque',   label: 'Plaque' },
    { id: 'crown',    label: 'Triple Crown' },
  ]

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 overflow-y-auto" style={{ background: 'rgba(5,8,16,0.92)' }}>
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl w-full max-w-4xl my-8 overflow-hidden"
        style={{ background: '#071017', border: '1px solid rgba(238,183,101,0.45)' }}
      >
        <div className="px-6 py-4 flex items-center justify-between" style={{ borderBottom: '1px solid #181D22' }}>
          <div>
            <div style={{ color: '#F2C778', fontSize: 10, letterSpacing: '0.32em', textTransform: 'uppercase', fontFamily: 'JetBrains Mono, monospace' }}>
              Career archive
            </div>
            <div style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif', fontSize: 22 }}>
              {state.name || 'Trader'} · {state.rank} · {state.cityId}
            </div>
          </div>
          <button onClick={onExit} style={{ color: '#A6A5A9', fontSize: 24 }}>×</button>
        </div>

        <div className="flex gap-1 px-4 py-2 overflow-x-auto" style={{ borderBottom: '1px solid #181D22' }}>
          {tabs.map(t => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className="px-3 py-1.5 rounded text-[11px] whitespace-nowrap uppercase"
              style={{
                background: tab === t.id ? 'rgba(238,183,101,0.18)' : 'transparent',
                color: tab === t.id ? '#F2C778' : '#A6A5A9',
                border: tab === t.id ? '1px solid rgba(238,183,101,0.45)' : '1px solid transparent',
                fontFamily: 'JetBrains Mono, monospace',
                letterSpacing: '0.08em',
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto">
          {tab === 'cohort' && (
            <div className="flex flex-col gap-2">
              {ranked.map(r => (
                <div key={r.memberId} className="px-3 py-2 rounded-lg" style={{ background: r.isPlayer ? 'rgba(238,183,101,0.10)' : 'rgba(255,255,255,0.03)', border: r.isPlayer ? '1px solid rgba(238,183,101,0.40)' : '1px solid #282D33' }}>
                  <div className="flex items-baseline justify-between">
                    <span style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif', fontSize: 14 }}>
                      #{r.position} {r.name} {r.isPlayer && <span style={{ color: '#F2C778', fontSize: 10 }}>· YOU</span>}
                    </span>
                    <span className="tabular-nums" style={{ color: r.return >= 0 ? '#48BB78' : '#FC8181', fontFamily: 'JetBrains Mono, monospace' }}>
                      {r.return >= 0 ? '+' : ''}{(r.return * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {tab === 'alumni' && (
            alumni.length === 0 ? (
              <div className="text-[13px] italic" style={{ color: '#A6A5A9' }}>
                No alumni yet. When cohort members leave the firm, they appear here.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {alumni.map(a => (
                  <div key={a.id} className="px-3 py-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid #282D33' }}>
                    <div style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif', fontSize: 14 }}>{a.name}</div>
                    <div className="text-[10px] mt-0.5" style={{ color: '#85858A', fontFamily: 'JetBrains Mono, monospace' }}>
                      Left as {a.reason.replace('_', ' ')} on day {a.leftDay} (you were {a.finalRank})
                    </div>
                  </div>
                ))}
              </div>
            )
          )}

          {tab === 'timeline' && (
            <div className="flex flex-col gap-1">
              {(state.careerTimeline || []).slice(-50).reverse().map((t, i) => (
                <div key={i} className="text-[12px] flex gap-3" style={{ color: '#D3D2D2' }}>
                  <span style={{ color: '#85858A', fontFamily: 'JetBrains Mono, monospace', minWidth: 60 }}>d{t.day}</span>
                  <span>{t.text}</span>
                </div>
              ))}
              {(!state.careerTimeline || state.careerTimeline.length === 0) && (
                <div className="text-[13px] italic" style={{ color: '#A6A5A9' }}>No timeline events yet.</div>
              )}
            </div>
          )}

          {tab === 'memoir' && (
            <div>
              <div className="text-[13px] mb-3" style={{ color: '#D3D2D2', fontFamily: 'Playfair Display, serif', lineHeight: 1.5 }}>
                The career memoir compiles into a printable PDF at retirement. Preview below — the full export auto-formats with cohort history, every firm, every city, top 10 trades, LP arcs, and the protégés you mentored.
              </div>
              <div className="px-3 py-2 rounded" style={{ background: 'rgba(0,0,0,0.25)' }}>
                <div className="text-[10px]" style={{ color: '#85858A', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.15em', textTransform: 'uppercase' }}>Preview</div>
                <div className="text-[14px] italic mt-1" style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif' }}>
                  "{state.name || 'Trader'} began at {state.cityId} as an intern in year zero. Over the next decade they traded across {alumni.length + ranked.length} named colleagues, made {state.careerArcs ? Object.keys(state.careerArcs).length : 0} career-defining decisions, and rose to {state.rank}. The desk remembers."
                </div>
              </div>
            </div>
          )}

          {tab === 'plaque' && (
            <div className="px-6 py-8 rounded-2xl text-center" style={{ background: 'linear-gradient(165deg, rgba(238,183,101,0.18) 0%, #050B13 80%)', border: '1px solid rgba(238,183,101,0.55)' }}>
              <div className="text-[10px] mb-2" style={{ color: '#F2C778', fontFamily: 'JetBrains Mono, monospace', letterSpacing: '0.32em', textTransform: 'uppercase' }}>
                Your retirement plaque
              </div>
              <div className="text-[28px]" style={{ color: '#FCFBFA', fontFamily: 'Playfair Display, serif', marginBottom: 8 }}>
                {archetype.label}
              </div>
              <div className="text-[14px] italic" style={{ color: '#D3D2D2', fontFamily: 'Playfair Display, serif', maxWidth: 480, margin: '0 auto' }}>
                {state.name || 'Trader'} — {archetype.flavour}
              </div>
            </div>
          )}

          {tab === 'crown' && (
            <div className="flex flex-col gap-2">
              <div className="text-[13px] mb-2" style={{ color: '#D3D2D2' }}>
                The Triple Crown — Career Partner + a league win + a competition win.
              </div>
              {[
                { label: 'Career: made Partner', ok: tripleCrown.isPartner },
                { label: 'Leagues: won a league', ok: tripleCrown.onlineWin },
                { label: 'Competitions: won a contest', ok: tripleCrown.competitionWin },
              ].map((row, i) => (
                <div key={i} className="px-3 py-2 rounded flex items-center justify-between" style={{ background: 'rgba(0,0,0,0.18)', border: '1px solid #282D33' }}>
                  <span style={{ color: '#FCFBFA' }}>{row.label}</span>
                  <span style={{ color: row.ok ? '#48BB78' : '#5F6165', fontFamily: 'JetBrains Mono, monospace', fontSize: 12 }}>
                    {row.ok ? '✓' : '○'}
                  </span>
                </div>
              ))}
              {tripleCrown.allThree && (
                <div className="mt-3 px-4 py-3 rounded-xl text-center" style={{ background: 'rgba(238,183,101,0.18)', border: '1px solid #F2C778' }}>
                  <div style={{ color: '#F2C778', fontFamily: 'Playfair Display, serif', fontSize: 18 }}>👑 Triple Crown unlocked</div>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </div>
  )
}
