// YourOffers.jsx — after the recruitment assessment: which firms actually
// want the player. Only offered firms can be inspected; unsuccessful
// applications are shown but inert. Selecting an offer opens a large
// FIFA-career-style hero panel with the firm's culture, autonomy and its
// PATH TO THE DESK — the career-path ladder stored on the firm itself
// (src/data/firms.js), so different firm types read as genuinely different
// beginnings, not the same three ranks repainted.

import React, { useState } from 'react'
import useFillScale, { CANVAS_W, CANVAS_H } from '../shared/useFillScale.js'
import { firmById } from '../../data/firms.js'
import { CITIES } from '../../data/cities.js'
import { sfx } from '../../utils/sound.js'

const SERIF = "'Playfair Display', Georgia, serif"
const MONO = "'JetBrains Mono', monospace"
const GOLD = '#C9A063'
const GOLD_BRIGHT = '#E4C078'
const GOLD_DEEP = '#9A7A4C'
const INK = {
  ground: '#0A0908', cardTop: '#14110D', cardBot: '#0D0B09',
  edgeA: '#2A241C', edgeB: '#2E2921', edgeC: '#3A3226',
  txtHi: '#F1ECE2', txtBody: '#EDE8DE', txtDim: '#B4B4B2', txtFaint: '#8E8B86', txtGhost: '#6E6B66',
}
const PRESTIGE_LABEL = { 1: 'Entry-tier', 2: 'Mid-tier', 3: 'Elite' }

function OfferRow({ result, selected, onSelect }) {
  const firm = firmById(result.firmId)
  const city = CITIES[firm.city]
  const unsuccessful = !result.offered
  return (
    <button onClick={() => !unsuccessful && onSelect(result.firmId)} disabled={unsuccessful}
      style={{ textAlign: 'left', width: '100%', padding: '16px 18px', cursor: unsuccessful ? 'default' : 'pointer',
        background: selected ? 'linear-gradient(180deg,rgba(228,192,120,0.14),rgba(228,192,120,0.04))' : `linear-gradient(180deg,${INK.cardTop},${INK.cardBot})`,
        border: `1px solid ${selected ? GOLD_BRIGHT : INK.edgeA}`, opacity: unsuccessful ? 0.45 : 1, marginBottom: 10 }}>
      <div style={{ fontFamily: SERIF, fontSize: 16, color: selected ? GOLD_BRIGHT : INK.txtHi }}>{firm.name}</div>
      <div style={{ fontSize: 11, color: INK.txtFaint, marginTop: 3 }}>{firm.graduateRole} · {city?.name}</div>
      <div style={{ marginTop: 8, fontSize: 9.5, fontWeight: 700, letterSpacing: '0.16em',
        color: unsuccessful ? '#8A6A6A' : GOLD }}>{unsuccessful ? 'APPLICATION UNSUCCESSFUL' : 'OFFER RECEIVED'}</div>
    </button>
  )
}

function Field({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.2em', color: GOLD_DEEP }}>{label}</div>
      <div style={{ fontSize: 13.5, color: INK.txtBody, marginTop: 4, lineHeight: 1.45 }}>{value}</div>
    </div>
  )
}

function PathToDesk({ firm }) {
  return (
    <div>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.22em', color: GOLD }}>PATH TO THE DESK</div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start', marginTop: 14 }}>
        {firm.careerPath.map((step, i) => (
          <React.Fragment key={step}>
            <div style={{ padding: '9px 16px', border: `1px solid ${i === 0 ? GOLD : INK.edgeC}`,
              background: i === 0 ? 'rgba(201,160,99,0.10)' : 'transparent',
              color: i === 0 ? GOLD_BRIGHT : INK.txtDim, fontSize: 13, fontFamily: SERIF }}>{step}</div>
            {i < firm.careerPath.length - 1 && (
              <div style={{ padding: '3px 0 3px 22px', color: INK.txtGhost, fontSize: 13 }}>↓</div>
            )}
          </React.Fragment>
        ))}
      </div>
      <div style={{ marginTop: 16, fontSize: 11.5, color: INK.txtFaint }}>
        Estimated path to trading responsibility: <span style={{ color: GOLD_BRIGHT }}>{firm.estimatedMonthsToDesk[0]}–{firm.estimatedMonthsToDesk[1]} months</span>
      </div>
    </div>
  )
}

