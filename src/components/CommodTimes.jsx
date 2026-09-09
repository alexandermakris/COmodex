// CommodTimes — the in-game broadsheet, per the approved handoff design.
//
//   masthead rail (VOL/Nº · BACK ISSUES · city/date · edition kind · close)
//   foil wordmark → double rule → live price ticker
//   DAILY   three columns: index rail | front page lead | your desk slip
//   SUNDAY  one centred column: the essay, then the week in markets
//   archive overlay (back issues) · article modal
//
// Data is the same as it always was — state.commodTimesLog, MARK_READ,
// TOGGLE_BOOKMARK, state.readArticles/readingList — plus the edition system
// in engine/editions.js. The existing Personal Newsfeed relevance scoring
// now drives the desk slip and the BOOK badges instead of just reordering.

import React, { useEffect, useMemo, useState } from 'react'
import { useStore } from '../state/store.jsx'
import { COMMODITIES } from '../engine/commodities.js'
import {
  editionsFor, enrichArticle, deskSlipLine, wireBriefs, SECTION_PAGE, SECTION_COL,
} from '../engine/editions.js'

const SERIF = "'Playfair Display', Georgia, serif"
const BODY_F = "Georgia, 'Times New Roman', serif"
const SANS = "Inter, -apple-system, sans-serif"
const MONO = "'JetBrains Mono', 'SF Mono', monospace"

const GOLD = '#C9A063', GOLD_B = '#E4C078', TITLE = '#D9B87C'
const TXT = '#EDE8DE', BODY = '#B4B4B2', SOFT = '#9A968E', DIM = '#8E8B86'
const FAINT = '#6E6B66', GHOST = '#5A554C'
const EDGE = '#3A3226', EDGE2 = '#2E2921'
const GREEN = '#5FA96B', RED = '#D9403D'

const SECTIONS = ['All', 'Markets', 'Macro', 'Energy', 'Metals', 'Shipping', 'Agri', 'Careers', 'Opinion']

// The engine's own labels say "Yr 2"; the paper prints campaign years.
const realYears = (label = '') => String(label).replace(/(,\s*|\bon Jan \d+, )?\bYr\s*(\d+)/g,
  (m, pre, n) => m.replace(`Yr ${n}`, `${2025 + Number(n)}`))

const readTime = (a) => Math.max(2, Math.round(String(a.body || '').split(/\s+/).length / 110))
const initialsOf = (byline = '') => byline.split(',')[0].split(' ')
  .map(w => w[0]).join('').slice(0, 2).toUpperCase()

const CSS = `
@keyframes ct-foil{0%{background-position:0% 50%;}100%{background-position:100% 50%;}}
@keyframes ct-marquee{0%{transform:translateX(0);}100%{transform:translateX(-50%);}}
@keyframes ct-pulse{0%,100%{opacity:1;}50%{opacity:0.25;}}
@keyframes ct-pagea{from{opacity:0;transform:translateX(26px);}to{opacity:1;transform:none;}}
@keyframes ct-pageb{from{opacity:0;transform:translateX(26px);}to{opacity:1;transform:none;}}
.ct-rail::-webkit-scrollbar{width:6px}
.ct-rail::-webkit-scrollbar-thumb{background:#2E2921}
@media (max-width: 1100px){
  .ct-front{grid-template-columns:1fr !important;}
  .ct-front > div{border:none !important;padding-left:0 !important;padding-right:0 !important;}
  .ct-col2{columns:1 !important;}
}
@media (max-width: 700px){
  .ct-pad{padding-left:18px !important;padding-right:18px !important;}
}
`

const kicker = (extra) => ({ fontFamily: MONO, fontSize: 9, letterSpacing: '0.26em', color: GOLD, ...extra })
const ruleUnder = { paddingBottom: 9, borderBottom: '1px solid rgba(255,255,255,0.09)' }

function Wire({ briefs }) {
  return briefs.map((b, i) => (
    <div key={i} className="flex" style={{ gap: 10, padding: '9px 0',
      borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
      <div style={{ fontFamily: MONO, fontSize: 9, color: FAINT, flexShrink: 0, width: 36, paddingTop: 2 }}>{b.d}</div>
      <div style={{ fontSize: 11.5, color: BODY, lineHeight: 1.55 }}>{realYears(b.txt)}</div>
    </div>
  ))
}

function Art({ src, height, alt }) {
  if (!src) return null
  return (
    <div style={{ position: 'relative', width: '100%', height, border: `1px solid ${EDGE2}`, overflow: 'hidden' }}>
      <img src={src} alt={alt || ''} loading="lazy" draggable="false"
        style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', opacity: 0.92 }} />
    </div>
  )
}

function DropBody({ text, size, colGap, fontSize }) {
  const t = realYears(text || '')
  const cap = t.charAt(0)
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ float: 'left', fontFamily: SERIF, fontSize: size, fontWeight: 700, color: GOLD,
        lineHeight: 0.82, padding: '6px 12px 0 0' }}>{cap}</div>
      <div className="ct-col2" style={{ columns: 2, columnGap: colGap, columnRule: '1px solid rgba(255,255,255,0.09)',
        fontFamily: BODY_F, fontSize, color: BODY, lineHeight: 1.75, whiteSpace: 'pre-line' }}>
        {t.slice(1)}
      </div>
    </div>
  )
}

