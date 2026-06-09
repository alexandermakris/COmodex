import React, { useEffect, useMemo, useState, useRef } from 'react'
import { useStore } from '../state/store.jsx'
import { PORTS, ROUTES, PORT_BY_ID, ROUTE_BY_ID } from '../data/ports.js'
import { vesselPosition, vesselStatus } from '../engine/vessels.js'
import { COMMODITIES } from '../engine/commodities.js'
import { fmtUSD } from '../utils/format.js'
import { feature } from 'topojson-client'
import { geoEquirectangular, geoPath } from 'd3-geo'

// Equirectangular projection over a 1000x500 viewport
const W = 1000, H = 500
const project = (lat, lon) => {
  const x = (lon + 180) / 360 * W
  const y = (90 - lat) / 180 * H
  return [x, y]
}

const d3Projection = geoEquirectangular()
  .scale(W / (2 * Math.PI))
  .translate([W / 2, H / 2])
const d3Path = geoPath(d3Projection)

const COMMODITY_FILTERS = ['all', 'CRUDE', 'NATGAS', 'GOLD', 'COPPER', 'WHEAT']

export default function WorldMap() {
  const { state } = useStore()
  const [selected, setSelected] = useState(null)
  const [filter, setFilter] = useState('all')
  const [view, setView] = useState({ x: 0, y: 0, k: 1 })
  const dragRef = useRef(null)

  const visibleVessels = useMemo(() => {
    return (state.fleet || []).filter(v => v && (filter === 'all' || v.cargo?.commodity === filter))
  }, [state.fleet, filter])

  const onWheel = (e) => {
    e.preventDefault()
    const delta = e.deltaY > 0 ? 0.88 : 1.12
    setView(v => {
      const nk = Math.max(1, Math.min(8, v.k * delta))
      return { ...v, k: nk }
    })
  }
  const onMouseDown = (e) => {
    dragRef.current = { x: e.clientX, y: e.clientY, sx: view.x, sy: view.y }
  }
  const onMouseMove = (e) => {
    if (!dragRef.current) return
    const dx = (e.clientX - dragRef.current.x) / view.k
    const dy = (e.clientY - dragRef.current.y) / view.k
    setView(v => ({ ...v, x: dragRef.current.sx + dx, y: dragRef.current.sy + dy }))
  }
  const onMouseUp = () => { dragRef.current = null }
  const resetView = () => setView({ x: 0, y: 0, k: 1 })

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-3 p-3 pb-24">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between p-3 border-b border-border">
          <div>
            <div className="text-text-secondary text-micro uppercase tracking-wider">Global Trade Map</div>
            <div className="text-data mono">{state.calendar?.label}</div>
          </div>
          <div className="flex gap-1">
            {COMMODITY_FILTERS.map(f => (
              <button key={f} onClick={() => setFilter(f)}
                className={`px-2 py-1 rounded text-micro mono ${filter === f ? 'bg-gold text-bg-primary' : 'bg-bg-secondary text-text-secondary'}`}>
                {f === 'all' ? 'ALL' : (COMMODITIES[f]?.symbol || f)}
              </button>
            ))}
          </div>
        </div>
        <div className="bg-bg-ocean relative" onWheel={onWheel} onMouseDown={onMouseDown} onMouseMove={onMouseMove} onMouseUp={onMouseUp} onMouseLeave={onMouseUp}>
          <div className="absolute top-2 right-2 z-10 flex gap-1">
            <button className="chip mono text-micro" onClick={() => setView(v => ({ ...v, k: Math.min(8, v.k * 1.3) }))}>+</button>
            <button className="chip mono text-micro" onClick={() => setView(v => ({ ...v, k: Math.max(1, v.k / 1.3) }))}>-</button>
            <button className="chip mono text-micro" onClick={resetView}>reset</button>
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-[60vh] cursor-grab active:cursor-grabbing select-none">
            <g transform={`translate(${view.x}, ${view.y}) scale(${view.k})`}>
            <WorldOutline />
            {ROUTES.map(r => {
              const a = PORT_BY_ID[r.from], b = PORT_BY_ID[r.to]
              if (!a || !b) return null
              const [x1, y1] = project(a.lat, a.lon)
              const [x2, y2] = project(b.lat, b.lon)
              const colour = COMMODITIES[r.commodities[0]]?.colour || '#A0AEC0'
              return (
                <line key={r.id} x1={x1} y1={y1} x2={x2} y2={y2}
                  stroke={colour} strokeOpacity="0.25" strokeWidth={1 + r.volume / 40} strokeDasharray="6 4"
                  className="cursor-pointer animate-pulse"
                  onClick={() => setSelected({ kind: 'route', data: r })} />
              )
            })}
            {PORTS.map(p => {
              const [x, y] = project(p.lat, p.lon)
              const colour = COMMODITIES[p.commodities[0]]?.colour || '#A0AEC0'
              return (
                <g key={p.id} className="cursor-pointer" onClick={() => setSelected({ kind: 'port', data: p })}>
                  <circle cx={x} cy={y} r={4 + p.size * 4} fill={colour} fillOpacity="0.85"
                    style={{ filter: `drop-shadow(0 0 6px ${colour})` }} />
                  <text x={x + 8} y={y - 6} fill="#586A5B" fontSize="9" fontFamily="JetBrains Mono">{p.name}</text>
                </g>
              )
            })}
            {visibleVessels.map(v => {
              const pos = vesselPosition(v, state.dayIndex)
              const [x, y] = project(pos.lat, pos.lon)
              const colour = COMMODITIES[v.cargo?.commodity]?.colour || '#A0AEC0'
              const status = vesselStatus(v, state.dayIndex)
              const stroke = status === 'diverted' ? '#BE3A2B' : status === 'delayed' ? '#F59E0B' : '#17271B'
              return (
                <g key={v.id} className="cursor-pointer" onClick={() => setSelected({ kind: 'vessel', data: v })}>
                  <rect x={x - 3} y={y - 2} width="6" height="3" fill={colour} stroke={stroke} strokeWidth="0.5" />
                </g>
              )
            })}
            </g>
          </svg>
        </div>
      </div>

      <aside className="card p-4 space-y-3 max-h-[70vh] overflow-auto">
        {!selected && <DefaultPanel />}
        {selected?.kind === 'port' && <PortPanel port={selected.data} />}
        {selected?.kind === 'vessel' && <VesselPanel vessel={selected.data} />}
        {selected?.kind === 'route' && <RoutePanel route={selected.data} />}
        {selected && <button onClick={() => setSelected(null)} className="btn w-full">Close</button>}
      </aside>
    </div>
  )
}

