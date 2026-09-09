// WorldView.jsx — GLOBAL INTEL, the world layer (W1 restoration).
//
// The 3D trade globe is back — and it now renders what the firm BELIEVES,
// never engine truth. The layer stack, per the locked direction:
//
//   WORLD VIEW    this screen — where is it happening? Chain nodes carry
//                 confidence rings (fresh intel = full bright ring, stale
//                 guesswork = faint sliver); closed chokepoints pulse red
//                 and slow the traffic that sails through them.
//   NODE          click Permian / Cushing / Houston / Rotterdam → the firm's
//                 detailed beliefs open in the rail (shared NodeRail).
//   INTEL BOARD   the M3 board remains the deep layer, one door away.
//
// Data discipline: everything here comes from worldView() (belief + public
// facts) plus ambient flavor that carries no information claims — the
// decorative fleet, the background port network. This file must never
// import the chain module or read engine truth directly (test-enforced).

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../../state/store.jsx'
import { worldView } from '../../engine/firmIntel.js'
import { COMMODITIES } from '../../engine/commodities.js'
import { PORTS, ROUTES } from '../../data/ports.js'
import { vesselStatus } from '../../engine/vessels.js'
import { SERIF, SANS, INK } from './CareerShell.jsx'
import { Tile } from './DeskHub.jsx'
import { HeaderChips, NodeRail } from './IntelShared.jsx'
import { sfx } from '../../utils/sound.js'
import './globe-view.js'

const CHOKEPOINTS = [
  { id: 'suez', name: 'Suez', lat: 30.6, lon: 32.3 },
  { id: 'hormuz', name: 'Hormuz', lat: 26.6, lon: 56.3 },
  { id: 'malacca', name: 'Malacca', lat: 2.4, lon: 101.2 },
  { id: 'panama', name: 'Panama', lat: 9.1, lon: -79.7 },
  { id: 'bosphorus', name: 'Bosphorus', lat: 41.1, lon: 29.0 },
]

function ModeChip({ label, on, onClick }) {
  return (
    <button onClick={() => { sfx.click(); onClick() }}
      style={{ fontFamily: SANS, fontSize: 10, fontWeight: 700, letterSpacing: '0.18em',
        padding: '6px 14px', cursor: 'pointer', background: on ? 'rgba(201,160,99,0.1)' : 'transparent',
        border: `1px solid ${on ? INK.gold : INK.panelBorder}`,
        color: on ? INK.goldBright : INK.dim }}>
      {label}
    </button>
  )
}