function PullQuote({ quote, big }) {
  if (!quote) return null
  return (
    <div style={{ clear: 'both', position: 'relative', margin: big ? '30px 130px 0' : '24px 44px 0',
      padding: big ? '16px 40px' : '4px 0 14px',
      borderTop: `1px solid ${GOLD}`, borderBottom: `1px solid ${GOLD}` }}>
      {!big && (
        <div style={{ position: 'absolute', left: -14, top: -8, fontFamily: SERIF, fontSize: 64,
          color: 'rgba(201,160,99,0.35)', lineHeight: 1 }}>&ldquo;</div>
      )}
      <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: big ? 22 : 19, color: TITLE,
        textAlign: 'center', lineHeight: 1.5, padding: big ? 0 : '14px 24px 0' }}>
        &ldquo;{realYears(quote)}&rdquo;
      </div>
    </div>
  )
}

export default function CommodTimes({ onClose }) {
  const { state, dispatch } = useStore()

  const [section, setSection] = useState('All')
  const [view, setView] = useState('ALL')          // ALL | SAVED | UNREAD
  const [search, setSearch] = useState('')
  const [sel, setSel] = useState(null)
  const [editionIdx, setEditionIdx] = useState(0)
  const [archiveOpen, setArchiveOpen] = useState(false)
  const [flip, setFlip] = useState(false)

  const editions = useMemo(() => editionsFor(state), [state])
  const ed = editions[Math.min(editionIdx, Math.max(0, editions.length - 1))] || null

  // Every article the paper has ever printed, enriched with broadsheet furniture.
  const all = useMemo(
    () => (state.commodTimesLog || []).map(a => enrichArticle(a, state))
      .sort((a, b) => (b.day - a.day) || (b.id > a.id ? 1 : -1)),
    [state])

  const readSet = new Set(state.readArticles || [])
  const savedSet = new Set(state.readingList || [])

  // This edition's stories; the archive shows the paper as printed that day.
  const inEdition = useMemo(() => {
    if (!ed) return all
    const ids = new Set(ed.articleIds)
    const today = all.filter(a => ids.has(a.id))
    // The front page carries the day's stories first, then the recent run-up.
    return [...today, ...all.filter(a => !ids.has(a.id) && a.day < ed.day)]
  }, [all, ed])

  const filtered = useMemo(() => inEdition.filter(a => {
    if (section !== 'All' && a.section !== section) return false
    if (view === 'SAVED' && !savedSet.has(a.id)) return false
    if (view === 'UNREAD' && readSet.has(a.id)) return false
    if (search && !`${a.headline} ${a.body}`.toLowerCase().includes(search.toLowerCase())) return false
    return true
  }), [inEdition, section, view, search, state.readingList, state.readArticles])

  const pristine = section === 'All' && view === 'ALL' && !search
  const edLead = ed ? all.find(a => a.id === ed.leadId) : null
  const lead = (pristine && edLead) ? edLead : filtered[0]
  const stories = filtered.filter(a => a.id !== lead?.id).slice(0, 4)
  const bookLinks = inEdition.filter(a => a.forBook).slice(0, 3)

  const open = (a) => {
    setSel(a)
    if (!readSet.has(a.id)) dispatch({ type: 'MARK_READ', id: a.id })
  }
  const toggleSave = (a) => dispatch({ type: 'TOGGLE_BOOKMARK', id: a.id })

  // Live ticker — real prices and real day moves.
  const ticker = useMemo(() => Object.values(COMMODITIES)
    .filter(c => state.prices?.[c.id] != null)
    .slice(0, 14)
    .map(c => {
      const h = (state.history?.priceHistory?.[c.id] || []).map(p => p.price)
      const px = state.prices[c.id]
      const prev = (h[h.length - 1] === px ? h[h.length - 2] : h[h.length - 1]) ?? px
      const chg = prev ? ((px - prev) / prev) * 100 : 0
      return {
        sym: c.symbol,
        px: px >= 1000 ? px.toLocaleString('en-US', { maximumFractionDigits: 2 }) : px.toFixed(2),
        chg: `${chg >= 0 ? '+' : '−'}${Math.abs(chg).toFixed(2)}%`,
        col: chg >= 0 ? GREEN : RED,
      }
    }), [state.prices, state.history])

  const briefs = useMemo(() => wireBriefs(state), [state.eventLog])
  const slip = deskSlipLine(state)
  const isSunday = ed?.kind === 'sunday'
  const pageAnim = `${flip ? 'ct-pagea' : 'ct-pageb'} 0.4s ease both`
  const goSection = (s) => { setSection(s); setFlip(f => !f) }

  useEffect(() => { setSection('All'); setView('ALL'); setSearch('') }, [editionIdx])

  // Sunday's companion piece: the week's markets wrap.
  const sundayLead = inEdition.find(a => a.section === 'Markets' && a.id !== lead?.id)
    || [...inEdition].filter(a => a.id !== lead?.id)
      .sort((a, b) => (b.importance || 0) - (a.importance || 0))[0]

  const authorRow = (a, big) => (
    <div className="flex items-center" style={{ gap: 12, marginTop: 18, padding: '12px 0',
      borderTop: '1px solid rgba(255,255,255,0.09)', borderBottom: '1px solid rgba(255,255,255,0.09)' }}>
      <div className="flex items-center justify-center rounded-full" style={{ width: big ? 32 : 28,
        height: big ? 32 : 28, border: `1px solid ${GOLD}`, fontFamily: SERIF, fontSize: 12,
        color: GOLD_B, flexShrink: 0 }}>{initialsOf(a.byline)}</div>
      <div>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', color: TXT }}>
          {a.byline}</div>
        <div style={{ fontFamily: MONO, fontSize: 9, color: FAINT, marginTop: 2 }}>
          {realYears(a.dateLabel)} · {readTime(a)} MIN READ</div>
      </div>
      <div className="flex" style={{ marginLeft: 'auto', gap: 16 }}>
        <button onClick={() => toggleSave(a)} style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600,
          letterSpacing: '0.12em', color: savedSet.has(a.id) ? GOLD_B : DIM, background: 'none',
          border: 'none', cursor: 'pointer', padding: 0 }}>
          {savedSet.has(a.id) ? '★ SAVED' : '☆ SAVE'}</button>
        <button onClick={() => open(a)} style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600,
          letterSpacing: '0.12em', color: GOLD, background: 'none', border: 'none', cursor: 'pointer', padding: 0 }}>
          READ FULL →</button>
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 z-40 flex flex-col" style={{ fontFamily: BODY_F,
      background: 'linear-gradient(180deg,#0D0B09 0%,#0A0908 40%,#080706 100%)' }}>
      <style>{CSS}</style>
      {/* paper texture */}
      <div className="absolute inset-0 pointer-events-none" style={{ zIndex: 9, opacity: 0.5,
        background: 'repeating-linear-gradient(115deg,rgba(255,255,255,0.012) 0 2px,transparent 2px 5px),'
          + 'repeating-linear-gradient(25deg,rgba(0,0,0,0.06) 0 3px,transparent 3px 7px)' }} />

      {/* ── masthead rail ── */}
      <div className="flex justify-between items-center flex-shrink-0" style={{ padding: '10px 46px',
        borderBottom: '1px solid rgba(201,160,99,0.25)' }}>
        <div className="flex items-center" style={{ gap: 14 }}>
          <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.24em', color: FAINT }}>
            VOL. CLIV · Nº {ed?.no ?? '—'}
          </div>
          <button onClick={() => setArchiveOpen(true)} style={{ fontFamily: MONO, fontSize: 9,
            letterSpacing: '0.2em', color: DIM, border: `1px solid ${EDGE2}`, padding: '4px 11px',
            cursor: 'pointer', background: 'none' }}>BACK ISSUES ▾</button>
        </div>
        <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.24em', color: DIM }}>
          {(state.cityId || 'GENEVA').replace('_', ' ')} · {ed ? `${ed.dow}, ${ed.date}` : '—'}
        </div>
        <div className="flex items-center" style={{ gap: 18 }}>
          <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.24em', color: FAINT }}>
            {isSunday ? 'SUNDAY EDITION · 3 SOVEREIGNS' : 'FINAL EDITION · 2 SOVEREIGNS'}
          </div>
          <button onClick={onClose} style={{ fontFamily: SANS, fontSize: 9, fontWeight: 700,
            letterSpacing: '0.2em', color: DIM, background: 'none', border: 'none', cursor: 'pointer' }}>
            CLOSE ✕</button>
        </div>
      </div>

      {/* ── wordmark ── */}
      <div className="flex-shrink-0" style={{ textAlign: 'center', padding: '18px 0 12px' }}>
        <div style={{ fontFamily: SERIF, fontSize: 58, fontWeight: 800, lineHeight: 1,
          letterSpacing: '-0.01em', display: 'inline-block',
          background: 'linear-gradient(100deg,#9A7A4C,#EDD9A3 28%,#C9A063 50%,#F2E0AE 72%,#9A7A4C)',
          backgroundSize: '220% 100%', WebkitBackgroundClip: 'text', backgroundClip: 'text',
          color: 'transparent', animation: 'ct-foil 8s ease-in-out infinite alternate' }}>
          The Commod<span style={{ fontStyle: 'italic' }}>Times</span>
        </div>
        <div className="flex items-center justify-center" style={{ gap: 16, marginTop: 8 }}>
          <div style={{ width: 170, height: 1, background: 'linear-gradient(90deg,transparent,#C9A063)' }} />
          <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.4em', color: DIM }}>
            GLOBAL COMMODITY INTELLIGENCE · EST. 1873</div>
          <div style={{ width: 170, height: 1, background: 'linear-gradient(90deg,#C9A063,transparent)' }} />
        </div>
      </div>
      <div className="flex-shrink-0" style={{ margin: '0 46px', borderTop: '1px solid rgba(201,160,99,0.5)',
        borderBottom: `3px double ${GOLD}`, height: 5 }} />

      {/* ── ticker ── */}
      <div className="flex-shrink-0" style={{ margin: '0 46px', borderBottom: '1px solid rgba(255,255,255,0.08)',
        overflow: 'hidden' }}>
        <div className="flex" style={{ width: 'max-content', animation: 'ct-marquee 48s linear infinite',
          padding: '9px 0' }}>
          {[...ticker, ...ticker].map((t, i) => (
            <div key={i} className="flex items-baseline" style={{ gap: 8, flexShrink: 0, marginRight: 34 }}>
              <span style={{ fontFamily: MONO, fontSize: 10, color: DIM }}>{t.sym}</span>
              <span style={{ fontFamily: MONO, fontSize: 11, color: TXT }}>{t.px}</span>
              <span style={{ fontFamily: MONO, fontSize: 10, color: t.col }}>{t.chg}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── body ── */}
      <div className="flex-1 overflow-y-auto ct-rail ct-pad" style={{ minHeight: 0, padding: '24px 46px 26px' }}>
        {!ed ? (
          <div style={{ textAlign: 'center', padding: '120px 0', fontFamily: SERIF, fontSize: 22,
            fontStyle: 'italic', color: DIM }}>
            The presses are warm but the day has printed nothing yet.
          </div>
        ) : isSunday && lead ? (
          /* ── SUNDAY EDITION ── */
          <div style={{ maxWidth: 1000, margin: '0 auto', animation: pageAnim }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.4em', color: GOLD }}>
                THE SUNDAY ESSAY</div>
              <div style={{ fontFamily: SERIF, fontSize: 52, fontWeight: 800, color: TXT, lineHeight: 1.1,
                marginTop: 16, letterSpacing: '-0.01em' }}>{realYears(lead.headline)}</div>
              <div style={{ fontSize: 17, fontStyle: 'italic', color: SOFT, lineHeight: 1.55, marginTop: 14,
                maxWidth: 720, marginLeft: 'auto', marginRight: 'auto' }}>{realYears(lead.deck)}</div>
              <div className="flex items-center justify-center" style={{ gap: 12, marginTop: 18 }}>
                <div style={{ width: 120, height: 1, background: 'linear-gradient(90deg,transparent,#C9A063)' }} />
                <div style={{ fontFamily: MONO, fontSize: 10, color: FAINT }}>
                  {lead.byline} · {readTime(lead)} MIN READ</div>
                <div style={{ width: 120, height: 1, background: 'linear-gradient(90deg,#C9A063,transparent)' }} />
              </div>
            </div>
            {lead.art && <div style={{ marginTop: 26 }}><Art src={lead.art} height={300} /></div>}
            <DropBody text={lead.body} size={76} colGap={46} fontSize={14.5} />
            <PullQuote quote={lead.quote} big />
            <div className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: 34, marginTop: 34,
              paddingTop: 24, borderTop: `3px double ${GOLD}` }}>
              <div>
                <div style={{ ...kicker(), ...ruleUnder }}>THE WEEK IN MARKETS</div>
                {sundayLead ? (
                  <>
                    <div onClick={() => open(sundayLead)} style={{ fontFamily: SERIF, fontSize: 22, fontWeight: 600,
                      color: TXT, lineHeight: 1.28, marginTop: 12, cursor: 'pointer' }}>
                      {realYears(sundayLead.headline)}</div>
                    <div style={{ fontSize: 13.5, color: BODY, lineHeight: 1.75, marginTop: 10,
                      whiteSpace: 'pre-line' }}>{realYears(sundayLead.excerpt)}</div>
                  </>
                ) : (
                  <div style={{ fontSize: 13, color: DIM, marginTop: 12, fontStyle: 'italic' }}>
                    A quiet week on the desks. No wrap filed.</div>
                )}
              </div>
              <div>
                <div style={{ border: `1px solid ${GOLD}`, background: 'linear-gradient(180deg,#14100B,#0B0A09)',
                  padding: '16px 18px' }}>
                  <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.24em', color: GOLD_B }}>YOUR WEEK</div>
                  <div style={{ fontSize: 12, color: BODY, lineHeight: 1.65, marginTop: 9 }}>
                    {slip.pre} <span style={{ color: GOLD_B }}>{slip.emph}</span> {slip.post}
                  </div>
                  <div className="flex justify-between items-baseline" style={{ marginTop: 13, paddingTop: 11,
                    borderTop: '1px solid rgba(228,192,120,0.3)' }}>
                    <div style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.18em', color: DIM }}>
                      REALISED THIS WEEK</div>
                    <div style={{ fontFamily: MONO, fontSize: 12, color: ed.pnlUp ? GREEN : RED,
                      whiteSpace: 'nowrap' }}>{ed.pnl}</div>
                  </div>
                </div>
                <div style={{ ...kicker({ marginTop: 22 }), ...ruleUnder }}>THE WIRE</div>
                <Wire briefs={briefs} />
              </div>
            </div>
          </div>
        ) : (
          /* ── DAILY FRONT PAGE ── */
          <div className="grid ct-front" style={{ gridTemplateColumns: '264px 1fr 330px', gap: 0, animation: pageAnim }}>

            {/* left rail */}
            <div style={{ paddingRight: 26, borderRight: '1px solid rgba(255,255,255,0.09)' }}>
              <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Search the archive…"
                style={{ background: '#0F0D0B', border: `1px solid ${EDGE2}`, color: TXT, fontFamily: BODY_F,
                  fontSize: 12, padding: '9px 13px', width: '100%', outline: 'none' }} />
              <div className="flex" style={{ gap: 5, marginTop: 9 }}>
                {['ALL', 'SAVED', 'UNREAD'].map(v => (
                  <button key={v} onClick={() => setView(v)} style={{ fontFamily: MONO, fontSize: 9,
                    letterSpacing: '0.1em', fontWeight: 600, padding: '5px 10px', flex: 1, cursor: 'pointer',
                    border: `1px solid ${view === v ? GOLD : EDGE2}`,
                    background: view === v ? 'rgba(201,160,99,0.12)' : 'transparent',
                    color: view === v ? GOLD_B : DIM }}>{v}</button>
                ))}
              </div>

              <div style={{ ...kicker({ marginTop: 24 }), paddingBottom: 9, borderBottom: `2px solid ${GOLD}` }}>
                IN THIS EDITION</div>
              {SECTIONS.map(s => (
                <button key={s} onClick={() => goSection(s)} className="w-full flex justify-between items-baseline"
                  style={{ padding: '9px 2px', borderBottom: '1px solid rgba(255,255,255,0.06)',
                    cursor: 'pointer', background: 'none', border: 'none' }}>
                  <span className="flex items-center" style={{ gap: 9 }}>
                    <span style={{ width: 7, height: 7, flexShrink: 0,
                      background: section === s ? GOLD : (SECTION_COL[s] ? SECTION_COL[s] + '55' : EDGE) }} />
                    <span style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.14em',
                      color: section === s ? GOLD_B : BODY }}>{s.toUpperCase()}</span>
                  </span>
                  <span style={{ fontFamily: MONO, fontSize: 10, color: FAINT }}>{SECTION_PAGE[s]}</span>
                </button>
              ))}

              <div style={{ ...kicker({ marginTop: 26 }), ...ruleUnder }}>THE COMMODTIMES INDEX</div>
              <div style={{ marginTop: 14 }}>
                <div className="flex justify-between" style={{ fontFamily: MONO, fontSize: 8,
                  letterSpacing: '0.16em', color: FAINT }}><span>RISK-OFF</span><span>RISK-ON</span></div>
                <div style={{ position: 'relative', height: 6, marginTop: 7,
                  background: 'linear-gradient(90deg,#7A2E28,#3A3226 40%,#C9A063 65%,#3E7D4C)' }}>
                  <div style={{ position: 'absolute', left: `${ed.baro}%`, top: -4, width: 2, height: 14,
                    background: TXT, boxShadow: '0 0 8px rgba(237,232,222,0.7)' }} />
                </div>
                <div style={{ fontFamily: SERIF, fontSize: 22, color: TXT, marginTop: 10 }}>
                  {ed.baro} <span style={{ fontSize: 12, fontStyle: 'italic', color: DIM }}>· {ed.baroWord}</span>
                </div>
                <div style={{ fontSize: 11, color: DIM, lineHeight: 1.6, marginTop: 4, fontStyle: 'italic' }}>
                  {ed.baroNote}</div>
                <div style={{ fontFamily: MONO, fontSize: 7.5, letterSpacing: '0.14em', color: GHOST, marginTop: 7 }}>
                  PUBLISHED DAILY BY THE RESEARCH DESK</div>
              </div>

              <div style={{ ...kicker({ marginTop: 26 }), ...ruleUnder }}>THE WIRE</div>
              <Wire briefs={briefs} />
            </div>

            {/* centre — the lead */}
            <div style={{ padding: '0 30px' }}>
              {lead ? (
                <>
                  <div className="flex items-center" style={{ gap: 12 }}>
                    <div style={{ fontFamily: MONO, fontSize: 10, letterSpacing: '0.3em', color: lead.secCol }}>
                      {lead.section.toUpperCase()}</div>
                    {lead.developing && (
                      <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.18em', color: RED,
                        border: '1px solid rgba(217,64,61,0.45)', padding: '2px 7px' }}>DEVELOPING</div>
                    )}
                    <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
                  </div>
                  <div onClick={() => open(lead)} style={{ fontFamily: SERIF, fontSize: 47, fontWeight: 800,
                    color: TXT, lineHeight: 1.08, marginTop: 14, cursor: 'pointer', letterSpacing: '-0.01em' }}>
                    {realYears(lead.headline)}</div>
                  <div style={{ fontSize: 16, fontStyle: 'italic', color: SOFT, lineHeight: 1.55, marginTop: 12 }}>
                    {realYears(lead.deck)}</div>
                  {lead.art && (
                    <>
                      <div style={{ marginTop: 18 }}><Art src={lead.art} height={295} /></div>
                      {lead.caption && (
                        <div className="flex justify-between" style={{ gap: 20, marginTop: 8 }}>
                          <div style={{ fontSize: 11, fontStyle: 'italic', color: DIM, lineHeight: 1.5 }}>
                            {lead.caption}</div>
                          <div style={{ fontFamily: MONO, fontSize: 8, letterSpacing: '0.18em', color: GHOST,
                            whiteSpace: 'nowrap', flexShrink: 0 }}>COMMODTIMES PICTURE DESK</div>
                        </div>
                      )}
                    </>
                  )}
                  {authorRow(lead, true)}
                  <DropBody text={lead.body} size={64} colGap={30} fontSize={13.5} />
                  <PullQuote quote={lead.quote} />
                  <button onClick={() => goSection(lead.section)} className="w-full"
                    style={{ textAlign: 'right', fontFamily: MONO, fontSize: 9, letterSpacing: '0.2em',
                      color: DIM, marginTop: 14, cursor: 'pointer', background: 'none', border: 'none' }}>
                    CONTINUED ON {SECTION_PAGE[lead.section] || 'A2'} →
                  </button>
                </>
              ) : (
                <div style={{ textAlign: 'center', padding: '110px 0' }}>
                  <div style={{ fontFamily: SERIF, fontSize: 22, fontStyle: 'italic', color: DIM }}>
                    Nothing in the archive matches.</div>
                  <button onClick={() => { setSection('All'); setView('ALL'); setSearch('') }}
                    style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600, letterSpacing: '0.14em',
                      color: GOLD, marginTop: 12, cursor: 'pointer', background: 'none', border: 'none' }}>
                    CLEAR FILTERS</button>
                </div>
              )}
            </div>

            {/* right rail — the desk slip */}
            <div style={{ paddingLeft: 28, borderLeft: '1px solid rgba(255,255,255,0.09)' }}>
              <div style={{ background: '#171310', border: '1px solid rgba(201,160,99,0.45)',
                borderLeft: `3px solid ${GOLD}`, padding: '15px 17px', position: 'relative',
                transform: 'rotate(-0.5deg)', boxShadow: '0 6px 20px rgba(0,0,0,0.55)' }}>
                <div style={{ position: 'absolute', right: 12, top: -7, width: 26, height: 14,
                  border: `1.5px solid ${DIM}`, borderBottom: 'none', borderRadius: '7px 7px 0 0' }} />
                <div className="flex justify-between items-baseline">
                  <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.22em', color: GOLD_B }}>
                    YOUR DESK SLIP</div>
                  <div style={{ fontFamily: MONO, fontSize: 7.5, letterSpacing: '0.16em', color: FAINT }}>
                    NOT FOR CIRCULATION</div>
                </div>
                <div style={{ fontSize: 12, color: BODY, lineHeight: 1.65, marginTop: 9 }}>
                  {slip.pre} <span style={{ color: GOLD_B }}>{slip.emph}</span> {slip.post}
                </div>
                {bookLinks.map(b => (
                  <button key={b.id} onClick={() => open(b)} className="w-full flex justify-between items-baseline text-left"
                    style={{ gap: 10, marginTop: 11, cursor: 'pointer', background: 'none', border: 'none', padding: 0 }}>
                    <span style={{ fontFamily: SERIF, fontSize: 13.5, color: TXT, lineHeight: 1.4 }}>
                      {realYears(b.headline)}</span>
                    <span style={{ fontFamily: MONO, fontSize: 10, flexShrink: 0, whiteSpace: 'nowrap',
                      color: (b.impact || '').includes('+') ? GREEN : RED }}>{b.impact}</span>
                  </button>
                ))}
                <div className="flex justify-between items-baseline" style={{ marginTop: 13, paddingTop: 11,
                  borderTop: '1px solid rgba(228,192,120,0.3)' }}>
                  <div style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.18em', color: DIM }}>
                    YOUR P&L IN THIS EDITION</div>
                  <div style={{ fontFamily: MONO, fontSize: 12, color: ed.pnlUp ? GREEN : RED,
                    whiteSpace: 'nowrap', flexShrink: 0 }}>{ed.pnl}</div>
                </div>
              </div>

              <div style={{ ...kicker({ marginTop: 24 }), paddingBottom: 9, borderBottom: `2px solid ${GOLD}` }}>
                MORE FROM THE FRONT</div>
              {stories.map((a, i) => (
                <button key={a.id} onClick={() => open(a)} className="w-full flex text-left"
                  style={{ gap: 13, padding: '15px 0', borderBottom: '1px solid rgba(255,255,255,0.07)',
                    cursor: 'pointer', background: 'none', border: 'none' }}>
                  <span style={{ position: 'relative', width: 50, height: 50, flexShrink: 0,
                    border: `1px solid ${EDGE2}`, overflow: 'hidden', display: 'block' }}>
                    {a.art ? (
                      <img src={a.art} alt="" loading="lazy" draggable="false"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', opacity: 0.9 }} />
                    ) : (
                      <span className="flex items-center justify-center" style={{ width: '100%', height: '100%',
                        fontFamily: MONO, fontSize: 11, color: GHOST }}>0{i + 2}</span>
                    )}
                  </span>
                  <span style={{ minWidth: 0 }}>
                    <span className="flex items-center" style={{ gap: 8 }}>
                      <span style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.24em', color: a.secCol }}>
                        {a.section.toUpperCase()}</span>
                      {a.forBook && (
                        <span style={{ fontFamily: MONO, fontSize: 8, letterSpacing: '0.1em', color: '#0B0A09',
                          background: GOLD, padding: '1px 5px' }}>BOOK</span>
                      )}
                      {!readSet.has(a.id) && (
                        <span className="rounded-full" style={{ width: 5, height: 5, background: GOLD_B, flexShrink: 0 }} />
                      )}
                    </span>
                    <span className="block" style={{ fontFamily: SERIF, fontSize: 16, fontWeight: 600, color: TXT,
                      lineHeight: 1.3, marginTop: 5 }}>{realYears(a.headline)}</span>
                    <span className="block" style={{ fontFamily: MONO, fontSize: 8.5, color: FAINT, marginTop: 5 }}>
                      {realYears(a.dateLabel)} · {readTime(a)} MIN</span>
                  </span>
                </button>
              ))}

              <div className="flex justify-between items-center" style={{ border: `1px solid ${EDGE2}`,
                padding: '13px 16px', marginTop: 16 }}>
                <div>
                  <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.2em', color: DIM }}>READING LIST</div>
                  <div style={{ fontFamily: SERIF, fontSize: 18, color: TXT, marginTop: 3 }}>
                    {savedSet.size} saved</div>
                </div>
                <button onClick={() => setView('SAVED')} style={{ background: 'none', border: `1px solid ${EDGE}`,
                  color: GOLD, fontFamily: SANS, fontSize: 9, fontWeight: 700, letterSpacing: '0.16em',
                  padding: '8px 13px', cursor: 'pointer' }}>OPEN</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ── late wire footer ── */}
      <div className="flex items-center flex-shrink-0" style={{ padding: '9px 46px', gap: 14,
        borderTop: '1px solid rgba(201,160,99,0.3)', background: '#0A0908' }}>
        <div className="rounded-full" style={{ width: 7, height: 7, background: RED,
          animation: 'ct-pulse 1.6s ease-in-out infinite', flexShrink: 0 }} />
        <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.2em', color: RED, flexShrink: 0 }}>
          {isSunday ? 'WEEKLY WIRE · ' : 'LATE WIRE · '}{ed?.wireTime || '—'} GVA
        </div>
        <div style={{ fontSize: 12, color: BODY, fontStyle: 'italic', whiteSpace: 'nowrap',
          overflow: 'hidden', textOverflow: 'ellipsis' }}>{realYears(ed?.wire || '')}</div>
        <div style={{ marginLeft: 'auto', fontFamily: MONO, fontSize: 9, letterSpacing: '0.18em',
          color: FAINT, flexShrink: 0 }}>
          {editionIdx === 0 ? 'NEXT EDITION AT THE NEXT CLOSE' : `${editionIdx} EDITION${editionIdx > 1 ? 'S' : ''} BEHIND`}
        </div>
      </div>

      {/* ── archive ── */}
      {archiveOpen && (
        <>
          <div onClick={() => setArchiveOpen(false)} className="absolute inset-0"
            style={{ background: 'rgba(4,3,2,0.85)', zIndex: 22 }} />
          <div className="absolute overflow-y-auto ct-rail" style={{ left: '50%', top: '50%',
            transform: 'translate(-50%,-50%)', width: 820, maxHeight: '80%', zIndex: 23,
            background: 'linear-gradient(180deg,#12100C,#0B0A09)', border: `1px solid ${GOLD}`,
            padding: '32px 38px' }}>
            <div className="flex justify-between items-baseline">
              <div>
                <div style={{ fontFamily: MONO, fontSize: 9, letterSpacing: '0.3em', color: GOLD }}>THE ARCHIVE</div>
                <div style={{ fontFamily: SERIF, fontSize: 28, fontWeight: 700, color: TXT, marginTop: 6 }}>
                  Back issues</div>
              </div>
              <button onClick={() => setArchiveOpen(false)} style={{ fontFamily: SANS, fontSize: 10,
                fontWeight: 700, letterSpacing: '0.2em', color: DIM, background: 'none', border: 'none',
                cursor: 'pointer' }}>CLOSE ✕</button>
            </div>
            <div style={{ marginTop: 22 }}>
              {editions.map((e, i) => {
                const leadHead = all.find(a => a.id === e.leadId)?.headline || '—'
                const cur = i === editionIdx
                return (
                  <button key={e.day} onClick={() => { setEditionIdx(i); setFlip(f => !f); setArchiveOpen(false) }}
                    className="w-full flex items-center text-left"
                    style={{ gap: 20, padding: '15px 14px', marginBottom: 8, cursor: 'pointer',
                      border: `1px solid ${cur ? GOLD : EDGE2}`,
                      background: cur ? 'rgba(201,160,99,0.07)' : 'transparent' }}>
                    <span style={{ textAlign: 'center', flexShrink: 0, width: 62 }}>
                      <span className="block" style={{ fontFamily: SERIF, fontSize: 26, color: TXT, lineHeight: 1 }}>
                        {e.dayNum}</span>
                      <span className="block" style={{ fontFamily: MONO, fontSize: 8, letterSpacing: '0.16em',
                        color: FAINT, marginTop: 4 }}>{e.mon}</span>
                    </span>
                    <span style={{ width: 1, height: 38, background: 'rgba(255,255,255,0.09)', flexShrink: 0 }} />
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span className="flex items-center" style={{ gap: 9 }}>
                        <span style={{ fontFamily: MONO, fontSize: 8.5, letterSpacing: '0.2em', color: GOLD }}>
                          Nº {e.no} · {e.kind === 'sunday' ? 'SUNDAY EDITION' : 'FINAL EDITION'}</span>
                        {cur && (
                          <span style={{ fontFamily: MONO, fontSize: 8, letterSpacing: '0.12em', color: '#0B0A09',
                            background: GOLD, padding: '1px 6px' }}>READING</span>
                        )}
                      </span>
                      <span className="block" style={{ fontFamily: SERIF, fontSize: 16, fontWeight: 600, color: TXT,
                        lineHeight: 1.3, marginTop: 5 }}>{realYears(leadHead)}</span>
                    </span>
                    <span style={{ textAlign: 'right', flexShrink: 0 }}>
                      <span className="block" style={{ fontFamily: MONO, fontSize: 11, whiteSpace: 'nowrap',
                        color: e.pnlUp ? GREEN : RED }}>{e.pnl}</span>
                      <span className="block" style={{ fontFamily: MONO, fontSize: 8, letterSpacing: '0.14em',
                        color: FAINT, marginTop: 4 }}>INDEX {e.baro}</span>
                    </span>
                  </button>
                )
              })}
            </div>
            <div style={{ fontSize: 11, fontStyle: 'italic', color: FAINT, marginTop: 16 }}>
              Editions are kept for the length of your career. Saved articles survive the archive.
            </div>
          </div>
        </>
      )}

      {/* ── article modal ── */}
      {sel && (
        <>
          <div onClick={() => setSel(null)} className="absolute inset-0"
            style={{ background: 'rgba(4,3,2,0.85)', zIndex: 20 }} />
          <div className="absolute overflow-y-auto ct-rail" style={{ left: '50%', top: '50%',
            transform: 'translate(-50%,-50%)', width: 900, maxHeight: '84%', zIndex: 21,
            background: 'linear-gradient(180deg,#12100C,#0B0A09)', border: `1px solid ${GOLD}`,
            padding: '36px 44px' }}>
            <div className="flex items-center" style={{ gap: 12 }}>
              <div style={{ fontFamily: MONO, fontSize: 10, letterSpacing: '0.3em', color: sel.secCol }}>
                {sel.section.toUpperCase()}</div>
              {sel.forBook && (
                <div style={{ fontFamily: MONO, fontSize: 8, letterSpacing: '0.14em', color: '#0B0A09',
                  background: GOLD, padding: '2px 6px' }}>FOR YOUR BOOK</div>
              )}
              <div style={{ flex: 1, height: 1, background: 'rgba(255,255,255,0.08)' }} />
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 36, fontWeight: 800, color: TXT, lineHeight: 1.14,
              marginTop: 12 }}>{realYears(sel.headline)}</div>
            <div className="flex items-center" style={{ gap: 11, marginTop: 14 }}>
              <div className="flex items-center justify-center rounded-full" style={{ width: 28, height: 28,
                border: `1px solid ${GOLD}`, fontFamily: SERIF, fontSize: 11, color: GOLD_B }}>
                {initialsOf(sel.byline)}</div>
              <div style={{ fontFamily: MONO, fontSize: 10, color: FAINT }}>
                {sel.byline} · {realYears(sel.dateLabel)} · {readTime(sel)} MIN READ</div>
            </div>
            <DropBody text={sel.body} size={58} colGap={34} fontSize={13.5} />
            <PullQuote quote={sel.quote} />
            {(sel.tags || []).length > 0 && (
              <div className="flex flex-wrap" style={{ gap: 6, marginTop: 20 }}>
                {sel.tags.filter(t => /^[a-z_]+$/i.test(t)).slice(0, 6).map(t => (
                  <span key={t} style={{ fontFamily: MONO, fontSize: 9, padding: '4px 10px',
                    border: `1px solid ${EDGE}`, color: DIM, letterSpacing: '0.12em' }}>
                    #{t.replace(/_/g, ' ').toUpperCase()}</span>
                ))}
              </div>
            )}
            <div className="flex justify-between items-center" style={{ marginTop: 22, paddingTop: 18,
              borderTop: '1px solid rgba(255,255,255,0.09)' }}>
              <button onClick={() => toggleSave(sel)} style={{ fontFamily: SANS, fontSize: 11, fontWeight: 600,
                letterSpacing: '0.12em', color: savedSet.has(sel.id) ? GOLD_B : DIM, background: 'none',
                border: 'none', cursor: 'pointer' }}>
                {savedSet.has(sel.id) ? '★ SAVED' : '☆ SAVE'}</button>
              <button onClick={() => setSel(null)} style={{ padding: '11px 34px', cursor: 'pointer',
                border: 'none', background: `linear-gradient(90deg,${GOLD},${GOLD_B})`, color: '#0B0A09',
                fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.2em' }}>CLOSE</button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
