// CityPage.jsx — THE STREET (W2, restored to full strength). The old
// WorldPage's city mode, reborn: every trading city with mapped offices,
// every house pinned and NAMED on the real street map — the fictional desks
// you can work for in green, the real-world giants as the competition
// (world-lore text only; no logos, ever). Plus the cast rail: the people
// whose memory of you the career actually moves.
//
//   CITY CHIPS      Geneva · London · Singapore · Dubai · Houston (HOME ★)
//   THE MAP         Leaflet, dark-gold wash; ring colour = lead commodity;
//                   green ring = a desk you can apply to; dashed = address
//                   approximate; click a pin or a row to inspect
//   THE RAIL        OFFICE DIRECTORY (stars, district, confidence) ⇄ THE CAST

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { OFFICES, OFFICE_DISTRICTS } from '../../data/offices.js'
import { OFFICE_COORDS } from '../../data/officeCoords.js'
import { COMMODITIES } from '../../engine/commodities.js'
import { peopleFor } from '../../engine/people.js'
import { firmById } from '../../data/firms.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { sfx } from '../../utils/sound.js'
import './city-map.js'

const GREEN = '#5FA96B'
const MAP_CITIES = ['GENEVA', 'LONDON', 'SINGAPORE', 'DUBAI', 'HOUSTON']
const CITY_LABEL = { GENEVA: 'Geneva', LONDON: 'London', SINGAPORE: 'Singapore', DUBAI: 'Dubai', HOUSTON: 'Houston' }

function districtLabel(city, id) {
  return ((OFFICE_DISTRICTS[city] || []).find(d => d.id === id)?.label || id || '').toUpperCase()
}