export default function WorldView({ onNav }) {
  const { state } = useStore()
  const [selected, setSelected] = useState('cushing')
  const [mode, setMode] = useState('3d')
  const globeRef = useRef(null)
  const view = worldView(state)

  // The globe's dataset: the ambient port/route network (geography and
  // flavor), the chain's two inland pipeline legs, per-node confidence
  // rings, and the decorative fleet — which claims nothing beyond motion.
  const data = useMemo(() => {
    if (!view) return null
    const ports = [...PORTS, ...view.geo.extraPorts]
    const routes = [...ROUTES, ...view.geo.pipelineRoutes]
    const commodities = Object.fromEntries(Object.entries(COMMODITIES)
      .map(([id, c]) => [id, { colour: c.colour || '#C9A063' }]))
    const fleetCounts = {}
    const fleet = state.fleet || []
    fleet.forEach(v => {
      if (vesselStatus(v, state.dayIndex) === 'discharging') return
      fleetCounts[v.routeId] = (fleetCounts[v.routeId] || 0) + 1
    })
    return {
      ports, routes, chokepoints: CHOKEPOINTS, commodities,
      portById: Object.fromEntries(ports.map(p => [p.id, p])),
      fleetCounts, rings: view.rings,
      playerVessels: view.playerCargo ? [view.playerCargo] : [],
    }
  // The globe boots once per mount; day-to-day changes re-enter via nav.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const g = globeRef.current
    if (!g || !data) return undefined
    g.setData(data)
    g.setDisruptions(view.disruptions)
    const onPick = (e) => {
      const nodeId = view.geo.portToNode[e.detail.id]
      if (e.detail.kind === 'port' && nodeId) {
        sfx.click()
        setSelected(nodeId)
        const p = data.portById[e.detail.id]
        if (p) g.flyTo(p.lat, p.lon)
      }
    }
    g.addEventListener('pick', onPick)
    return () => g.removeEventListener('pick', onPick)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data])

  useEffect(() => { globeRef.current?.setDisruptions(view?.disruptions || []) },
    [view?.disruptions?.join(',')])  // eslint-disable-line react-hooks/exhaustive-deps

  if (!view) return null
  const anyClosed = view.public.hormuz.closed || view.public.suez.closed

  return (
    <>
      {/* ── header ── */}
      <div className="absolute" style={{ left: 62, top: 206 }}>
        <div style={{ fontFamily: SANS, fontSize: 11, fontWeight: 700, letterSpacing: '0.26em',
          color: INK.gold }}>
          MARKETS · THE WORLD AS THE FIRM SEES IT
        </div>
        <div style={{ fontFamily: SERIF, fontSize: 34, letterSpacing: '0.05em',
          color: INK.headline, marginTop: 6 }}>
          GLOBAL INTEL
        </div>
      </div>
      <div className="absolute flex items-center" style={{ right: 62, top: 232, gap: 10 }}>
        <HeaderChips view={view} />
      </div>

      {/* ── the world ── */}
      <Tile x={62} y={286} w={1042} h={686}>
        <globe-view ref={globeRef} style={{ position: 'absolute', inset: 0 }} />
        <div className="absolute flex items-center justify-between pointer-events-none"
          style={{ left: 24, right: 24, top: 18 }}>
          <span style={{ fontFamily: SANS, fontSize: 10.5, fontWeight: 700, letterSpacing: '0.24em',
            color: anyClosed ? '#D98A80' : INK.dim }}>
            {anyClosed ? 'DISRUPTION LIVE — TRAFFIC REROUTING' : 'LIVE CAREER STATE · DRAG TO ROTATE'}
          </span>
          <span className="flex pointer-events-auto" style={{ gap: 8 }}>
            <ModeChip label="3D GLOBE" on={mode === '3d'}
              onClick={() => { setMode('3d'); globeRef.current?.setMode('3d') }} />
            <ModeChip label="FLAT MAP" on={mode === '2d'}
              onClick={() => { setMode('2d'); globeRef.current?.setMode('2d') }} />
            <ModeChip label="THE STREETS →" on={false}
              onClick={() => onNav('city')} />
          </span>
        </div>
        <div className="absolute pointer-events-none"
          style={{ left: 24, bottom: 16, fontFamily: SANS, fontSize: 10, fontWeight: 600,
            letterSpacing: '0.16em', color: INK.faint }}>
          RING = HOW WELL YOUR FIRM KNOWS A PLACE · SELECT A RINGED NODE FOR ITS INTEL
        </div>
      </Tile>

      {/* ── the selected node's beliefs, one door from the deep layer ── */}
      <Tile x={1120} y={286} w={496} h={686}>
        <NodeRail view={view} nodeId={selected}
          footer={
            <button onClick={() => { sfx.click(); onNav('intel') }}
              className="w-full flex items-center justify-center"
              style={{ marginTop: 14, padding: '14px 0', cursor: 'pointer',
                background: 'rgba(201,160,99,0.08)', border: `1px solid ${INK.gold}`,
                fontFamily: SANS, fontSize: 11.5, fontWeight: 700, letterSpacing: '0.22em',
                color: INK.goldBright }}>
              OPEN THE INTEL BOARD →
            </button>
          } />
      </Tile>
    </>
  )
}
