// CareerMarketPage.jsx — GLOBAL CAREER MARKET (route 'careers').
//
// The FIFA transfer screen for a trading career: every firm in the world
// ranked by how well you fit it, filterable by region and focus, with a
// firm profile and a real application flow behind it.
//
//   market   ranked table + detail panel (fit ring, hiring, track/apply)
//   profile  the firm's dossier: about, stats, open roles, recruiter note
//   apply    role select → submit → live pipeline
//
// Everything is live: fit moves with your rank, P&L, risk and traded
// markets (engine/careerMarket.js); hiring is rolled per firm per quarter;
// applications persist in the save and advance a stage at a time in the
// day step. No firm here is real — the roster is the game's own 24 houses,
// each with a designed wordmark, so nothing trademarked ships.

import React, { useMemo, useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { COMMODITIES } from '../../engine/commodities.js'
import { rankById } from '../../engine/ranks.js'
import { riskUsage } from '../../engine/compliance.js'
import {
  careerMarketRows, rolesFor, fitMeta, fitRing, applicationFor,
  REGIONS, FOCUS_BUCKETS, STAGES, cityLabel,
} from '../../engine/careerMarket.js'
import { SERIF, SANS, INK, careerDate, eraBaseYear } from './CareerShell.jsx'
import { sfx } from '../../utils/sound.js'

const MONO = "'JetBrains Mono', 'SF Mono', monospace"
const GOLD = '#C9A063', GOLD_B = '#E4C078', GREEN = '#5FA96B', RED = '#D9403D'
const TITLE = '#D9B87C', TXT = '#EDE8DE', BODY = '#B4B4B2', DIM = '#8E8B86', FAINT = '#6E6B66'
const EDGE = '#3A3226', EDGE2 = '#2E2921'

// Commodity dot colours (the design's palette, keyed to the engine's ids).
const CCOL = {
  CRUDE: '#F59E0B', BRENT: '#F59E0B', NATGAS: '#60A5FA', GOLD: '#FACC15',
  SILVER: '#C0C4CC', COPPER: '#EA580C', WHEAT: '#22C55E', CORN: '#A3E635',
  SOYBEAN: '#84CC16', COFFEE: '#9A6B4F', COCOA: '#8B5E3C', SUGAR: '#E7E2D6',
  GASOLINE: '#FB923C', HEATOIL: '#F87171', POWER: '#FDE047', NICKEL: '#94A3B8',
  ZINC: '#A8B3C4', ALUMINIUM: '#B9C2CE', PLATINUM: '#CBD5E1', URANIUM: '#7DD3A0',
}
const dot = (id) => CCOL[id] || COMMODITIES[id]?.colour || GOLD

// Designed wordmarks — glyph box + styled text, zero image assets.
// (The handoff's logo PNGs are real trademarks and are deliberately not used.)
const LOGOS = {
  alphaGrain: { g: 'AG', bg: '#8A6A38', fg: '#0B0A09', rad: '0', font: SERIF, w: 600, ls: '0.06em', text: 'Alpha Grain' },
  eastStrait: { g: 'ES', bg: '#1E6E5C', fg: '#EAF4EF', rad: '50%', font: SANS, w: 700, ls: '0.01em', text: 'East Strait' },
  sterling: { g: '', font: SERIF, w: 600, ls: '0.22em', text: 'STERLING' },
  emiratesRaw: { g: 'ER', bg: '#8A6A38', fg: '#0B0A09', rad: '0', font: SANS, w: 600, ls: '0.02em', col: GOLD_B, text: 'emirates raw' },
  ranchland: { g: '▲', bg: '#7A3B2E', fg: '#F5E9E0', rad: '0', font: SANS, w: 800, ls: '0.06em', text: 'RANCHLAND' },
  voss: { g: 'V', bg: 'transparent', fg: GOLD, rad: '0', gBorder: `1px solid ${GOLD}`, font: MONO, w: 600, ls: '0.3em', text: 'VOSS' },
  rashid: { g: 'R', bg: '#B08A4F', fg: '#0B0A09', rad: '50%', font: SERIF, w: 600, it: 'italic', ls: '0.02em', text: 'Rashid B&C' },
  tan: { g: 't', bg: '#B45A28', fg: '#FBEFE6', rad: '50%', font: SANS, w: 700, ls: '0', text: 'tan energy' },
  hartwell: { g: '', font: SERIF, w: 600, it: 'italic', ls: '0.02em', text: 'Hartwell' },
  reyes: { g: 'RE', bg: '#3E6E48', fg: '#E8F2EA', rad: '0', font: SANS, w: 800, ls: '0.05em', text: 'REYES' },
  gulfMeridian: { g: '◆', bg: 'transparent', fg: GOLD_B, rad: '0', font: SANS, w: 600, ls: '0.14em', col: GOLD_B, text: 'GULF MERIDIAN' },
  mercurix: { g: 'MX', bg: '#EDE8DE', fg: '#0B0A09', rad: '0', font: SANS, w: 700, ls: '0.01em', text: 'Mercurix' },
  vitora: { g: '●', bg: GOLD, fg: '#0B0A09', rad: '0', font: SANS, w: 900, it: 'italic', ls: '0.01em', text: 'VITORA' },
  trafiyoura: { g: 'TY', bg: 'transparent', fg: GOLD, rad: '50%', gBorder: `1px solid ${GOLD}`, font: SANS, w: 500, ls: '0.2em', text: 'TRAFIYOURA' },
  prairie: { g: '⌇', bg: '#6E7A3B', fg: '#F2F5E6', rad: '0', font: SANS, w: 700, ls: '0.08em', text: 'PRAIRIE' },
  halloran: { g: 'H', bg: 'transparent', fg: '#C0C4CC', rad: '50%', gBorder: '1px solid #C0C4CC', font: SERIF, w: 600, ls: '0.04em', text: 'Halloran' },
  bedrock: { g: '■', bg: '#4A4A46', fg: '#EDE8DE', rad: '0', font: SANS, w: 800, ls: '0.1em', text: 'BEDROCK' },
  schreiber: { g: 'S', bg: '#2C4A6E', fg: '#E3ECF5', rad: '0', font: SERIF, w: 600, ls: '0.03em', text: 'Schreiber' },
  jadeRiver: { g: '≋', bg: '#1E6E5C', fg: '#EAF4EF', rad: '0', font: SANS, w: 600, ls: '0.1em', text: 'JADE RIVER' },
  wei: { g: 'W', bg: '#8C3A3A', fg: '#F7E9E9', rad: '50%', font: SANS, w: 700, ls: '0.02em', text: 'Wei Commodities' },
  pampas: { g: '◇', bg: 'transparent', fg: '#A3E635', rad: '0', gBorder: '1px solid #6E7A3B', font: SANS, w: 600, ls: '0.12em', text: 'PAMPAS' },
  costa: { g: 'C', bg: '#9A6B4F', fg: '#F5EDE6', rad: '50%', font: SERIF, w: 600, it: 'italic', ls: '0.02em', text: 'Costa' },
  delta: { g: 'Δ', bg: 'transparent', fg: GOLD, rad: '0', gBorder: `1px solid ${GOLD}`, font: SANS, w: 600, ls: '0.16em', text: 'DELTA' },
  adebayo: { g: 'A', bg: '#7A6A2E', fg: '#F5F0DC', rad: '0', font: SERIF, w: 600, ls: '0.04em', text: 'Adebayo & Co' },
}

function Wordmark({ id, name, big }) {
  const l = LOGOS[id]
  if (!l) return <span style={{ fontFamily: SERIF, fontSize: big ? 22 : 15, color: TXT }}>{name}</span>
  const box = big ? 38 : 26
  return (
    <span className="flex items-center" style={{ gap: big ? 12 : 10, minWidth: 0 }}>
      {l.g && (
        <span className="flex items-center justify-center" style={{ width: box, height: box, flexShrink: 0,
          background: l.bg, color: l.fg, borderRadius: l.rad, border: l.gBorder || 'none',
          fontFamily: SANS, fontSize: big ? 13 : 10, fontWeight: 800 }}>{l.g}</span>
      )}
      <span style={{ fontFamily: l.font, fontWeight: l.w, fontStyle: l.it || 'normal',
        letterSpacing: l.ls, color: l.col || TXT, fontSize: big ? 23 : 15,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{l.text}</span>
    </span>
  )
}

function chipStyle(active, pad) {
  return {
    fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.04em',
    padding: pad || '7px 16px', border: `1px solid ${active ? GOLD : EDGE}`,
    background: active ? GOLD : 'transparent', color: active ? '#0B0A09' : DIM, cursor: 'pointer',
  }
}
const kicker = { fontSize: 9, fontWeight: 700, letterSpacing: '0.2em', color: GOLD }

function FitRing({ fit, size, inner, font }) {
  return (
    <span className="flex items-center justify-center rounded-full" style={{ width: size, height: size,
      background: fitRing(fit), flexShrink: 0 }}>
      <span className="flex items-center justify-center rounded-full" style={{ width: inner, height: inner,
        background: '#0E0C0A', fontFamily: MONO, fontSize: font, color: TXT }}>{fit}</span>
    </span>
  )
}

function MarketChips({ ids }) {
  return (
    <div className="flex flex-wrap" style={{ gap: 6 }}>
      {ids.map(c => (
        <span key={c} className="flex items-center" style={{ gap: 6, fontFamily: MONO, fontSize: 9,
          padding: '4px 9px', border: `1px solid ${EDGE}`, color: BODY, letterSpacing: '0.08em' }}>
          <span className="rounded-full" style={{ width: 6, height: 6, background: dot(c) }} />
          {(COMMODITIES[c]?.name || c).toUpperCase()}
        </span>
      ))}
    </div>
  )
}

export default function CareerMarketPage({ onNav }) {
  const { state, dispatch } = useStore()
  const [tab, setTab] = useState('OPEN ROLES')
  const [region, setRegion] = useState('All')
  const [focus, setFocus] = useState('All')
  const [sel, setSel] = useState(null)
  const [view, setView] = useState('market')
  const [selRole, setSelRole] = useState(0)

  const rows = useMemo(() => careerMarketRows(state), [state])
  const following = state.followedFirms || []
  const apps = state.applications || []

  const list = rows
    .filter(r => region === 'All' || r.region === region)
    .filter(r => focus === 'All' || r.focus === focus)
    .filter(r => tab === 'ALL FIRMS WORLDWIDE' ? true
      : tab === 'FOLLOWING' ? following.includes(r.id)
        : tab === 'SUGGESTIONS' ? r.fit >= 70
          : (r.hiring.level === 2 || r.isHome))

  const d = rows.find(r => r.id === sel) || list[0] || rows[0]
  const roles = d ? rolesFor(state, d.firm) : []
  const app = d ? applicationFor(state, d.id) : null
  const live = app && !app.rejected
  const [fitLabel, fitCol] = d ? fitMeta(d.fit) : ['—', DIM]
  const isFollowed = d && following.includes(d.id)

  const interviews = apps.filter(a => !a.rejected && a.stage >= 2).length
  const stats = [
    { v: apps.filter(a => !a.rejected).length, k: 'APPLIED' },
    { v: interviews, k: 'INTERVIEWS' },
    { v: following.length, k: 'FOLLOWING' },
    { v: rows.length, k: 'FIRMS' },
  ]

  const rank = rankById(state.rank)
  const closed = state.closedTrades || []
  const wins = closed.filter(t => (t.pnl || 0) > 0).length
  const grade = closed.length < 3 ? '—'
    : wins / closed.length >= 0.6 ? 'A' : wins / closed.length >= 0.45 ? 'B+' : wins / closed.length >= 0.3 ? 'B' : 'C'
  const { pct: riskPct } = riskUsage(state)
  const profileStrip = [
    { k: 'RANK', v: (rank?.label || '—').toUpperCase() },
    { k: 'MARKET GRADE', v: grade },
    { k: 'SEASON', v: `YR ${Math.floor((state.dayIndex || 0) / 365) + 1}` },
    { k: 'RISK RECORD', v: state.crisisMode ? 'FLAGGED' : riskPct >= 85 ? 'HEAVY' : 'CLEAN' },
  ]

  const submit = () => {
    const role = roles[selRole] || roles[0]
    if (!role || !d) return
    sfx.click()
    dispatch({ type: 'SUBMIT_APPLICATION',
      payload: { firmId: d.id, roleId: role.id, roleTitle: role.title, rankId: role.rankId } })
  }

  const note = !d ? '' : d.fit >= 85
    ? 'Your profile matches this desk’s intake. Interest is mutual — apply before the window closes.'
    : d.fit >= 60 ? 'A solid match on paper. A strong numeracy score would move you up their list.'
      : d.hiring.level === 0 ? 'No intake this window. Track the firm — doors here open without warning.'
        : 'A reach at your current rank. Applying is free; rejections are not held against you.';

  // ── the overlay sub-pages ──
  const overlay = view !== 'market' && d && (
    <div className="absolute inset-0 overflow-y-auto" style={{ zIndex: 5, padding: '24px 32px',
      background: 'linear-gradient(180deg,#0E0C0A,#0B0A09)' }}>
      <div className="flex justify-between items-center">
        <button onClick={() => { sfx.click(); setView(view === 'apply' ? 'profile' : 'market') }}
          style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: DIM,
            background: 'transparent', border: 'none', cursor: 'pointer', padding: 0 }}>
          ← {view === 'apply' ? `${d.name.toUpperCase()} · PROFILE` : 'GLOBAL CAREER MARKET'}
        </button>
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.24em', color: FAINT }}>
          CAREER · {d.name.toUpperCase()} · {view === 'apply' ? 'APPLICATION' : 'FIRM PROFILE'}
        </span>
      </div>

      <div className="flex items-center" style={{ gap: 18, marginTop: 20 }}>
        <Wordmark id={d.id} name={d.name} big />
        <div>
          <div style={{ fontFamily: SERIF, fontSize: 26, fontWeight: 600, color: TXT }}>{d.name}</div>
          <div style={{ fontSize: 11, color: DIM, marginTop: 4 }}>{d.country} · {d.hq}</div>
        </div>
        <div className="flex items-center" style={{ marginLeft: 'auto', gap: 12 }}>
          <FitRing fit={d.fit} size={44} inner={33} font={12} />
          <span style={{ fontSize: 11, color: BODY }}>{fitLabel} Fit</span>
        </div>
      </div>

      {view === 'profile' && (
        <div className="grid" style={{ gridTemplateColumns: '1fr 320px', gap: 26, marginTop: 22 }}>
          <div>
            <div style={kicker}>ABOUT</div>
            <div style={{ fontSize: 13, color: BODY, lineHeight: 1.75, marginTop: 10, maxWidth: 640 }}>
              {d.firm.description} {d.firm.culture}
            </div>
            <div className="flex" style={{ border: `1px solid ${EDGE2}`, marginTop: 18 }}>
              {[['TIER', '★'.repeat(d.firm.prestige || 1)],
                ['ENTRY RANK', (rankById(d.firm.entryMinRank)?.label || '—').toUpperCase()],
                ['DESK', d.firm.specialtyLabel || '—'],
                ['PAY INDEX', `${Math.round((d.firm.salaryMult || 1) * 100)}%`],
                ['BOOK INDEX', `${Math.round((d.firm.bookMult || 1) * 100)}%`]].map(([k, v]) => (
                  <div key={k} style={{ flex: 1, padding: '14px 18px', borderLeft: `1px solid ${EDGE2}` }}>
                    <div style={{ fontSize: 8, fontWeight: 700, letterSpacing: '0.18em', color: FAINT }}>{k}</div>
                    <div style={{ fontFamily: SERIF, fontSize: 17, color: TXT, marginTop: 5,
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{v}</div>
                  </div>
                ))}
            </div>
            <div style={{ ...kicker, marginTop: 22 }}>OPEN ROLES · {roles.length}</div>
            <div className="flex flex-col" style={{ gap: 8, marginTop: 10 }}>
              {roles.map((r, i) => (
                <div key={r.id} className="flex items-center"
                  style={{ gap: 16, border: `1px solid ${EDGE2}`, padding: '14px 18px' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 600, color: TXT }}>{r.title}</div>
                    <div style={{ fontSize: 9, color: FAINT, marginTop: 4, letterSpacing: '0.08em' }}>{r.req}</div>
                  </div>
                  <div style={{ fontFamily: MONO, fontSize: 11, color: GOLD_B }}>{r.comp}</div>
                  <button onClick={() => { sfx.click(); setSelRole(i); setView('apply') }}
                    disabled={!!live}
                    style={{ padding: '9px 18px', cursor: live ? 'default' : 'pointer',
                      border: `1px solid ${live ? EDGE2 : GOLD}`,
                      background: live ? 'transparent' : 'rgba(201,160,99,0.1)',
                      color: live ? FAINT : GOLD_B, fontSize: 9, fontWeight: 700, letterSpacing: '0.18em' }}>
                    {live ? 'LIVE' : 'APPLY'}
                  </button>
                </div>
              ))}
              {!roles.length && (
                <div style={{ fontSize: 12, color: DIM, border: `1px solid ${EDGE2}`, padding: '16px 18px' }}>
                  No seats open this window.
                </div>
              )}
            </div>
          </div>
          <div style={{ border: `1px solid ${EDGE2}`, padding: '18px 20px', alignSelf: 'start' }}>
            <div style={kicker}>CORE MARKETS</div>
            <div style={{ marginTop: 10 }}><MarketChips ids={d.firm.commodityPool?.slice(0, 6) || []} /></div>
            <div style={{ ...kicker, marginTop: 18 }}>HIRING STATUS</div>
            <div className="flex items-center" style={{ gap: 8, marginTop: 9 }}>
              <span className="rounded-full" style={{ width: 8, height: 8, background: d.hiring.colour }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: d.hiring.colour }}>
                {d.hiring.label}</span>
            </div>
            <div style={{ fontSize: 10, color: FAINT, marginTop: 3, marginLeft: 16 }}>{d.hiring.sub}</div>
            <div style={{ ...kicker, marginTop: 18 }}>RECRUITER NOTE</div>
            <div style={{ fontSize: 11, color: DIM, lineHeight: 1.7, marginTop: 9 }}>{note}</div>
            <div style={{ ...kicker, marginTop: 18 }}>DESK HEAD</div>
            <div style={{ fontSize: 11, color: BODY, marginTop: 8 }}>{d.firm.md}</div>
          </div>
        </div>
      )}

      {view === 'apply' && (
        <div style={{ maxWidth: 760 }}>
          {!live ? (
            <>
              <div style={{ ...kicker, marginTop: 24 }}>SELECT ROLE</div>
              <div className="flex flex-col" style={{ gap: 8, marginTop: 10 }}>
                {roles.map((r, i) => (
                  <button key={r.id} onClick={() => { sfx.click(); setSelRole(i) }}
                    className="flex items-center text-left w-full"
                    style={{ gap: 16, padding: '14px 18px', cursor: 'pointer',
                      border: `1px solid ${i === selRole ? GOLD : EDGE2}`,
                      background: i === selRole ? 'rgba(201,160,99,0.07)' : 'transparent' }}>
                    <span style={{ fontSize: 13, color: i === selRole ? GOLD_B : FAINT }}>
                      {i === selRole ? '●' : '○'}</span>
                    <span style={{ flex: 1 }}>
                      <span className="block" style={{ fontSize: 13, fontWeight: 600, color: TXT }}>{r.title}</span>
                      <span className="block" style={{ fontSize: 9, color: FAINT, marginTop: 4,
                        letterSpacing: '0.08em' }}>{r.req}</span>
                    </span>
                    <span style={{ fontFamily: MONO, fontSize: 11, color: GOLD_B }}>{r.comp}</span>
                  </button>
                ))}
              </div>
              <div style={{ ...kicker, marginTop: 22 }}>YOUR PROFILE · ATTACHED</div>
              <div className="flex" style={{ border: `1px solid ${EDGE2}`, marginTop: 10 }}>
                {profileStrip.map(s => (
                  <div key={s.k} style={{ flex: 1, padding: '12px 18px', borderLeft: `1px solid ${EDGE2}` }}>
                    <div style={{ fontSize: 8, fontWeight: 700, letterSpacing: '0.18em', color: FAINT }}>{s.k}</div>
                    <div style={{ fontFamily: MONO, fontSize: 13, color: TXT, marginTop: 5 }}>{s.v}</div>
                  </div>
                ))}
              </div>
              <button onClick={submit} disabled={!roles.length}
                style={{ marginTop: 22, padding: '14px 60px', cursor: roles.length ? 'pointer' : 'default',
                  border: 'none', background: roles.length ? `linear-gradient(90deg,${GOLD},${GOLD_B})` : EDGE2,
                  color: roles.length ? '#0B0A09' : FAINT, fontSize: 11, fontWeight: 700, letterSpacing: '0.24em' }}>
                SUBMIT APPLICATION →
              </button>
              <div style={{ fontSize: 9, letterSpacing: '0.12em', color: FAINT, marginTop: 10 }}>
                APPLICATIONS ARE VISIBLE TO YOUR CURRENT MD.
              </div>
            </>
          ) : (
            <>
              <div className="flex items-center" style={{ gap: 14, marginTop: 24, padding: '16px 20px',
                border: `1px solid ${GREEN}`, background: 'rgba(95,169,107,0.08)' }}>
                <span className="flex items-center justify-center rounded-full"
                  style={{ width: 26, height: 26, border: `1px solid ${GREEN}`, color: GREEN, fontSize: 12 }}>✓</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.14em', color: GREEN }}>
                    APPLICATION SUBMITTED</div>
                  <div style={{ fontSize: 11, color: BODY, marginTop: 3 }}>{app.roleTitle}</div>
                </div>
              </div>
              <div style={{ ...kicker, marginTop: 24 }}>PROCESS</div>
              <div className="flex items-center" style={{ marginTop: 14 }}>
                {STAGES.map((label, i) => {
                  // stage N = N gates cleared, so stage 0 already means the
                  // application itself is in and the numeracy test is next.
                  const done = i <= app.stage, now = i === app.stage + 1
                  const col = done ? GREEN : now ? GOLD_B : FAINT
                  return (
                    <div key={label} className="flex items-center" style={{ flex: i < 3 ? 1 : '0 0 auto' }}>
                      <div className="flex flex-col items-center" style={{ gap: 7, flexShrink: 0 }}>
                        <span className="flex items-center justify-center rounded-full"
                          style={{ width: 24, height: 24, border: `1px solid ${done ? GREEN : now ? GOLD_B : EDGE}`,
                            fontFamily: MONO, fontSize: 10, color: col }}>
                          {done ? '✓' : i + 1}
                        </span>
                        <span style={{ fontSize: 8, fontWeight: 700, letterSpacing: '0.12em', color: col,
                          whiteSpace: 'nowrap' }}>{label}</span>
                      </div>
                      {i < 3 && <span style={{ flex: 1, height: 1, background: done ? GREEN : EDGE2,
                        margin: '0 8px 18px' }} />}
                    </div>
                  )
                })}
              </div>
              <div style={{ fontSize: 11, color: DIM, lineHeight: 1.7, marginTop: 18 }}>
                {app.stage >= 3
                  ? 'They have made their decision. Watch your inbox — the offer letter lands there.'
                  : `Next step ${app.nextDay != null ? `on ${careerDate(state, app.nextDay)}` : 'shortly'}. `
                    + 'Your current MD has been notified — expect a conversation on the floor.'}
              </div>
              <button onClick={() => { sfx.click(); setView('market') }}
                style={{ marginTop: 22, padding: '12px 40px', cursor: 'pointer', border: `1px solid ${EDGE}`,
                  background: 'transparent', color: BODY, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em' }}>
                BACK TO CAREER MARKET
              </button>
            </>
          )}
        </div>
      )}
    </div>
  )

  return (
    <div className="absolute" style={{ left: 62, right: 62, top: 232, bottom: -24,
      border: `1px solid ${EDGE}`, background: 'linear-gradient(180deg,#0E0C0A,#0B0A09)',
      padding: '22px 26px', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>

      {/* ── title row ── */}
      <div className="flex justify-between items-start" style={{ flexShrink: 0 }}>
        <div>
          <div style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 600, letterSpacing: '0.06em', color: TITLE }}>
            GLOBAL CAREER MARKET
          </div>
          <div style={{ fontSize: 12, color: DIM, marginTop: 5 }}>
            Explore open roles or browse firms worldwide. Track your targets and apply when the right one opens.
          </div>
        </div>
        <div className="flex" style={{ border: `1px solid ${EDGE2}` }}>
          {stats.map(s => (
            <div key={s.k} style={{ padding: '10px 24px', textAlign: 'center', borderLeft: `1px solid ${EDGE2}` }}>
              <div style={{ fontFamily: SERIF, fontSize: 22, color: GOLD_B, lineHeight: 1 }}>{s.v}</div>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', color: DIM, marginTop: 5 }}>{s.k}</div>
            </div>
          ))}
        </div>
      </div>

      {/* ── tabs ── */}
      <div className="flex" style={{ gap: 8, marginTop: 16, flexShrink: 0 }}>
        {['OPEN ROLES', 'ALL FIRMS WORLDWIDE', 'FOLLOWING', 'SUGGESTIONS'].map(t => (
          <button key={t} onClick={() => { sfx.click(); setTab(t) }} style={chipStyle(tab === t, '9px 20px')}>{t}</button>
        ))}
      </div>

      {/* ── filters ── */}
      <div className="flex justify-between items-center" style={{ marginTop: 14, paddingBottom: 12,
        borderBottom: '1px solid rgba(255,255,255,0.07)', flexShrink: 0 }}>
        <div className="flex items-center" style={{ gap: 8 }}>
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: DIM, marginRight: 4 }}>REGION</span>
          {REGIONS.map(r => (
            <button key={r} onClick={() => { sfx.click(); setRegion(r) }} style={chipStyle(region === r, '6px 13px')}>{r}</button>
          ))}
          <span style={{ width: 1, height: 22, background: EDGE2, margin: '0 8px' }} />
          <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.2em', color: DIM, marginRight: 4 }}>FOCUS</span>
          {FOCUS_BUCKETS.map(f => (
            <button key={f} onClick={() => { sfx.click(); setFocus(f) }} style={chipStyle(focus === f, '6px 13px')}>{f}</button>
          ))}
        </div>
        <span style={{ fontSize: 10, fontWeight: 600, letterSpacing: '0.16em', color: FAINT }}>
          {list.length} {list.length === 1 ? 'FIRM' : 'FIRMS'}
        </span>
      </div>

      {/* ── table + detail ── */}
      <div className="grid" style={{ flex: 1, gridTemplateColumns: '1fr 300px', gap: 20, marginTop: 12, minHeight: 0 }}>
        <div className="flex flex-col" style={{ minHeight: 0 }}>
          <div className="grid" style={{ gridTemplateColumns: '52px 1.25fr 0.95fr 1.05fr 1fr 0.8fr', gap: 10,
            padding: '6px 12px', fontSize: 9, fontWeight: 700, letterSpacing: '0.2em', color: GOLD, flexShrink: 0 }}>
            <div>RANK</div><div>FIRM</div><div>REGION / HQ</div><div>CORE MARKETS</div>
            <div>HIRING STATUS</div><div>FIT</div>
          </div>
          <div className="overflow-y-auto" style={{ flex: 1, minHeight: 0 }}>
            {list.map(r => {
              const isSel = r.id === d?.id
              const [rl] = fitMeta(r.fit)
              const rApp = r.application && !r.application.rejected
              return (
                <button key={r.id} onClick={() => { sfx.click(); setSel(r.id) }}
                  className="grid w-full text-left items-center"
                  style={{ gridTemplateColumns: '52px 1.25fr 0.95fr 1.05fr 1fr 0.8fr', gap: 10,
                    padding: '8px 12px', marginBottom: 2, cursor: 'pointer',
                    border: `1px solid ${isSel ? GOLD : 'transparent'}`,
                    background: isSel ? 'rgba(201,160,99,0.07)' : 'rgba(255,255,255,0.012)' }}>
                  <span className="flex items-center" style={{ gap: 8 }}>
                    {isSel && (
                      <span className="flex items-center justify-center rounded-full"
                        style={{ width: 15, height: 15, background: GOLD, color: '#0B0A09', fontSize: 8 }}>▶</span>
                    )}
                    <span style={{ fontFamily: MONO, fontSize: 12, color: BODY }}>{r.rank}</span>
                  </span>
                  <Wordmark id={r.id} name={r.shortName} />
                  <span>
                    <span className="block" style={{ fontSize: 11, color: BODY }}>{r.country}</span>
                    <span className="block" style={{ fontSize: 9, color: FAINT, marginTop: 1 }}>{r.hq}</span>
                  </span>
                  <span className="flex items-center" style={{ gap: 8, minWidth: 0 }}>
                    <span className="flex" style={{ gap: 3, flexShrink: 0 }}>
                      {r.chips.map(c => (
                        <span key={c} className="rounded-full" style={{ width: 7, height: 7, background: dot(c) }} />
                      ))}
                    </span>
                    <span style={{ fontSize: 11, color: BODY, whiteSpace: 'nowrap', overflow: 'hidden',
                      textOverflow: 'ellipsis' }}>{r.markets}</span>
                  </span>
                  <span>
                    <span className="flex items-center" style={{ gap: 7 }}>
                      <span className="rounded-full" style={{ width: 7, height: 7,
                        background: rApp ? GREEN : r.hiring.colour }} />
                      <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.12em',
                        color: rApp ? GREEN : r.hiring.colour }}>
                        {rApp ? 'APPLIED' : r.hiring.label}
                      </span>
                    </span>
                    <span className="block" style={{ fontSize: 9, color: FAINT, marginTop: 2, marginLeft: 14 }}>
                      {rApp ? (STAGES[r.application.stage + 1] || 'DECISION DUE') : r.hiring.sub}
                    </span>
                  </span>
                  <span className="flex items-center" style={{ gap: 9 }}>
                    <FitRing fit={r.fit} size={30} inner={22} font={9} />
                    <span style={{ fontSize: 11, color: BODY }}>{rl}</span>
                  </span>
                </button>
              )
            })}
            {!list.length && (
              <div style={{ fontSize: 12, color: DIM, padding: '18px 12px' }}>
                No firms match these filters this window.
              </div>
            )}
          </div>
        </div>

        {/* ── detail panel ── */}
        {d && (
          <aside className="flex flex-col overflow-y-auto" style={{ border: `1px solid ${GOLD}`,
            background: 'linear-gradient(180deg,#12100C,#0B0A09)', padding: 20 }}>
            <Wordmark id={d.id} name={d.name} big />
            <div style={{ fontSize: 11, color: DIM, marginTop: 8 }}>{d.name}</div>
            <div style={{ marginTop: 10 }}>
              <div style={{ fontSize: 11, color: BODY }}>{d.country}</div>
              <div style={{ fontSize: 9, color: FAINT }}>{d.hq}</div>
            </div>
            <div style={{ fontSize: 11, color: DIM, lineHeight: 1.6, marginTop: 12 }}>{d.firm.description}</div>

            <div style={{ ...kicker, marginTop: 16, borderTop: '1px solid rgba(255,255,255,0.07)',
              paddingTop: 14 }}>CORE MARKETS</div>
            <div style={{ marginTop: 9 }}><MarketChips ids={d.firm.focus || []} /></div>

            <div style={{ ...kicker, marginTop: 16 }}>HIRING STATUS</div>
            <div className="flex items-center" style={{ gap: 8, marginTop: 9 }}>
              <span className="rounded-full" style={{ width: 8, height: 8, background: d.hiring.colour }} />
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: d.hiring.colour }}>
                {d.hiring.label}</span>
            </div>
            <div style={{ fontSize: 10, color: FAINT, marginTop: 3, marginLeft: 16 }}>{d.hiring.sub}</div>

            <div style={{ ...kicker, marginTop: 16 }}>YOUR FIT</div>
            <div className="flex items-center" style={{ gap: 14, marginTop: 10 }}>
              <FitRing fit={d.fit} size={52} inner={40} font={14} />
              <div>
                <div style={{ fontSize: 13, fontWeight: 600, color: fitCol }}>{fitLabel} Fit</div>
                <div className="flex" style={{ gap: 3, marginTop: 7 }}>
                  {Array.from({ length: 10 }, (_, i) => (
                    <span key={i} style={{ width: 9, height: 7,
                      background: i < Math.round(d.fit / 10) ? fitCol : EDGE2 }} />
                  ))}
                </div>
                <div style={{ fontSize: 9, color: FAINT, marginTop: 6 }}>From your rank, record and markets</div>
              </div>
            </div>

            <button onClick={() => { if (!d.isHome && d.hiring.level !== 0) { sfx.click(); setSelRole(0); setView('apply') } }}
              style={{ marginTop: 18, padding: '13px 0', width: '100%',
                cursor: (d.isHome || d.hiring.level === 0) ? 'default' : 'pointer',
                border: d.isHome ? `1px solid ${GOLD}` : d.hiring.level === 0 ? `1px solid ${EDGE2}`
                  : live ? `1px solid ${GREEN}` : 'none',
                background: (d.isHome || d.hiring.level === 0 || live) ? 'transparent'
                  : `linear-gradient(90deg,${GOLD},${GOLD_B})`,
                color: d.isHome ? GOLD : d.hiring.level === 0 ? FAINT : live ? GREEN : '#0B0A09',
                fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.2em' }}>
              {d.isHome ? 'THIS IS YOUR DESK'
                : live ? 'APPLICATION LIVE ✓'
                  : d.hiring.level === 0 ? 'NO OPEN ROLES' : 'APPLY FOR ROLES →'}
            </button>
            <button onClick={() => { sfx.click(); setView('profile') }}
              style={{ marginTop: 9, padding: '12px 0', width: '100%', cursor: 'pointer',
                background: 'transparent', border: `1px solid ${EDGE}`, color: BODY,
                fontSize: 10, fontWeight: 700, letterSpacing: '0.2em' }}>
              VIEW FIRM PROFILE
            </button>
            <button onClick={() => { sfx.click(); dispatch({ type: 'TOGGLE_FOLLOW_FIRM', firmId: d.id }) }}
              style={{ marginTop: 9, padding: '12px 0', width: '100%', cursor: 'pointer',
                background: 'transparent', border: `1px solid ${EDGE}`, color: isFollowed ? GOLD_B : BODY,
                fontSize: 10, fontWeight: 700, letterSpacing: '0.2em' }}>
              {isFollowed ? 'FOLLOWING ★' : 'TRACK FIRM ☆'}
            </button>
          </aside>
        )}
      </div>

      {overlay}
    </div>
  )
}