export default function CityPage({ onNav }) {
  const { state } = useStore()
  const mapRef = useRef(null)
  const homeCity = MAP_CITIES.includes(state.cityId) ? state.cityId : 'GENEVA'
  const [city, setCity] = useState(homeCity)
  const [sel, setSel] = useState(null)
  const [rail, setRail] = useState('street')
  const firm = firmById?.(state.firmId)
  const cast = peopleFor(state)

  const cityOffices = useMemo(() =>
    OFFICES.filter(o => o.city === city && OFFICE_COORDS[o.id]),
  [city])
  const selected = cityOffices.find(o => o.id === sel) || null

  useEffect(() => {
    const m = mapRef.current
    if (!m) return undefined
    const offices = cityOffices.map(o => {
      const c = OFFICE_COORDS[o.id]
      const own = o.firmId === state.firmId
      return {
        id: o.id, shortName: o.shortName, lat: c.lat, lon: c.lon,
        stars: o.stars, exact: o.confidence === 'exact',
        eligible: !!o.firmId && !own,
        colour: COMMODITIES[o.focus?.[0]]?.colour || '#C9A063',
        selected: own || sel === o.id,
        label: own ? `${o.shortName.toUpperCase()} — YOUR DESK`
          : ((o.stars === 5 && o.confidence === 'exact') || o.firmId || sel === o.id)
          ? o.shortName.toUpperCase() : null,
      }
    })
    m.update({ city, offices })
    if (sel && OFFICE_COORDS[sel]) m.focusOn(OFFICE_COORDS[sel].lat, OFFICE_COORDS[sel].lon)
    const onPick = (e) => { sfx.click(); setSel(e.detail.id); setRail('street') }
    m.addEventListener('pick', onPick)
    return () => m.removeEventListener('pick', onPick)
  }, [city, cityOffices, sel, state.firmId])

  return (
    <>
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>
          OFFICE · THE STREET
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 34, letterSpacing: '0.05em',
          color: INK.headline, marginTop: 6 }}>
          {CITY_LABEL[city].toUpperCase()} — {cityOffices.length} HOUSES ON THE STREET
        </div>
      </div>
      {/* city chips */}
      <div className="absolute flex items-center" style={{ right: 62, top: 232, gap: 8 }}>
        {MAP_CITIES.map(c => (
          <button key={c} onClick={() => { sfx.click(); setCity(c); setSel(null) }}
            style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.16em',
              padding: '6px 13px', cursor: 'pointer',
              background: city === c ? 'rgba(201,160,99,0.1)' : 'transparent',
              border: `1px solid ${city === c ? INK.gold : INK.panelBorder}`,
              color: city === c ? INK.goldBright : INK.dim }}>
            {CITY_LABEL[c].toUpperCase()}{c === homeCity ? ' ★' : ''}
          </button>
        ))}
      </div>

      {/* ── the street ── */}
      <Tile x={62} y={286} w={1030} h={686}>
        <city-map ref={mapRef} style={{ position: 'absolute', inset: 0 }} />
        <div className="absolute pointer-events-none"
          style={{ left: 20, bottom: 14, fontFamily: SANS, fontSize: 10, fontWeight: 600,
            letterSpacing: '0.16em', color: INK.faint,
            textShadow: '0 1px 4px rgba(0,0,0,0.9)' }}>
          <span style={{ color: GREEN }}>GREEN RING</span> = A DESK YOU CAN APPLY TO · THE REST ARE THE COMPETITION · DASHED = ADDRESS APPROXIMATE
        </div>
        {selected && (
          <div className="absolute" style={{ left: 20, top: 18, width: 380,
            background: 'rgba(11,10,9,0.93)',
            border: `1px solid ${selected.firmId ? INK.gold : INK.panelBorder}`,
            padding: '16px 20px' }}>
            <div style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.2em',
              color: selected.firmId === state.firmId ? INK.goldBright
                : selected.firmId ? GREEN : INK.dim }}>
              {selected.firmId === state.firmId ? 'YOUR DESK'
                : selected.firmId ? 'A DESK YOU COULD WORK FOR' : 'THE COMPETITION'}
            </div>
            <div style={{ fontFamily: SERIF, fontSize: 21, color: '#EDE8DE', marginTop: 6 }}>
              {selected.name}
            </div>
            <div style={{ fontFamily: SANS, fontSize: 10, fontWeight: 600, letterSpacing: '0.12em',
              color: INK.faint, marginTop: 5 }}>
              {districtLabel(city, selected.district)} · {selected.confidence.toUpperCase()}
              {' '}· {'★'.repeat(selected.stars)}
              {selected.focus?.length ? ` · ${selected.focus.join(' · ')}` : ''}
            </div>
            {selected.address && (
              <div style={{ fontFamily: SANS, fontSize: 10.5, color: INK.dim, marginTop: 6 }}>
                {selected.address}
              </div>
            )}
            {selected.description && (
              <div style={{ fontFamily: SANS, fontSize: 11.5, color: INK.body, lineHeight: '18px',
                marginTop: 9 }}>
                {selected.description}
              </div>
            )}
          </div>
        )}
      </Tile>

      {/* ── the rail: directory ⇄ cast ── */}
      <Tile x={1108} y={286} w={508} h={686}>
        <div className="flex flex-col" style={{ height: '100%', padding: '22px 30px' }}>
          <div className="flex" style={{ gap: 8 }}>
            {[['street', 'OFFICE DIRECTORY'], ['cast', 'THE CAST']].map(([id, label]) => (
              <button key={id} onClick={() => { sfx.click(); setRail(id) }}
                style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.18em',
                  padding: '7px 14px', cursor: 'pointer',
                  background: rail === id ? 'rgba(201,160,99,0.1)' : 'transparent',
                  border: `1px solid ${rail === id ? INK.gold : INK.panelBorder}`,
                  color: rail === id ? INK.goldBright : INK.dim }}>
                {label}
              </button>
            ))}
          </div>

          {rail === 'street' ? (
            <div style={{ marginTop: 12, overflowY: 'auto' }}>
              {[...cityOffices].sort((a, b) => b.stars - a.stars || a.name.localeCompare(b.name))
                .map(o => (
                  <button key={o.id} onClick={() => { sfx.click(); setSel(o.id) }}
                    className="w-full flex justify-between items-baseline text-left"
                    style={{ gap: 10, padding: '9px 2px', cursor: 'pointer',
                      background: sel === o.id ? 'rgba(201,160,99,0.06)' : 'transparent',
                      border: 'none', borderBottom: `1px solid ${INK.rule}` }}>
                    <span style={{ minWidth: 0 }}>
                      <span className="block" style={{ fontFamily: SERIF, fontSize: 15.5,
                        color: o.firmId === state.firmId ? INK.goldBright
                          : o.firmId ? GREEN : '#D8D3C9',
                        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {o.name}
                      </span>
                      <span className="block" style={{ fontFamily: SANS, fontSize: 9.5,
                        letterSpacing: '0.1em', color: INK.faint, marginTop: 2 }}>
                        {districtLabel(city, o.district)} · {o.confidence.toUpperCase()}
                      </span>
                    </span>
                    <span style={{ fontFamily: SANS, fontSize: 11, color: INK.gold,
                      letterSpacing: '0.1em', whiteSpace: 'nowrap' }}>
                      {'★'.repeat(o.stars)}
                    </span>
                  </button>
                ))}
            </div>
          ) : (
            <div style={{ marginTop: 12 }}>
              <div style={{ fontFamily: SERIF, fontSize: 13.5, color: INK.body, lineHeight: '19px' }}>
                Careers are references. These are yours — moved only by what you actually did.
              </div>
              {cast.map(p => (
                <div key={p.id} className="flex items-center justify-between"
                  style={{ padding: '12px 0', borderBottom: `1px solid ${INK.rule}` }}>
                  <span>
                    <span style={{ fontFamily: SERIF, fontSize: 17, color: '#E5E0D6', display: 'block' }}>
                      {p.name}
                    </span>
                    <span style={{ fontFamily: SANS, fontSize: 9.5, fontWeight: 600,
                      letterSpacing: '0.12em', color: INK.dim }}>
                      {p.title.toUpperCase()}
                    </span>
                  </span>
                  <span style={{ fontFamily: SERIF, fontSize: 16,
                    color: p.rel > 0 ? GREEN : p.rel < 0 ? '#D98A80' : INK.faint }}>
                    {p.rel > 0 ? `+${p.rel}` : p.rel || '·'}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div style={{ fontFamily: SANS, fontSize: 10, color: INK.faint, lineHeight: '16px',
            marginTop: 'auto', paddingTop: 10 }}>
            {rail === 'street'
              ? `${firm?.name ? firm.name.toUpperCase() + ' · ' : ''}THE NAMES ON THE STREET ARE THE WORLD YOU TRADE IN — ONLY THE GREEN ONES HAVE A DESK WITH YOUR NAME ON IT.`
              : 'New names join this list the way they do in life: you go somewhere, you do the work, somebody starts taking your calls.'}
          </div>
        </div>
      </Tile>
    </>
  )
}