export default function YourOffers({ initials, results, onAccept }) {
  const [fitRef, scale] = useFillScale()
  const offered = results.filter(r => r.offered)
  const [selectedId, setSelectedId] = useState(offered[0]?.firmId || null)
  const firm = selectedId ? firmById(selectedId) : null
  const city = firm ? CITIES[firm.city] : null

  return (
    <div ref={fitRef} className="h-screen w-full overflow-hidden flex flex-col justify-center" style={{ background: INK.ground }}>
      <div style={{ height: CANVAS_H * scale, width: CANVAS_W * scale, margin: '0 auto' }}>
        <div className="relative" style={{ width: CANVAS_W, height: CANVAS_H, transform: `scale(${scale})`, transformOrigin: 'top left', background: INK.ground }}>

          <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: 58, borderBottom: `1px solid ${INK.edgeB}`,
            display: 'flex', alignItems: 'center', padding: '0 30px', gap: 20 }}>
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: INK.txtGhost }}>CAREER</span>
            <span style={{ fontSize: 10, color: INK.edgeC }}>❯</span>
            <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.22em', color: GOLD_BRIGHT }}>YOUR OFFERS</span>
            <div style={{ flex: 1, textAlign: 'center', fontFamily: SERIF, fontSize: 17, fontWeight: 600, letterSpacing: '0.3em', color: INK.txtBody }}>COMMODEX</div>
            <div style={{ width: 32, height: 32, borderRadius: '50%', border: `1px solid ${INK.edgeC}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, color: GOLD }}>{initials}</div>
          </div>

          {/* Left rail: application results */}
          <div style={{ position: 'absolute', left: 30, top: 90, width: 320, bottom: 30, overflowY: 'auto' }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: '0.24em', color: GOLD }}>YOUR OFFERS</div>
            <div style={{ fontFamily: SERIF, fontSize: 26, fontWeight: 600, color: INK.txtHi, marginTop: 6 }}>
              {offered.length} offer{offered.length === 1 ? '' : 's'} received
            </div>
            <div style={{ marginTop: 20 }}>
              {results.map(r => (
                <OfferRow key={r.firmId} result={r} selected={r.firmId === selectedId} onSelect={setSelectedId} />
              ))}
            </div>
          </div>

          {/* Hero panel: selected offer */}
          {firm ? (
            <div style={{ position: 'absolute', left: 380, right: 30, top: 90, bottom: 30, overflowY: 'auto',
              background: `linear-gradient(180deg,${INK.cardTop} 0%,${INK.cardBot} 100%)`, border: `1px solid ${INK.edgeA}`,
              boxShadow: 'inset 0 1px 0 rgba(228,192,120,0.10), 0 30px 60px rgba(0,0,0,0.5)', padding: '34px 40px' }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ fontFamily: SERIF, fontSize: 34, fontWeight: 600, color: INK.txtHi }}>{firm.name}</div>
                  <div style={{ fontSize: 13, color: INK.txtFaint, marginTop: 4 }}>{city?.name}, {city?.country}</div>
                </div>
                <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: '0.18em', color: GOLD_BRIGHT,
                  border: `1px solid ${GOLD_DEEP}`, borderRadius: 2, padding: '5px 10px' }}>{PRESTIGE_LABEL[firm.prestige]?.toUpperCase()}</span>
              </div>

              <div style={{ fontSize: 13.5, color: INK.txtDim, marginTop: 16, lineHeight: 1.6, maxWidth: 640 }}>{firm.description}</div>
              <div style={{ height: 1, background: INK.edgeB, margin: '22px 0' }} />

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '22px 28px' }}>
                <Field label="PRIMARY MARKETS" value={firm.graduateMarkets} />
                <Field label="CULTURE" value={firm.culture} />
                <Field label="STARTING ROLE" value={firm.graduateRole} />
                <Field label="STARTING DESK" value={firm.specialtyLabel} />
                <Field label="TRAINING" value={firm.training} />
                <Field label="EARLY AUTONOMY" value={firm.earlyAutonomy} />
                <Field label="INTERNAL COMPETITION" value={firm.competition} />
                <Field label="COMPENSATION POTENTIAL" value={firm.compensationPotential} />
                <Field label="RISK CULTURE" value={firm.riskCulture} />
              </div>

              <div style={{ height: 1, background: INK.edgeB, margin: '24px 0' }} />
              <PathToDesk firm={firm} />

              <button onClick={() => { sfx.click(); onAccept(firm.id) }}
                style={{ marginTop: 30, padding: '18px 0', width: '100%', cursor: 'pointer', border: 'none',
                  background: `linear-gradient(90deg,${GOLD},${GOLD_BRIGHT})`, color: INK.ground, fontSize: 12, fontWeight: 700,
                  letterSpacing: '0.24em', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}>
                ACCEPT OFFER <span>→</span>
              </button>
            </div>
          ) : (
            <div style={{ position: 'absolute', left: 380, right: 30, top: 90, bottom: 30,
              display: 'flex', alignItems: 'center', justifyContent: 'center', color: INK.txtGhost, fontSize: 13 }}>
              No offers to inspect.
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