// ---- Panels ----

function DefaultPanel() {
  const { state } = useStore()
  const fleet = state.fleet || []
  return (
    <div>
      <div className="text-text-secondary text-micro uppercase tracking-wider">Fleet Overview</div>
      <div className="mt-3 grid grid-cols-2 gap-2 text-data">
        <Stat label="Vessels" value={fleet.length} />
        <Stat label="At sea" value={fleet.filter(v => vesselStatus(v, state.dayIndex) === 'enroute').length} />
        <Stat label="Delayed" value={fleet.filter(v => v.delayDays > 0).length} />
        <Stat label="Diverted" value={fleet.filter(v => v.diverted).length} />
        <Stat label="Loading" value={fleet.filter(v => vesselStatus(v, state.dayIndex) === 'loading').length} />
        <Stat label="Discharging" value={fleet.filter(v => vesselStatus(v, state.dayIndex) === 'discharging').length} />
      </div>
      <div className="mt-4 text-data text-text-secondary">
        Click any <span className="text-gold">port</span>, <span className="text-gold">vessel</span>, or <span className="text-gold">route line</span> for details.
        Routes are colour-coded by primary commodity.
      </div>
      <div className="mt-3 text-text-secondary text-micro uppercase tracking-wider">Active Routes</div>
      <div className="mt-1 space-y-1 max-h-48 overflow-y-auto">
        {ROUTES.map(r => {
          const count = fleet.filter(v => v.routeId === r.id).length
          return (
            <div key={r.id} className="text-micro mono flex justify-between">
              <span className="text-text-secondary">{r.id}</span>
              <span className="text-text-primary">{count} vessels</span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function PortPanel({ port }) {
  const { state } = useStore()
  const fleet = state.fleet || []
  const loading = fleet.filter(v => v.from === port.id && vesselStatus(v, state.dayIndex) === 'loading')
  const discharging = fleet.filter(v => v.to === port.id && vesselStatus(v, state.dayIndex) === 'discharging')
  const inbound = fleet.filter(v => v.to === port.id && state.dayIndex < v.arrivalDay + v.delayDays)
  const touchingRoutes = ROUTES.filter(r => r.from === port.id || r.to === port.id)
  const disrupted = inbound.filter(v => v.disruption)

  return (
    <div>
      <div className="text-h font-semibold">{port.name}</div>
      <div className="text-data text-text-secondary">{port.country}</div>
      <div className="mt-3 flex flex-wrap gap-1">
        {port.commodities.map(c => <span key={c} className="chip" style={{ borderColor: COMMODITIES[c]?.colour, color: COMMODITIES[c]?.colour }}>{COMMODITIES[c]?.symbol || c}</span>)}
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-data">
        <Stat label="Loading" value={loading.length} />
        <Stat label="Discharging" value={discharging.length} />
        <Stat label="Inbound" value={inbound.length} />
      </div>

      {disrupted.length > 0 && (
        <div className="mt-3">
          <div className="text-micro text-loss uppercase tracking-wider">Active Disruptions</div>
          {disrupted.map(v => (
            <div key={v.id} className="text-micro text-loss mt-1">{v.vesselId || v.id} — {v.disruption}</div>
          ))}
        </div>
      )}

      <div className="mt-3 text-micro text-text-secondary uppercase tracking-wider">Routes via {port.name}</div>
      <div className="space-y-1 mt-1">
        {touchingRoutes.map(r => (
          <div key={r.id} className="text-micro mono text-text-secondary">{r.id} · {r.label}</div>
        ))}
      </div>

      <div className="mt-4 text-micro text-text-secondary uppercase tracking-wider">Inbound vessels</div>
      <div className="space-y-1 mt-1">
        {inbound.slice(0, 8).map(v => (
          <div key={v.id} className="text-micro mono flex justify-between">
            <span>{v.flag} <span className="text-gold">{v.vesselId || v.id}</span> {v.name}</span>
            <span className="text-text-secondary">ETA D{v.arrivalDay + v.delayDays}</span>
          </div>
        ))}
        {inbound.length === 0 && <div className="text-micro text-text-secondary">No inbound traffic</div>}
      </div>
    </div>
  )
}

function VesselPanel({ vessel }) {
  const { state } = useStore()
  const c = COMMODITIES[vessel.cargo?.commodity] || { symbol: '?', unit: '?', colour: '#A0AEC0', id: vessel.cargo?.commodity }
  const cur = state.prices?.[c.id] ?? 0
  const hist = state.history?.priceHistory?.[c.id] || []
  const loadPrice = hist.find(h => h.day === vessel.loadPriceSnapshotDay)?.price ?? cur
  const value = (vessel.cargo?.qty || 0) * cur
  const pnl = (cur - loadPrice) * (vessel.cargo?.qty || 0)
  const status = vesselStatus(vessel, state.dayIndex)
  const from = PORT_BY_ID[vessel.from] || { name: vessel.from }
  const to = PORT_BY_ID[vessel.to] || { name: vessel.to }
  const pos = vesselPosition(vessel, state.dayIndex)
  const route = ROUTE_BY_ID[vessel.routeId]

  return (
    <div>
      <div className="flex items-center gap-2">
        <span className="text-micro mono text-gold bg-gold/10 px-1.5 rounded">{vessel.vesselId || vessel.id}</span>
        <span className="text-h font-semibold">{vessel.flag} {vessel.name}</span>
      </div>
      <div className="text-data text-text-secondary">{vessel.typeLabel} · {vessel.firm}</div>
      {route && <div className="text-micro text-text-secondary mono mt-1">Route {route.id} · {route.label}</div>}

      <div className="mt-3 grid grid-cols-2 gap-2 text-data">
        <Stat label="Cargo" value={`${(vessel.cargo?.qty || 0).toLocaleString()} ${c.unit}`} />
        <Stat label={c.symbol} value={Number.isFinite(cur) ? cur.toFixed(2) : '—'} />
        <Stat label="Load price" value={Number.isFinite(loadPrice) ? loadPrice.toFixed(2) : '—'} />
        <Stat label="Cargo value" value={fmtUSD(value, { decimals: 0 })} />
        <Stat label="Cargo P&L" value={fmtUSD(pnl, { sign: true, decimals: 0 })} colour={pnl >= 0 ? 'text-profit' : 'text-loss'} />
        <Stat label="Speed" value={`${vessel.speed}kt`} />
      </div>

      <div className="mt-3 text-data text-text-secondary">
        From <span className="text-text-primary">{from.name}</span> → <span className="text-text-primary">{to.name}</span>
      </div>
      <div className="text-data text-text-secondary">
        Status: <span className={status === 'diverted' ? 'text-loss' : status === 'delayed' ? 'text-yellow-400' : 'text-profit'}>{status}</span>
      </div>
      {vessel.disruption && (
        <div className="text-micro text-loss mt-1">{vessel.disruption}</div>
      )}
      <div className="text-micro mono text-text-secondary mt-2">
        Position: {pos.lat.toFixed(2)}N, {pos.lon.toFixed(2)}E
      </div>
      <div className="text-micro mono text-text-secondary">
        Departed D{vessel.departureDay} · ETA D{vessel.arrivalDay + vessel.delayDays}
        {vessel.voyageDays ? ` · ${vessel.voyageDays}d voyage` : ''}
      </div>
      <div className="text-micro mono text-text-secondary">
        Flag: {vessel.flag} · Type: {vessel.typeKey}
      </div>

      {/* Educational note */}
      <div className="mt-4 p-2 rounded bg-bg-secondary border border-border text-micro text-text-secondary leading-relaxed">
        This cargo was loaded at <span className="mono text-text-primary">{Number.isFinite(loadPrice) ? loadPrice.toFixed(2) : '?'}</span> per {c.unit}.
        At current market ({Number.isFinite(cur) ? cur.toFixed(2) : '?'}),
        the unrealised cargo P&L is <span className={`mono ${pnl >= 0 ? 'text-profit' : 'text-loss'}`}>{fmtUSD(pnl, { sign: true, decimals: 0 })}</span>.
        {vessel.disruption
          ? ' The routing disruption is adding cost and delivery risk.'
          : vessel.delayDays > 0
            ? ` A ${vessel.delayDays}-day delay is eating into the economics.`
            : ' The voyage is proceeding on schedule.'}
      </div>
    </div>
  )
}

function RoutePanel({ route }) {
  const { state } = useStore()
  const fleet = state.fleet || []
  const assigned = fleet.filter(v => v.routeId === route.id)
  const from = PORT_BY_ID[route.from] || { name: route.from }
  const to = PORT_BY_ID[route.to] || { name: route.to }
  const disrupted = assigned.filter(v => v.disruption)

  return (
    <div>
      <div className="text-micro mono text-gold">{route.id}</div>
      <div className="text-h font-semibold mt-1">{route.label}</div>
      <div className="text-data text-text-secondary">{from.name} → {to.name}</div>

      <div className="mt-3 flex flex-wrap gap-1">
        {route.commodities.map(c => <span key={c} className="chip" style={{ borderColor: COMMODITIES[c]?.colour, color: COMMODITIES[c]?.colour }}>{COMMODITIES[c]?.symbol || c}</span>)}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2 text-data">
        <Stat label="Active vessels" value={assigned.length} />
        <Stat label="Disrupted" value={disrupted.length} colour={disrupted.length > 0 ? 'text-loss' : ''} />
        <Stat label="Volume index" value={route.volume} />
        <Stat label="Chokepoints" value={(route.chokepoints || []).join(', ') || 'None'} />
      </div>

      {disrupted.length > 0 && (
        <div className="mt-3">
          <div className="text-micro text-loss uppercase tracking-wider">Disruption</div>
          {disrupted.map(v => (
            <div key={v.id} className="text-micro text-loss mt-1">{v.vesselId || v.id} — {v.disruption}</div>
          ))}
        </div>
      )}

      <div className="mt-4 text-micro text-text-secondary uppercase tracking-wider">Assigned vessels</div>
      <div className="space-y-1 mt-1">
        {assigned.slice(0, 10).map(v => {
          const st = vesselStatus(v, state.dayIndex)
          return (
            <div key={v.id} className="text-micro mono flex justify-between">
              <span>{v.flag} <span className="text-gold">{v.vesselId || v.id}</span> {v.name}</span>
              <span className={st === 'diverted' ? 'text-loss' : st === 'delayed' ? 'text-yellow-400' : 'text-text-secondary'}>{st}</span>
            </div>
          )
        })}
        {assigned.length === 0 && <div className="text-micro text-text-secondary">No vessels currently on this route</div>}
      </div>
    </div>
  )
}

function Stat({ label, value, colour }) {
  return (
    <div className="bg-bg-secondary rounded-lg p-2 border border-border">
      <div className="text-micro text-text-secondary uppercase">{label}</div>
      <div className={`mono text-data ${colour || ''}`}>{value}</div>
    </div>
  )
}

// Accurate world outline built from world-atlas 110m countries (TopoJSON).
function WorldOutline() {
  const [countries, setCountries] = useState(null)
  useEffect(() => {
    let alive = true
    import('world-atlas/countries-110m.json').then(mod => {
      if (!alive) return
      const topo = mod.default || mod
      const f = feature(topo, topo.objects.countries)
      setCountries(f)
    }).catch(() => setCountries(null))
    return () => { alive = false }
  }, [])
  if (!countries) return null
  return (
    <g fill="#FCF8EE" stroke="#D9CDAC" strokeWidth="0.4">
      {countries.features.map((f, i) => (
        <path key={f.id || i} d={d3Path(f)} />
      ))}
    </g>
  )
}
